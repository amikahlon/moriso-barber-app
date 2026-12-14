import { useRef, type ReactNode } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { radius, space, useTheme } from "../theme";

/**
 * A right-to-left row of choices (chips, tiles) that scrolls sideways, starts
 * at the right, and bleeds to its sheet's edges so items slide out of view
 * instead of being cut at the padding.
 */
export function ChoiceStrip({ bleed, children }: { bleed: number; children: ReactNode }) {
  const ref = useRef<ScrollViewInstance>(null);
  return (
    <ScrollView
      ref={ref}
      horizontal
      accessibilityRole="radiogroup"
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })}
      style={{ marginHorizontal: -bleed }}
      contentContainerStyle={{ flexDirection: "row-reverse", gap: space.sm, paddingHorizontal: bleed }}
    >
      {children}
    </ScrollView>
  );
}

/** Empty tiles in a strip's shape while its choices load, so the sheet keeps its height. */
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
