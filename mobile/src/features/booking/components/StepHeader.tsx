import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { SymbolView } from "../../../ui/Symbol";
import { radius, space, useTheme } from "../../../theme";
import { ThemedText } from "../../../ui";

const BADGE = 24;

/**
 * A booking section's header: its number in a coffee ring and the question
 * beside it. Once answered, the ring fills and the number becomes a check
 * (popping in once), so the page shows how far the customer has come without
 * changing its shape. Inset like a PageSection label.
 */
export function StepHeader({ number, label, done }: { number: number; label: string; done: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="header"
      accessibilityLabel={`שלב ${number}: ${label}${done ? ", נבחר" : ""}`}
      style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg }}
    >
      <View
        style={{
          width: BADGE,
          height: BADGE,
          borderRadius: radius.capsule,
          borderWidth: 1.5,
          borderColor: colors.accent,
          backgroundColor: done ? colors.accent : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {done ? (
          <Animated.View entering={ZoomIn.springify().damping(14)}>
            <SymbolView name="checkmark" size={12} weight="bold" tintColor={colors.onAccent} />
          </Animated.View>
        ) : (
          <ThemedText variant="caption" tone="accent" chrome align="center" style={{ fontWeight: "700" }}>
            {number}
          </ThemedText>
        )}
      </View>
      <ThemedText variant="headline" chrome style={{ flex: 1 }}>
        {label}
      </ThemedText>
    </View>
  );
}
