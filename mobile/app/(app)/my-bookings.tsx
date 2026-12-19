/**
 * The customer's upcoming bookings as a quiet agenda (the Calendar pattern): each
 * booking is one white sheet with the date as a light typographic stack on the
 * right (weekday, a thin day number, month), a hairline, then "time · service" and
 * how soon. The nearest booking's day number and countdown are coffee. Cancelling is its own quiet destructive row and
 * confirms with the system dialog. A small "קביעת תור נוסף" closes the list.
 */
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { SymbolView } from "../../src/ui/Symbol";

import { space, touchTarget, useTheme } from "../../src/theme";
import { Button, LoadFailed, Notice, Page, Surface, ThemedText } from "../../src/ui";
import { useConfirmCancelBooking } from "../../src/features/booking/hooks";
import { useMyBooking } from "../../src/features/home/hooks";
import { useSettingsQuery } from "../../src/features/settings/hooks";
import { countdownLabel } from "../../src/features/home/model";
import { formatBookingDate, sortBookingsByStart } from "../../src/features/home/utils/bookings";
import type { Booking } from "../../src/types";
import { normalizeDateKey, parseDateKey } from "../../src/utils/calendar";

/** Roughly one booking sheet, so the page keeps its shape while loading. */
const PLACEHOLDER_HEIGHT = 150;
const DATE_COLUMN = 48;

// Hoisted: building an Intl formatter is costly on Hermes.
const weekdayShort = new Intl.DateTimeFormat("he-IL", { weekday: "short" });
const monthShort = new Intl.DateTimeFormat("he-IL", { month: "short" });

/**
 * The date as a quiet typographic stack (no box): short weekday, the day number
 * in a thin face, short month. The nearest booking's number is coffee.
 */
function DateBlock({ date, next }: { date: Date; next: boolean }) {
  return (
    <View style={{ width: DATE_COLUMN, alignItems: "center" }}>
      <ThemedText variant="caption" tone="muted" chrome>
        {weekdayShort.format(date)}
      </ThemedText>
      <ThemedText
        variant="title"
        tone={next ? "accent" : "primary"}
        chrome
        style={{ fontSize: 28, lineHeight: 32, fontWeight: "300", fontVariant: ["tabular-nums"], includeFontPadding: false }}
      >
        {date.getDate()}
      </ThemedText>
      <ThemedText variant="caption" tone="muted" chrome>
        {monthShort.format(date)}
      </ThemedText>
    </View>
  );
}

function BookingCard({
  booking,
  next,
  onCancel,
  cancelling,
  failed,
}: {
  booking: Booking;
  next: boolean;
  onCancel: () => void;
  cancelling: boolean;
  failed: boolean;
}) {
  const { colors } = useTheme();
  const time = booking.startTime.slice(0, 5);
  const day = parseDateKey(booking.bookingDate);
  const date = formatBookingDate(booking.bookingDate);
  const countdown = countdownLabel(normalizeDateKey(day));
  const service = booking.service?.name;

  return (
    <View style={{ gap: space.sm }}>
      <Surface padded={false} style={{ overflow: "hidden" }}>
        <View
          accessible
          accessibilityLabel={`${next ? "התור הקרוב: " : ""}${date} בשעה ${time}${service ? `, ${service}` : ""}, ${countdown}`}
          style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg }}
        >
          <DateBlock date={day} next={next} />
          <View style={{ width: StyleSheet.hairlineWidth, alignSelf: "stretch", backgroundColor: colors.border }} />
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText variant="headline" chrome style={{ fontWeight: "500", fontVariant: ["tabular-nums"] }}>
              {service ? `${time} · ${service}` : time}
            </ThemedText>
            <ThemedText variant="footnote" tone={next ? "accent" : "muted"} chrome style={next ? { fontWeight: "600" } : undefined}>
              {next ? `התור הקרוב · ${countdown}` : countdown}
            </ThemedText>
          </View>
        </View>
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: space.lg }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`ביטול התור של ${date} בשעה ${time}`}
          disabled={cancelling}
          onPress={onCancel}
          style={({ pressed }) => ({
            minHeight: touchTarget,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? colors.surfaceMuted : "transparent",
          })}
        >
          <ThemedText variant="footnote" tone="destructive" chrome>
            {cancelling ? "מבטל..." : "ביטול התור"}
          </ThemedText>
        </Pressable>
      </Surface>
      {failed ? <Notice title="התור לא בוטל" message="משהו השתבש. נסה שוב, או התקשר למספרה." /> : null}
    </View>
  );
}

function EmptyBookings() {
  const { colors } = useTheme();
  return (
    <Surface style={{ alignItems: "center", gap: space.md, paddingVertical: space.huge }}>
      <SymbolView name="calendar.badge.plus" tintColor={colors.accent} size={40} />
      <View style={{ gap: space.xs }}>
        <ThemedText variant="headline" align="center">
          אין תורים קרובים
        </ThemedText>
        <ThemedText variant="subhead" tone="muted" align="center">
          תור שתקבע יופיע כאן.
        </ThemedText>
      </View>
      <Button label="קביעת תור" icon="plus" onPress={() => router.navigate("/(app)/booking")} />
    </Surface>
  );
}

export default function MyBookingsScreen() {
  const { bookings, isLoading, isLoadingError, refetch } = useMyBooking();
  const { confirmCancel, cancellingId, failedId } = useConfirmCancelBooking();
  const queryClient = useQueryClient();
  const { data: settings } = useSettingsQuery();
  const bookingClosed = settings?.isBookingEnabled === false;
  const [refreshing, setRefreshing] = useState(false);
  const sorted = sortBookingsByStart(bookings);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.refetchQueries({ type: "active" });
    } finally {
      setRefreshing(false);
    }
  };

  let content;
  if (isLoading) {
    content = (
      <View accessible accessibilityLabel="טוען את התורים">
        <Surface style={{ height: PLACEHOLDER_HEIGHT }} />
      </View>
    );
  } else if (isLoadingError) {
    // "No bookings" here could send the customer to book a second time.
    content = <LoadFailed what="את התורים שלך" onRetry={() => void refetch()} />;
  } else if (sorted.length === 0) {
    content = <EmptyBookings />;
  } else {
    content = (
      <View style={{ gap: space.lg }}>
        {sorted.map((booking, index) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            next={index === 0}
            onCancel={() => confirmCancel(booking)}
            cancelling={cancellingId === booking.id}
            failed={failedId === booking.id}
          />
        ))}
        {bookingClosed ? null : (
          <Button
            variant="plain"
            label="קביעת תור נוסף"
            icon="plus"
            onPress={() => router.navigate("/(app)/booking")}
            style={{ alignSelf: "center" }}
          />
        )}
      </View>
    );
  }

  return (
    <Page title="התורים שלי" onRefresh={() => void refresh()} refreshing={refreshing}>
      {content}
    </Page>
  );
}
