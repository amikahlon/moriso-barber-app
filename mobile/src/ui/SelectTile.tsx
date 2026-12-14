import type { StyleProp, ViewStyle } from "react-native";
import { haptics, radius, selectTransition, space, useTheme } from "../theme";
import { PressableScale } from "./PressableScale";
import { ThemedText } from "./ThemedText";

interface SelectTileProps {
  /** The tile's value, large and tabular ("17:30", "15"). */
  value: string;
  /** Small text above the value ("מחר", "שלישי"). */
  caption?: string;
  /** Small text below the value ("דצמ׳"). */
  footnote?: string;
  selected: boolean;
  onSelect: () => void;
  accessibilityLabel: string;
  /** Layout only (width, flex). */
  style?: StyleProp<ViewStyle>;
}

/**
 * One choice in a set of times or days (a radiogroup): a cream tile on the
 * white sheet, a coffee outline and white fill when picked. Fires the
 * selection haptic itself, only when the value actually changes.
 */
export function SelectTile({ value, caption, footnote, selected, onSelect, accessibilityLabel, style }: SelectTileProps) {
  const { colors } = useTheme();
  const subTone = selected ? "accent" : "muted";
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={() => {
        if (selected) return;
        haptics.select();
        onSelect();
      }}
      style={[
        {
          minWidth: 72,
          minHeight: 56,
          paddingVertical: space.md,
          paddingHorizontal: space.sm,
          borderRadius: radius.md,
          borderCurve: "continuous",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          borderWidth: 1.5,
          borderColor: selected ? colors.accent : "transparent",
          backgroundColor: selected ? colors.surface : colors.background,
        },
        selectTransition,
        style,
      ]}
    >
      {caption ? (
        <ThemedText variant="caption" tone={subTone} chrome align="center" numberOfLines={1}>
          {caption}
        </ThemedText>
      ) : null}
      <ThemedText
        variant="headline"
        tone={selected ? "accent" : "primary"}
        chrome
        align="center"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </ThemedText>
      {footnote ? (
        <ThemedText variant="caption" tone={subTone} chrome align="center" numberOfLines={1}>
          {footnote}
        </ThemedText>
      ) : null}
    </PressableScale>
  );
}
