import { View, type StyleProp, type ViewStyle } from "react-native";
import { SymbolView } from "expo-symbols";
import { radius, space, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

/**
 * An inline message about the whole form or screen (a failed sign-in, a server
 * error). Field problems go under the field instead. Never an Alert. Inside a
 * white sheet, pass a cream background through `style`.
 */
export function Notice({ title, message, style }: { title: string; message?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[
        {
          flexDirection: "row-reverse",
          alignItems: "flex-start",
          gap: space.md,
          padding: space.lg,
          borderRadius: radius.md,
          borderCurve: "continuous",
          backgroundColor: colors.surface,
        },
        style,
      ]}
    >
      <SymbolView name="exclamationmark.triangle.fill" tintColor={colors.destructive} size={18} />
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText variant="subhead" tone="destructive" style={{ fontWeight: "600" }}>
          {title}
        </ThemedText>
        {message ? (
          <ThemedText variant="footnote" tone="muted">
            {message}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}
