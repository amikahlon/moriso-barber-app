import { useEffect, type ReactNode } from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { easing, radius as radii, space, useTheme } from "../theme";

/** One sweep of light takes this long, then rests a moment before the next. */
const SWEEP = { duration: 1400, easing: easing.inOut } as const;
const SWEEP_REST_MS = 600;
/** The band of light, as wide as a short word: soft, never a wipe. */
const BAND_WIDTH = 140;
/** Placeholder shapes are faint: a hint of what is coming, not boxes. */
const BLOCK_OPACITY = 0.6;

/** "#RRGGBB" to "r, g, b", for the band's gradient. */
const rgb = (hex: string) => {
  const value = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

/**
 * A loading placeholder in the shape of what is coming: faint blocks
 * (`SkeletonBlock`) with one soft band of light passing over them, right to
 * left (the reading direction), every two seconds. The band is the sheet's own
 * colour, so it only shows where it crosses a block. UI thread, transform
 * only; under Reduce Motion the blocks simply rest. With a label, a screen
 * reader reads the placeholder as one element ("טוען ..."); without one it is
 * decorative. Size it like the real content, so nothing jumps when that
 * arrives. For a whole screen's first load use `LogoLoader` instead.
 */
export function Skeleton({ label, style, children }: { label?: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const width = useSharedValue(0);
  const progress = useSharedValue(0);
  useEffect(() => {
    if (reducedMotion) return;
    progress.set(withRepeat(withDelay(SWEEP_REST_MS, withTiming(1, SWEEP)), -1, false));
  }, [reducedMotion, progress]);
  const bandStyle = useAnimatedStyle(() => {
    const w = width.get();
    return { transform: [{ translateX: w - progress.get() * (w + BAND_WIDTH) }] };
  });
  const light = rgb(colors.surface);

  return (
    <View
      accessible={!!label}
      accessibilityLabel={label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
      onLayout={(event) => width.set(event.nativeEvent.layout.width)}
      style={[style, { overflow: "hidden" }]}
    >
      {children}
      {reducedMotion ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: BAND_WIDTH,
              backgroundImage: `linear-gradient(90deg, rgba(${light}, 0) 0%, rgba(${light}, 0.7) 50%, rgba(${light}, 0) 100%)`,
            },
            bandStyle,
          ]}
        />
      )}
    </View>
  );
}

/** One placeholder shape: a faint rounded block in the quiet fill (a line of text, a tile, a dot). */
export function SkeletonBlock({
  width,
  height,
  radius = radii.sm / 2,
  style,
}: {
  width?: DimensionValue;
  height: number;
  /** Defaults to a text line's soft corner; pass radii.capsule for a pill or a dot. */
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          borderCurve: "continuous",
          backgroundColor: colors.surfaceMuted,
          opacity: BLOCK_OPACITY,
        },
        style,
      ]}
    />
  );
}

/** Title widths down a placeholder list: uneven, like real names, never a ruler. */
const ROW_WIDTHS = ["58%", "44%", "66%", "50%", "38%", "62%"] as const;

/**
 * Loading a list (a Group of rows): a white sheet with `rows` rows at a
 * GroupRow's size (56pt, the same padding and hairlines), each a title line, a
 * shorter muted line under it, and a small block at the end (a price, a time,
 * a switch). Use it wherever a list or a form is on its way.
 */
export function SkeletonList({ rows = 3, label }: { rows?: number; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radii.md, borderCurve: "continuous", overflow: "hidden" }}>
      <Skeleton label={label}>
        {Array.from({ length: rows }, (_, index) => (
          <View key={index}>
            {index > 0 ? (
              <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginRight: space.lg }} />
            ) : null}
            <View
              style={{
                minHeight: 64,
                flexDirection: "row-reverse",
                alignItems: "center",
                gap: space.md,
                paddingHorizontal: space.lg,
                paddingVertical: space.md,
              }}
            >
              <View style={{ flex: 1, gap: space.sm }}>
                <SkeletonBlock width={ROW_WIDTHS[index % ROW_WIDTHS.length]} height={14} />
                <SkeletonBlock width="28%" height={10} />
              </View>
              <SkeletonBlock width={44} height={14} />
            </View>
          </View>
        ))}
      </Skeleton>
    </View>
  );
}
