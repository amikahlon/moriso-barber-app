import { Text, type TextProps } from "react-native";
import { fontScaleLimit, type, useTheme, type ColorTokens, type TypeVariant } from "../theme";

export type TextTone = "primary" | "muted" | "accent" | "onAccent" | "destructive" | "success";

const toneColor: Record<TextTone, keyof ColorTokens> = {
  primary: "textPrimary",
  muted: "textMuted",
  accent: "accent",
  onAccent: "onAccent",
  destructive: "destructive",
  success: "success",
};

export interface ThemedTextProps extends TextProps {
  variant?: TypeVariant;
  tone?: TextTone;
  /** Button labels, chips, headers: Dynamic Type stops growing at 1.3x. Body text stays unbounded. */
  chrome?: boolean;
  align?: "right" | "center" | "left";
}

/**
 * The only way screens set text: a variant from the type scale and a tone from
 * the palette. Hebrew is right-aligned by default (the app runs left-to-right).
 */
export function ThemedText({
  variant = "body",
  tone = "primary",
  chrome = false,
  align = "right",
  style,
  ...props
}: ThemedTextProps) {
  const { colors } = useTheme();
  const limit = variant === "display" ? fontScaleLimit.display : chrome ? fontScaleLimit.chrome : undefined;

  return (
    <Text
      maxFontSizeMultiplier={limit}
      style={[type[variant], { color: colors[toneColor[tone]], textAlign: align, writingDirection: "rtl" }, style]}
      {...props}
    />
  );
}
