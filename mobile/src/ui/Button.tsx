import type { ReactNode } from "react";
import { ActivityIndicator, type StyleProp, type ViewStyle } from "react-native";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { elevation, radius, space, touchTarget, useTheme } from "../theme";
import { Glass } from "./Glass";
import { PressableScale, type PressableScaleProps } from "./PressableScale";
import { ThemedText, type TextTone } from "./ThemedText";

interface ButtonProps extends Omit<PressableScaleProps, "style" | "children"> {
  /**
   * primary: the screen's one coffee action (coffee liquid glass, solid coffee elsewhere).
   * secondary: a white capsule with a soft shadow.
   * plain: text only, for links and quiet alternatives ("המשך כאורח").
   */
  variant?: "primary" | "secondary" | "plain";
  label?: string;
  icon?: SFSymbol;
  /** Secondary and plain label color. Primary is always on-accent. */
  tone?: Extract<TextTone, "accent" | "primary" | "muted" | "success" | "destructive">;
  /** Shows a spinner in place of the content and blocks presses. */
  loading?: boolean;
  /** Outer layout only (flex, alignSelf, margins). */
  style?: StyleProp<ViewStyle>;
  /** Custom content in place of icon + label (e.g. a two-line summary and a price). */
  children?: ReactNode;
}

const toneColor = {
  accent: "accent",
  primary: "textPrimary",
  muted: "textMuted",
  success: "success",
  destructive: "destructive",
} as const;

/**
 * Buttons. One primary per screen: it is the only solid coffee element, so the
 * eye always knows where the action is. Haptics stay at the call site.
 */
export function Button({
  variant = "secondary",
  label,
  icon,
  tone = "accent",
  loading = false,
  disabled,
  style,
  children,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  const blocked = disabled || loading;
  const a11y = {
    accessibilityLabel: label,
    accessibilityState: { disabled: !!blocked, busy: loading },
    ...props,
    disabled: blocked,
  };

  if (variant === "primary") {
    return (
      <PressableScale {...a11y} style={[{ borderRadius: radius.capsule, opacity: disabled && !loading ? 0.5 : 1 }, style]}>
        <Glass
          variant="accent"
          interactive
          style={{
            minHeight: 54,
            borderRadius: radius.capsule,
            flexDirection: "row-reverse",
            alignItems: "center",
            justifyContent: children && !loading ? undefined : "center",
            paddingHorizontal: space.xl,
            gap: space.md,
          }}
        >
          {loading ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            children ?? (
              <>
                {icon ? <SymbolView name={icon} tintColor={colors.onAccent} size={17} /> : null}
                <ThemedText variant="headline" tone="onAccent" chrome align="center">
                  {label}
                </ThemedText>
              </>
            )
          )}
        </Glass>
      </PressableScale>
    );
  }

  const plain = variant === "plain";
  return (
    <PressableScale
      {...a11y}
      style={[
        {
          minHeight: plain ? touchTarget : 48,
          borderRadius: radius.capsule,
          backgroundColor: plain ? "transparent" : colors.surface,
          boxShadow: plain ? undefined : elevation.soft,
          flexDirection: "row-reverse",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: plain ? space.md : space.lg,
          gap: space.sm,
          opacity: disabled && !loading ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[toneColor[tone]]} />
      ) : (
        children ?? (
          <>
            {icon ? <SymbolView name={icon} tintColor={colors[toneColor[tone]]} size={16} /> : null}
            <ThemedText variant={plain ? "subhead" : "headline"} tone={tone} chrome align="center" style={plain ? { fontWeight: "600" } : undefined}>
              {label}
            </ThemedText>
          </>
        )
      )}
    </PressableScale>
  );
}
