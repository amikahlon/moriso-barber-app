import { router } from "expo-router";
import { SymbolView } from "../../../ui/Symbol";

import { useTheme } from "../../../theme";
import { Badge, Group, GroupRow } from "../../../ui";
import { countdownLabel } from "../../home/model";
import { formatBookingDate } from "../../home/utils/bookings";
import type { Booking } from "../../../types";
import { normalizeDateKey, parseDateKey } from "../../../utils/calendar";

/** The customer's next booking, one row (same look as "התורים שלי"); opens that tab. */
export function UpcomingBookingRow({ booking }: { booking: Booking }) {
  const { colors } = useTheme();
  const time = booking.startTime.slice(0, 5);
  const date = formatBookingDate(booking.bookingDate);
  const countdown = countdownLabel(normalizeDateKey(parseDateKey(booking.bookingDate)));
  const service = booking.service?.name;

  return (
    <Group>
      <GroupRow
        leading={<SymbolView name="calendar" tintColor={colors.accent} size={20} />}
        title={date}
        subtitle={service ? `בשעה ${time} · ${service}` : `בשעה ${time}`}
        trailing={<Badge label={countdown} variant="surface" />}
        chevron
        onPress={() => router.navigate("/(app)/my-bookings")}
        accessibilityLabel={`התור הבא שלך: ${date} בשעה ${time}${service ? `, ${service}` : ""}, ${countdown}`}
      />
    </Group>
  );
}
