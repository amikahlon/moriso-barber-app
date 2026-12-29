import { StyleSheet } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from "react-native-reanimated";
import { useTheme } from "../../theme";

const SHOP = require("../../../assets/images/barber.webp");

/** Alpha as two hex digits, for `${color}${alpha}`. */
const hexAlpha = (a: number) =>
  Math.round(a * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * The scrim's stops, eased instead of linear: a linear ramp shows a visible
 * edge where it starts and a band where it ends ("easing gradients"). The
 * top wash fades out on an ease-out curve, the bottom melt comes in on a
 * smoothstep, so the photo dissolves into the cream page with no line.
 */
const TOP_WASH = 0.4;
const TOP_END = 0.24;
const MELT_START = 0.5;
const MELT_STOPS = 8;
const scrimStops = (() => {
  const stops: { at: number; alpha: number }[] = [];
  for (let i = 0; i <= 3; i += 1) {
    const t = i / 3;
    stops.push({ at: t * TOP_END, alpha: TOP_WASH * (1 - t) * (1 - t) });
  }
  for (let i = 0; i <= MELT_STOPS; i += 1) {
    const t = i / MELT_STOPS;
    stops.push({ at: MELT_START + t * (1 - MELT_START), alpha: t * t * (3 - 2 * t) });
  }
  return stops;
})();
const SCRIM_LOCATIONS = scrimStops.map((stop) => stop.at) as [number, number, ...number[]];

/**
 * The real shop, full-bleed behind the top of the home screen, the way hotel
 * and restaurant apps open on their space. One gradient: a faint cream wash at
 * the very top (the logo's own halo does the rest) and a melt into the cream
 * page at the bottom, under the glass card. Drawn under the scroll view: pull down and it stretches from the top
 * edge; scroll and it moves a third slower than the content (the drift is off
 * under Reduce Motion).
 */
/**
 * Also: once the content scrolls over the room, the photo quietly settles
 * back (fades toward the page), so the page reads as finished under the
 * services instead of a cut-off photo. Transform and opacity only, on the UI thread.
 */
export function ShopBackdrop({ scrollY, height }: { scrollY: SharedValue<number>; height: number }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  const style = useAnimatedStyle(() => {
    const y = scrollY.get();
    if (y < 0) return { opacity: 1, transform: [{ translateY: -y / 2 }, { scale: 1 - y / height }] };
    const settle = interpolate(y, [height * 0.15, height * 0.7], [1, 0.25], Extrapolation.CLAMP);
    return {
      opacity: reducedMotion ? 1 : settle,
      transform: [{ translateY: -y * (reducedMotion ? 1 : 0.67) }, { scale: 1 }],
    };
  });

  const bg = colors.background;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: 0, left: 0, right: 0, height }, style]}
    >
      <Image
        source={SHOP}
        contentFit="cover"
        contentPosition={{ top: "55%" }}
        accessible={false}
        transition={220}
        style={[StyleSheet.absoluteFill, { backgroundColor: bg }]}
      />
      <LinearGradient
        colors={scrimStops.map((stop) => `${bg}${hexAlpha(stop.alpha)}`) as [string, string, ...string[]]}
        locations={SCRIM_LOCATIONS}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}
