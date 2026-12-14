import { SymbolView, type SFSymbol } from "expo-symbols";
import { haptics, radius, selectTransition, space, touchTarget, useTheme } from "../theme";
import { PressableScale } from "./PressableScale";
import { ThemedText } from "./ThemedText";

interface ChipProps {
  label: string;
  icon?: SFSymbol;
  selected: boolean;
  onSelect: () => void;
  accessibilityLabel?: string;
}

/**
 * A quiet choice in a row of options (one of a radiogroup). Selected is a soft
 * fill with coffee text, never solid coffee: that belongs to the primary action.
 * Fires the selection haptic itself, only when the value actually changes.
 */
export function Chip({ label, icon, selected, onSelect, accessibilityLabel }: ChipProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={() => {
        if (selected) return;
        haptics.select();
        onSelect();
      }}
      style={[
        {
          minHeight: touchTarget,
          paddingHorizontal: space.lg,
          borderRadius: radius.capsule,
          backgroundColor: selected ? colors.surfaceMuted : "transparent",
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.sm,
        },
        selectTransition,
      ]}
    >
      {icon ? <SymbolView name={icon} tintColor={selected ? colors.accent : colors.textMuted} size={15} /> : null}
      <ThemedText variant="subhead" tone={selected ? "accent" : "muted"} chrome style={{ fontWeight: selected ? "600" : "500" }}>
        {label}
      </ThemedText>
    </PressableScale>
  );
}
