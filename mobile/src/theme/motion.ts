import { Easing, LinearTransition, cubicBezier, type CSSTransitionProperties } from "react-native-reanimated";

/**
 * Motion posture: quiet and fast. Press feedback on every touchable, short
 * color changes on selection, layout transitions when content unfolds.
 * Navigation transitions stay native. Every decorative motion respects
 * Reduce Motion at the call site (useReducedMotion).
 */

/** Strong ease-out for UI (never ease-in). */
export const easing = {
  out: Easing.bezier(0.23, 1, 0.32, 1),
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
} as const;

export const duration = { select: 160, fade: 200, layout: 260 } as const;

/** Press feedback: a spring to 0.97 on the UI thread. */
export const pressSpring = { damping: 20, stiffness: 300 } as const;
export const pressScale = 0.97;

/** Selection (chips, tiles): color crossfades in 160ms. Spread into a PressableScale style. */
export const selectTransition: CSSTransitionProperties = {
  transitionProperty: ["backgroundColor", "borderColor"],
  transitionDuration: duration.select,
  transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
};

/** A container that grows or shrinks when content unfolds (opening hours, details). */
export const layoutTransition = LinearTransition.duration(duration.layout).easing(easing.out);
