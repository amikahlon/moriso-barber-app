import { Platform, Switch } from "react-native";

import { haptics, useTheme } from "../theme";

/**
 * The platform switch in brand colors: coffee track when on. iOS keeps its
 * native thumb; Android and web would otherwise paint a teal default.
 */
export function Toggle({
  value,
  onChange,
  accessibilityLabel,
  disabled = false,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  accessibilityLabel: string;
  /** Not pressable (e.g. the real value is unknown, or a save is on its way). */
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Switch
      accessibilityLabel={accessibilityLabel}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        haptics.select();
        onChange(next);
      }}
      trackColor={{ true: colors.accent, false: colors.surfaceMuted }}
      thumbColor={Platform.OS === "ios" ? undefined : colors.onAccent}
      ios_backgroundColor={colors.surfaceMuted}
    />
  );
}
