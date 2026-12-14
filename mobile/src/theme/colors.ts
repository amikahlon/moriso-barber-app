/**
 * Semantic color tokens, light and dark. One accent (coffee), one warm-gray
 * family. Screens never use hex values: they ask for a role.
 */

type ColorKey =
  | "background"
  | "surface"
  | "surfaceMuted"
  | "textPrimary"
  | "textMuted"
  | "accent"
  | "onAccent"
  | "border"
  | "destructive"
  | "success"
  | "glassTint"
  | "glassFallback"
  | "glassTintClear"
  | "glassFallbackClear"
  | "scrim";

export type ColorTokens = Record<ColorKey, string>;

const light: ColorTokens = {
  background: "#F7F2EC", // cream page
  surface: "#FFFFFF", // groups, tiles, secondary buttons
  surfaceMuted: "#EFE7DE", // pressed rows, selected chips, quiet fills
  textPrimary: "#2A2019", // near-black coffee, never pure black
  textMuted: "#8A7B6E", // the one warm gray
  accent: "#6F4E37", // coffee: logo, the primary action, selection
  onAccent: "#FFFFFF",
  border: "rgba(42,32,25,0.10)", // hairlines
  destructive: "#B4463C",
  success: "#2F9E5B", // status only ("open now", "added")
  glassTint: "rgba(255,252,248,0.35)", // liquid glass (iOS 26+)
  glassFallback: "rgba(255,252,248,0.82)", // blur fallback, denser
  glassTintClear: "rgba(255,252,248,0.14)", // glass over a photo: more of it shows
  glassFallbackClear: "rgba(255,252,248,0.56)",
  scrim: "rgba(42,32,25,0.32)", // dims the page behind a side menu
};

const dark: ColorTokens = {
  background: "#17120E",
  surface: "#221B16",
  surfaceMuted: "#2C241E",
  textPrimary: "#F4EDE6",
  textMuted: "#A99A8C",
  accent: "#C9A27E", // latte: coffee would sink on dark
  onAccent: "#1B140F",
  border: "rgba(244,237,230,0.12)",
  destructive: "#E57A6E",
  success: "#4CC77A",
  glassTint: "rgba(34,27,22,0.35)",
  glassFallback: "rgba(34,27,22,0.82)",
  glassTintClear: "rgba(34,27,22,0.14)",
  glassFallbackClear: "rgba(34,27,22,0.56)",
  scrim: "rgba(0,0,0,0.55)",
};

export const palettes = { light, dark } as const;
