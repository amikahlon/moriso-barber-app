import { View } from "react-native";
import { router, type Href } from "expo-router";

import { radius, space, touchTarget, useTheme } from "../theme";
import { PressableScale } from "./PressableScale";
import { SymbolView } from "./Symbol";
import { ThemedText } from "./ThemedText";

/**
 * The back control of a pushed page, above its large title: a capsule with a
 * chevron pointing right (where Hebrew starts) and the parent's name. Goes
 * back, or to `href` when the page was opened directly.
 */
export function BackButton({ label, href }: { label: string; href: Href }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row-reverse" }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`חזרה ל${label}`}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(href))}
        hitSlop={6}
        style={{
          minHeight: touchTarget - space.sm,
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.xs,
          paddingHorizontal: space.md,
          marginRight: -space.sm,
          borderRadius: radius.capsule,
        }}
      >
        <SymbolView name="chevron.right" size={15} weight="semibold" tintColor={colors.accent} />
        <ThemedText variant="body" tone="accent" chrome>
          {label}
        </ThemedText>
      </PressableScale>
    </View>
  );
}
