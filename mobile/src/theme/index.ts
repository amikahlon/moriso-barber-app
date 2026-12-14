/**
 * Moriso design system: "cream & coffee under glass".
 * Source of truth: MOBILE-DESIGN.md (## Design System). Every value here traces
 * to it; add a token there first, then here.
 *
 * Screens import only from here and src/ui.
 */
import { useColorScheme } from "react-native";
import { palettes } from "./colors";

export { palettes, type ColorTokens } from "./colors";
export { type, fontScaleLimit, type TypeVariant } from "./typography";
export { space, screenPadding, sectionGap, radius, touchTarget, rowIconColumn, rowSeparatorInset } from "./layout";
export { elevation } from "./elevation";
export { easing, duration, pressSpring, pressScale, selectTransition, layoutTransition } from "./motion";
export { haptics } from "./haptics";

export type ColorScheme = "light" | "dark";

export function useTheme() {
  const scheme: ColorScheme = useColorScheme() === "dark" ? "dark" : "light";
  return { scheme, colors: palettes[scheme] } as const;
}
