/**
 * The customer's upcoming bookings on the Moriso design system: one group per
 * booking (when, what, how soon), with cancelling as its own destructive row,
 * iOS Settings style. Cancelling confirms with the system dialog.
 */
import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { SymbolView } from "../../src/ui/Symbol";

import { space, useTheme } from "../../src/theme";
import { Badge, Button, Group, GroupRow, GroupSeparator, LoadFailed, Notice, Page, Surface, ThemedText } from "../../src/ui";
import { useConfirmCancelBooking } from "../../src/features/booking/hooks";
import { useMyBooking } from "../../src/features/home/hooks";
import { countdownLabel } from "../../src/features/home/model";
import { formatBookingDate, sortBookingsByStart } from "../../src/features/home/utils/bookings";
import type { Booking } from "../../src/types";
import { normalizeDateKey, parseDateKey } from "../../src/utils/calendar";

/** Roughly one booking group, so the page keeps its shape while loading. */
const PLACEHOLDER_HEIGHT = 128;

function BookingGroup({
  booking,
  onCancel,
  cancelling,
  failed,
}: {
  booking: Booking;
  onCancel: () => void;
  cancelling: boolean;
  failed: boolean;
}) {
  const { colors } = useTheme();
  const time = booking.startTime.slice(0, 5);
  const date = formatBookingDate(booking.bookingDate);
  const countdown = countdownLabel(normalizeDateKey(parseDateKey(booking.bookingDate)));
  const service = booking.service?.name;

  return (
    <View style={{ gap: space.sm }}>
      <Group>
        <GroupRow
          leading={<SymbolView name="calendar" tintColor={colors.accent} size={20} />}
          title={date}
          subtitle={service ? `בשעה ${time} · ${service}` : `בשעה ${time}`}
          trailing={<Badge label={countdown} variant="surface" />}
          accessibilityLabel={`${date} בשעה ${time}${service ? `, ${service}` : ""}, ${countdown}`}
        />
        <GroupSeparator />
        <GroupRow
          leading={<SymbolView name="xmark.circle" tintColor={colors.destructive} size={20} />}
          title={
            <ThemedText variant="body" tone="destructive">
              {cancelling ? "מבטל..." : "ביטול התור"}
            </ThemedText>
          }
          onPress={cancelling ? undefined : onCancel}
          accessibilityLabel={`ביטול התור של ${date} בשעה ${time}`}
        />
      </Group>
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
      <View style={{ gap: space.xxl }}>
        {sorted.map((booking) => (
          <BookingGroup
            key={booking.id}
            booking={booking}
            onCancel={() => confirmCancel(booking)}
            cancelling={cancellingId === booking.id}
            failed={failedId === booking.id}
          />
        ))}
      </View>
    );
  }

  return (
    <Page title="התורים שלי" onRefresh={() => void refresh()} refreshing={refreshing}>
      {content}
    </Page>
  );
}
