import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useTheme, type ColorTokens } from "../theme";

const canUseLiquidGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** "Reduce Transparency" is an iOS setting; elsewhere it is always off. */
function useReduceTransparency() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (process.env.EXPO_OS !== "ios") return;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(setEnabled);
    const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setEnabled);
    return () => subscription.remove();
  }, []);
  return enabled;
}

/**
 * regular: floating chrome on the page (the brand capsule).
 * clear: the hero over a photo, so more of the photo shows.
 * accent: the coffee primary action.
 */
export type GlassVariant = "regular" | "clear" | "accent";

const recipes: Record<GlassVariant, { tint: keyof ColorTokens; fallback: keyof ColorTokens; solid: keyof ColorTokens }> = {
  regular: { tint: "glassTint", fallback: "glassFallback", solid: "surface" },
  clear: { tint: "glassTintClear", fallback: "glassFallbackClear", solid: "surface" },
  accent: { tint: "accent", fallback: "accent", solid: "accent" },
};

interface GlassProps {
  variant?: GlassVariant;
  /** Reacts to touch (iOS 26). For buttons only. */
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * Liquid glass on iOS 26+, a tinted blur elsewhere, a solid surface under
 * Reduce Transparency. Budget: the hero, floating chrome and the primary
 * action. Never on ordinary groups. Never clip it or animate its opacity.
 */
export function Glass({ variant = "regular", interactive = false, style, children }: GlassProps) {
  const { scheme, colors } = useTheme();
  const reduceTransparency = useReduceTransparency();
  const recipe = recipes[variant];

  if (reduceTransparency) {
    return <View style={[{ backgroundColor: colors[recipe.solid] }, style]}>{children}</View>;
  }
  if (canUseLiquidGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={scheme}
        tintColor={colors[recipe.tint]}
        isInteractive={interactive}
        style={style}
      >
        {children}
      </GlassView>
    );
  }
  return (
    <BlurView tint={scheme} intensity={60} style={[{ overflow: "hidden" }, style]}>
      {/* BlurView sets its own background, so the tint is a layer of its own. */}
      <View pointerEvents="none" style={{ position: "absolute", inset: 0, backgroundColor: colors[recipe.fallback] }} />
      {children}
    </BlurView>
  );
}
