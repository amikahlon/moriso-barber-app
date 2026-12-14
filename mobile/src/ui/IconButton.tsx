import { SymbolView, type SFSymbol } from "expo-symbols";

import { radius, useTheme } from "../theme";
import { PressableScale } from "./PressableScale";

const SIZE = 36;

/**
 * A small round action inside a row (call, cancel). A quiet muted disc with a
 * tinted symbol; the hit area reaches 44pt. Always pass a label that names
 * the action and its object ("התקשר אל דני").
 */
export function IconButton({
  symbol,
  label,
  tone = "accent",
  onPress,
}: {
  symbol: SFSymbol;
  label: string;
  tone?: "accent" | "destructive";
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={{
        width: SIZE,
        height: SIZE,
        borderRadius: radius.capsule,
        backgroundColor: colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SymbolView name={symbol} size={14} weight="semibold" tintColor={tone === "accent" ? colors.accent : colors.destructive} />
    </PressableScale>
  );
}
