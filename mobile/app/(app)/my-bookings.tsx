/**
 * The customer's upcoming bookings as a quiet agenda (the Calendar pattern): each
 * booking is one white sheet with the date as a light typographic stack on the
 * right (weekday, a thin day number, month), a hairline, then "time · service" and
 * how soon. The nearest booking's day number and countdown are coffee. Cancelling is its own quiet destructive row and
 * confirms with the system dialog. A small "קביעת תור נוסף" closes the list.
 */
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useQueryClient } from "@tanstack/react-query";
import { SymbolView } from "../../src/ui/Symbol";

import { space, touchTarget, useTheme } from "../../src/theme";
import { Button, LoadFailed, LogoLoader, Notice, Page, StaleNotice, Surface, ThemedText } from "../../src/ui";
import { useConfirmCancelBooking } from "../../src/features/booking/hooks";
import { openNewBooking } from "../../src/features/booking/navigation";
import { useMyBooking } from "../../src/features/home/hooks";
import { useSettingsQuery } from "../../src/features/settings/hooks";
import { countdownLabel } from "../../src/features/home/model";
import { formatBookingDate, type CancelState } from "../../src/features/home/utils/bookings";
import type { Booking } from "../../src/types";
import { formatDate, normalizeDateKey, parseDateKey } from "../../src/utils/calendar";
import { callPhone } from "../../src/utils/phone";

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
        {formatDate(weekdayShort, date)}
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
        {formatDate(monthShort, date)}
      </ThemedText>
    </View>
  );
}

function BookingCard({
  booking,
  next,
  onCancel,
  cancelling,
  failure,
  cancelState,
  onCall,
}: {
  booking: Booking;
  next: boolean;
  onCancel: () => void;
  cancelling: boolean;
  /** Why the last cancel of this booking failed, if it did. */
  failure: string | null;
  /** open: the cancel row; call: too close to the start, the row offers a call; none: under way, no row. */
  cancelState: CancelState;
  /** Absent when the shop has no phone number. */
  onCall?: () => void;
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
        {cancelState === "none" ? null : (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: space.lg }} />
        )}
        {cancelState === "none" ? null : cancelState === "call" ? (
          // The minimum notice has begun: the server would refuse, so say how to cancel instead.
          <Pressable
            accessibilityRole={onCall ? "button" : "text"}
            accessibilityLabel={onCall ? "לביטול התור יש להתקשר למספרה. חיוג למספרה" : "לביטול התור יש להתקשר למספרה"}
            disabled={!onCall}
            onPress={onCall}
            style={({ pressed }) => ({
              minHeight: touchTarget,
              flexDirection: "row-reverse",
              alignItems: "center",
              justifyContent: "center",
              gap: space.xs,
              backgroundColor: pressed ? colors.surfaceMuted : "transparent",
            })}
          >
            {onCall ? <SymbolView name="phone.fill" tintColor={colors.accent} size={13} /> : null}
            <ThemedText variant="footnote" tone={onCall ? "accent" : "muted"} chrome>
              לביטול התור יש להתקשר למספרה
            </ThemedText>
          </Pressable>
        ) : (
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
        )}
      </Surface>
      {failure ? <Notice title="התור לא בוטל" message={failure} /> : null}
    </View>
  );
}

/** The list arrives as one quiet fade over its placeholder (Reanimated follows Reduce Motion). */
const LIST_ENTERING = FadeIn.duration(220);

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
      <Button label="קביעת תור" icon="plus" onPress={() => openNewBooking()} />
    </Surface>
  );
}

export default function MyBookingsScreen() {
  const { bookings, cancelState, isLoading, isLoadingError, refetch, query } = useMyBooking();
  const { confirmCancel, cancellingId, failure } = useConfirmCancelBooking();
  const queryClient = useQueryClient();
  const { data: settings } = useSettingsQuery();
  const bookingClosed = settings?.isBookingEnabled === false;
  const phone = settings?.phone?.trim();
  const callShop = phone ? () => callPhone(phone) : undefined;
  const [refreshing, setRefreshing] = useState(false);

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
      <LogoLoader label="טוען את התורים" style={{ minHeight: 240 }} />
    );
  } else if (isLoadingError) {
    // "No bookings" here could send the customer to book a second time.
    content = <LoadFailed what="את התורים שלך" onRetry={() => void refetch()} />;
  } else if (bookings.length === 0) {
    content = <EmptyBookings />;
  } else {
    content = (
      <Animated.View entering={LIST_ENTERING} style={{ gap: space.lg }}>
        {bookings.map((booking, index) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            next={index === 0}
            onCancel={() => confirmCancel(booking)}
            cancelling={cancellingId === booking.id}
            failure={failure?.id === booking.id ? failure.message : null}
            cancelState={cancelState(booking)}
            onCall={callShop}
          />
        ))}
        {bookingClosed ? null : (
          <Button
            variant="plain"
            label="קביעת תור נוסף"
            icon="plus"
            onPress={() => openNewBooking()}
            style={{ alignSelf: "center" }}
          />
        )}
      </Animated.View>
    );
  }

  return (
    <Page title="התורים שלי" onRefresh={() => void refresh()} refreshing={refreshing}>
      <StaleNotice query={query} />
      {content}
    </Page>
  );
}
