import { View } from "react-native";
import Animated, { FadeInDown, useReducedMotion, FadeIn } from "react-native-reanimated";
import { SymbolView } from "../../../ui/Symbol";
import { easing, space, useTheme } from "../../../theme";
import { Button, Group, GroupRow, GroupSeparator, ThemedText } from "../../../ui";
import type { ConfirmedBooking } from "../hooks/useBookingFlow";

interface BookingConfirmedProps {
  booking: ConfirmedBooking;
  onDone: () => void;
  onViewBookings: () => void;
}

/**
 * The booking is made: a plain confirmation in place of the form (no modal,
 * no confetti), the details as the customer will see them, and the way on.
 */
export function BookingConfirmed({ booking, onDone, onViewBookings }: BookingConfirmedProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const entering = reducedMotion ? FadeIn.duration(200) : FadeInDown.duration(420).easing(easing.out);

  return (
    <Animated.View entering={entering} style={{ gap: space.xxl }}>
      <View accessible accessibilityRole="alert" style={{ alignItems: "center", gap: space.md, paddingTop: space.xl }}>
        <SymbolView name="checkmark.circle.fill" tintColor={colors.success} size={56} />
        <ThemedText variant="title" align="center">
          התור נקבע
        </ThemedText>
        <ThemedText variant="subhead" tone="muted" align="center">
          נתראה במספרה. אפשר לראות ולנהל את התור במסך התורים שלי.
        </ThemedText>
      </View>

      <Group>
        <GroupRow
          leading={<SymbolView name="calendar" tintColor={colors.accent} size={18} />}
          title={booking.dateLabel}
          subtitle={`בשעה ${booking.time}`}
        />
        <GroupSeparator />
        <GroupRow
          leading={<SymbolView name={booking.service.symbol} tintColor={colors.accent} size={18} />}
          title={booking.service.name}
          trailing={
            <ThemedText variant="headline" tone="accent" chrome style={{ fontVariant: ["tabular-nums"] }}>
              {booking.service.price}
            </ThemedText>
          }
        />
      </Group>

      <View style={{ gap: space.sm }}>
        <Button variant="primary" label="סיום" onPress={onDone} />
        <Button variant="plain" label="לתורים שלי" onPress={onViewBookings} />
      </View>
    </Animated.View>
  );
}
