import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Image } from "expo-image";

import { easing, useTheme } from "../theme";

const LOGO = require("../../assets/new/new-logo-app.png");
/** The wordmark's own proportions (904 x 245). */
const LOGO_WIDTH = 88;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 245) / 904);
/** One slow breath: the logo fades and grows a hair, then settles back. */
const BREATH = { duration: 1100, easing: easing.inOut } as const;
/** Fast loads never see it: it fades in only after this long. */
const APPEAR_DELAY_MS = 200;

/**
 * A screen's first load: the Moriso wordmark, small and coffee, breathing
 * slowly in the middle of the space the content will take (pass that space's
 * height or aspect ratio as `style`, so nothing jumps when it lands). It
 * fades in after a beat, so a quick load shows nothing at all. UI thread,
 * opacity and scale only; still under Reduce Motion. For a part of a screen
 * (days, times, a line) use `Skeleton`.
 */
export function LogoLoader({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const breath = useSharedValue(0);
  useEffect(() => {
    if (reducedMotion) return;
    breath.set(withRepeat(withTiming(1, BREATH), -1, true));
  }, [reducedMotion, breath]);
  const logoStyle = useAnimatedStyle(() => {
    const b = breath.get();
    return { opacity: 0.35 + b * 0.45, transform: [{ scale: 0.96 + b * 0.04 }] };
  });

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={[{ minHeight: 160, alignItems: "center", justifyContent: "center" }, style]}
    >
      <Animated.View entering={FadeIn.delay(APPEAR_DELAY_MS).duration(300)}>
        <Animated.View style={reducedMotion ? { opacity: 0.6 } : logoStyle}>
          <Image
            source={LOGO}
            tintColor={colors.accent}
            contentFit="contain"
            accessibilityIgnoresInvertColors
            style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
