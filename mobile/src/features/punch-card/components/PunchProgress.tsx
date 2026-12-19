import { Pressable, View } from "react-native";
import { router } from "expo-router";

import { fontScaleLimit, space, touchTarget, useTheme } from "../../../theme";
import { Surface, ThemedText } from "../../../ui";
import { SymbolView } from "../../../ui/Symbol";
import { formatBookingDate } from "../../home/utils/bookings";
import type { Booking, PunchCard } from "../../../types";
import { remainingCopy } from "../model";

/** The numeral's box, so the gift on a full card takes the same room. */
const NUMERAL_HEIGHT = 68;

/**
 * Under the card: "נותרו לך 3 ניקובים עד לתספורת חינם" set as one typographic
 * block (a thin coffee numeral beside three short lines), then, small, the
 * customer's next booking (opens "התורים שלי") and "תור נוסף".
 */
export function PunchProgress({
  card,
  booking,
  onBookAnother,
}: {
  card: PunchCard;
  booking: Booking | null;
  onBookAnother: () => void;
}) {
  const { colors } = useTheme();
  const copy = remainingCopy(card);
  const label = copy.value ? `${copy.lead} ${copy.value} ${copy.unit} ${copy.goal}` : `${copy.lead}. ${copy.unit} ${copy.goal}`;

  return (
    <View style={{ gap: space.sm }}>
      <Surface
        accessible
        accessibilityLabel={label}
        style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.lg, paddingVertical: space.xl }}
      >
        <View style={{ minWidth: 56, height: NUMERAL_HEIGHT, alignItems: "center", justifyContent: "center" }}>
          {copy.value ? (
            <ThemedText
              variant="display"
              tone="accent"
              maxFontSizeMultiplier={fontScaleLimit.display}
              style={{ includeFontPadding: false }}
            >
              {copy.value}
            </ThemedText>
          ) : (
            <SymbolView name="gift.fill" tintColor={colors.accent} size={44} />
          )}
        </View>
        <View style={{ width: 1, alignSelf: "stretch", backgroundColor: colors.border }} />
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="subhead" tone="muted" chrome>
            {copy.lead}
          </ThemedText>
          <ThemedText variant="title" chrome style={{ fontWeight: "800", letterSpacing: -0.4 }}>
            {copy.unit}
          </ThemedText>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}>
            {copy.value ? <SymbolView name="gift.fill" tintColor={colors.accent} size={13} /> : null}
            <ThemedText variant="subhead" tone="accent" chrome style={{ fontWeight: "600" }}>
              {copy.goal}
            </ThemedText>
          </View>
        </View>
      </Surface>

      {booking ? <BookingLine booking={booking} onBookAnother={onBookAnother} /> : null}
    </View>
  );
}

/** One quiet line: the next booking on the right, "תור נוסף" on the left. */
function BookingLine({ booking, onBookAnother }: { booking: Booking; onBookAnother: () => void }) {
  const { colors } = useTheme();
  const time = booking.startTime.slice(0, 5);
  const date = formatBookingDate(booking.bookingDate);

  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: space.md, paddingHorizontal: space.xs }}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`התור הבא שלך: ${date} בשעה ${time}`}
        hitSlop={8}
        onPress={() => router.navigate("/(app)/my-bookings")}
        style={({ pressed }) => ({
          flexShrink: 1,
          minHeight: touchTarget,
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.xs,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <SymbolView name="calendar" tintColor={colors.textMuted} size={13} />
        <ThemedText variant="footnote" tone="muted" chrome numberOfLines={1} style={{ flexShrink: 1 }}>
          {"התור הבא: "}
          <ThemedText variant="footnote" chrome style={{ fontWeight: "600" }}>
            {`${date} · ${time}`}
          </ThemedText>
        </ThemedText>
        <SymbolView name="chevron.left" tintColor={colors.textMuted} size={11} weight="semibold" />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="קביעת תור נוסף"
        hitSlop={8}
        onPress={onBookAnother}
        style={({ pressed }) => ({
          minHeight: touchTarget,
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.xs,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <SymbolView name="plus" tintColor={colors.accent} size={13} weight="semibold" />
        <ThemedText variant="footnote" tone="accent" chrome style={{ fontWeight: "600" }}>
          תור נוסף
        </ThemedText>
      </Pressable>
    </View>
  );
}
