import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { useScreenInsets } from "../../hooks/useScreenInsets";
import { elevation, radius, space, useTheme } from "../../theme";
import { Glass } from "../../ui";

const LOGO = require("../../../assets/new/new-logo-app.png");
const LOGO_HEIGHT = 31;

/** How far the capsule reaches below the top safe-area inset (its offset plus its height). */
export const BRAND_BAR_BOTTOM = space.xs + LOGO_HEIGHT + space.md * 2;
/** The pull (points) over which the spinner slides fully out from under the capsule. */
const PULL_REVEAL = 56;
/** Where the spinner rests while hidden: tucked under the capsule's lower half. */
const TUCKED = -28;
/** The finished spinner shrinks away, like the native one. */
const DONE_TIMING = { duration: 180 } as const;

/**
 * The brand, iOS 26 style: the coffee logo on a floating liquid-glass capsule
 * pinned under the status bar, the way iOS 26 floats its top controls instead
 * of drawing a bar. Content scrolls beneath it.
 *
 * Fixed: it never moves. With `pull` (home, iOS: the scroll offset from rest,
 * negative while pulling down), the refresh spinner comes out from under it: a
 * native ActivityIndicator tucked behind the capsule slides down and fades in with
 * the finger (UI thread) and turns while `refreshing`. Like the native spinner, once
 * a refresh ends it shrinks away even if the finger is still pulling, and comes back
 * only on the next pull from rest. The pull itself stays the native RefreshControl;
 * its own spinner is hidden.
 */
export function BrandBar({ pull, refreshing = false }: { pull?: SharedValue<number>; refreshing?: boolean }) {
  const insets = useScreenInsets();
  const { colors } = useTheme();
  // 1 from the end of a refresh until the content is back at rest.
  const done = useSharedValue(0);
  useEffect(() => {
    if (!refreshing) return;
    done.set(0);
    return () => done.set(1);
  }, [refreshing, done]);
  useAnimatedReaction(
    () => (pull ? pull.get() > -1 : true),
    (atRest) => {
      if (atRest) done.set(0);
    },
  );

  const reveal = useAnimatedStyle(() => {
    const y = pull ? pull.get() : 0;
    const shown = interpolate(y, [-PULL_REVEAL * 0.25, -PULL_REVEAL], [0, 1], "clamp");
    const finished = done.get() === 1;
    return {
      opacity: finished ? withTiming(0, DONE_TIMING) : shown,
      transform: [
        { translateY: interpolate(y, [0, -PULL_REVEAL], [TUCKED, 0], "clamp") },
        { scale: finished ? withTiming(0.5, DONE_TIMING) : 1 },
      ],
    };
  });

  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: insets.top + space.xs, left: 0, right: 0, alignItems: "center" }}
    >
      {pull ? (
        // Drawn before the capsule, so the capsule covers it while it is tucked.
        <Animated.View style={[{ position: "absolute", top: BRAND_BAR_BOTTOM - space.xs + space.sm }, reveal]}>
          <ActivityIndicator animating={refreshing} hidesWhenStopped={false} color={colors.accent} accessibilityLabel={refreshing ? "מרענן" : undefined} />
        </Animated.View>
      ) : null}
      <View style={{ borderRadius: radius.capsule, boxShadow: elevation.raised }}>
        <Glass style={{ borderRadius: radius.capsule, paddingHorizontal: space.xxl, paddingVertical: space.md }}>
          <Image
            source={LOGO}
            tintColor={colors.accent}
            contentFit="contain"
            accessibilityLabel="Moriso Barber Shop"
            style={{ width: 112, height: LOGO_HEIGHT }}
          />
        </Glass>
      </View>
    </View>
  );
}
