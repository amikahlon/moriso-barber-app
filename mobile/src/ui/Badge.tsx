import { View } from "react-native";
import { elevation, radius, space, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

/**
 * A small capsule label. accent: "חדש" on a note. surface: a white chip on
 * glass ("בעוד יומיים"). Status colors go in StatusDot, not here.
 */
export function Badge({ label, variant = "accent" }: { label: string; variant?: "accent" | "surface" }) {
  const { colors } = useTheme();
  const accent = variant === "accent";
  return (
    <View
      style={{
        borderRadius: radius.capsule,
        backgroundColor: accent ? colors.accent : colors.surface,
        boxShadow: accent ? undefined : elevation.soft,
        paddingHorizontal: accent ? space.sm : space.md,
        paddingVertical: accent ? 2 : space.xs,
      }}
    >
      <ThemedText variant="caption" tone={accent ? "onAccent" : "accent"} chrome align="center">
        {label}
      </ThemedText>
    </View>
  );
}

/** A status light: open now, live, failed. Always next to text that says the same thing. */
export function StatusDot({ tone = "success" }: { tone?: "success" | "accent" | "destructive" }) {
  const { colors } = useTheme();
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors[tone] }} />;
}
