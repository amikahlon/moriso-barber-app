import type { ReactNode } from "react";
import type { AccessibilityRole } from "react-native";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { radius, space, useTheme } from "../theme";
import { PressableScale } from "./PressableScale";
import { ThemedText } from "./ThemedText";

interface ActionTileProps {
  label: string;
  /** An SF Symbol name, or a node for brand glyphs that have no symbol (Instagram). */
  icon: SFSymbol | ReactNode;
  onPress: () => void;
  accessibilityRole?: AccessibilityRole;
}

/**
 * Apple Maps place-card action: icon over a short label on a flat white tile.
 * Lay out two to four of them in a row with `flex: 1` each.
 */
export function ActionTile({ label, icon, onPress, accessibilityRole = "button" }: ActionTileProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole={accessibilityRole}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 68,
        borderRadius: radius.md,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
        gap: space.xs,
      }}
    >
      {typeof icon === "string" ? <SymbolView name={icon as SFSymbol} tintColor={colors.accent} size={19} /> : icon}
      <ThemedText variant="footnote" tone="accent" chrome align="center" style={{ fontWeight: "600" }}>
        {label}
      </ThemedText>
    </PressableScale>
  );
}
