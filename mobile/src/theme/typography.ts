import type { TextStyle } from "react-native";

/**
 * System font (SF Hebrew on iOS) on Apple's text-style rhythm. Display is the
 * one expressive size (the next booking's time); everything else is quiet.
 */
export const type = {
  display: { fontSize: 64, lineHeight: 68, fontWeight: "200", letterSpacing: -2, fontVariant: ["tabular-nums"] },
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: "700", letterSpacing: -0.4 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "600", letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  body: { fontSize: 17, lineHeight: 22, fontWeight: "400" },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: "400" },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Dynamic Type bounds: chrome text (buttons, chips, headers) and display stop growing here; body is unbounded. */
export const fontScaleLimit = { chrome: 1.3, display: 1.2 } as const;
