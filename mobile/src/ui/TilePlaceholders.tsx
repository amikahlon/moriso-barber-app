import { View } from "react-native";
import { radius, space, useTheme } from "../theme";

/** Empty tiles in the shape of a row of choices while they load, so the layout keeps its height. */
export function TilePlaceholders({ count = 5, height = 62, label }: { count?: number; height?: number; label: string }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: "row-reverse", gap: space.sm, overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: 72,
            height,
            borderRadius: radius.md,
            borderCurve: "continuous",
            backgroundColor: colors.background,
            opacity: 1 - i * 0.15,
          }}
        />
      ))}
    </View>
  );
}
