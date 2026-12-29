import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import Animated, { SlideInUp, SlideOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import * as Updates from "expo-updates";

import { elevation, haptics, radius, screenPadding, space, touchTarget, useTheme } from "../../theme";
import { Glass, SymbolView, ThemedText } from "../../ui";
import { useIsOnline } from "../../hooks";

const LOGO = require("../../../assets/new/new-logo-app.png");
/** The wordmark's own proportions (904 x 245). */
const LOGO_WIDTH = 64;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 245) / 904);

/** The reload looks like a launch: the splash's cream and logo (app.json), fading out. */
const SPLASH_LOGO = require("../../../assets/splash-logo.png");
const SPLASH_BACKGROUND = "#F7F2EC";

/**
 * A launch already checks for an update (expo-updates, on load). The barber
 * and many customers leave the app open in the background for days, so coming
 * back also checks, at most this often (Expo's advice: on launch and on
 * foreground, never in a loop).
 */
const RESUME_CHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Checks for a new update when the app comes back to the foreground, and
 * downloads it in the background. Silent: a failure (offline, a slow line)
 * just waits for the next time. Does nothing in development or where updates
 * are off.
 */
function useCheckForUpdateOnResume() {
  // The launch itself has just checked (expo-updates, on load).
  const lastCheck = useRef(0);
  useEffect(() => {
    if (!Updates.isEnabled || __DEV__) return;
    lastCheck.current = Date.now();
    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "active" || Date.now() - lastCheck.current < RESUME_CHECK_INTERVAL_MS) return;
      lastCheck.current = Date.now();
      void (async () => {
        try {
          const result = await Updates.checkForUpdateAsync();
          if (result.isAvailable) await Updates.fetchUpdateAsync();
        } catch {
          // Next time.
        }
      })();
    });
    return () => subscription.remove();
  }, []);
}

/**
 * "גרסה חדשה מוכנה": once a new version has downloaded in the background, a
 * small glass card slides down from the top, with the Moriso wordmark, one
 * line, and "רענון". Tapping it restarts into the new version behind the
 * splash's cream and logo, so it feels like a launch. "לא עכשיו" (the x) hides
 * it for this session; the new version then simply starts next time the app
 * opens. Never during a reload, never offline (the offline capsule has that
 * place), never in development. The glass never fades (it slides): glass at
 * partial opacity renders wrong on iOS.
 */
export function UpdateBanner() {
  useCheckForUpdateOnResume();
  const { isUpdatePending } = Updates.useUpdates();
  const online = useIsOnline();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [dismissed, setDismissed] = useState(false);
  const [reloading, setReloading] = useState(false);

  if (!isUpdatePending || dismissed || !online) return null;

  const reload = async () => {
    if (reloading) return;
    haptics.confirm();
    setReloading(true);
    try {
      await Updates.reloadAsync({
        reloadScreenOptions: {
          backgroundColor: SPLASH_BACKGROUND,
          image: SPLASH_LOGO,
          imageResizeMode: "contain",
          fade: true,
          spinner: { enabled: false },
        },
      });
    } catch {
      // Could not restart now: the new version starts next time the app opens.
      setReloading(false);
      setDismissed(true);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", top: insets.top + space.sm, left: screenPadding, right: screenPadding }}
    >
      <Animated.View
        entering={SlideInUp.springify().damping(18)}
        exiting={SlideOutUp.duration(220)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{ borderRadius: radius.lg, boxShadow: elevation.raised }}
      >
        <Glass style={{ borderRadius: radius.lg, borderCurve: "continuous" }}>
          <View
            style={{
              flexDirection: "row-reverse",
              alignItems: "center",
              gap: space.md,
              paddingVertical: space.md,
              paddingRight: space.lg,
              paddingLeft: space.sm,
            }}
          >
            <Image
              source={LOGO}
              tintColor={colors.accent}
              contentFit="contain"
              accessibilityIgnoresInvertColors
              accessible={false}
              style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }}
            />
            <View style={{ width: 1, alignSelf: "stretch", backgroundColor: colors.border }} />
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText variant="subhead" chrome style={{ fontWeight: "700" }} numberOfLines={1}>
                גרסה חדשה מוכנה
              </ThemedText>
              <ThemedText variant="footnote" tone="muted" chrome numberOfLines={1}>
                כמה שיפורים קטנים מחכים לך
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="רענון לגרסה החדשה"
              disabled={reloading}
              onPress={() => void reload()}
              hitSlop={6}
              style={({ pressed }) => ({
                minHeight: 34,
                justifyContent: "center",
                paddingHorizontal: space.lg,
                borderRadius: radius.capsule,
                backgroundColor: colors.accent,
                opacity: pressed || reloading ? 0.7 : 1,
              })}
            >
              <ThemedText variant="footnote" tone="onAccent" chrome style={{ fontWeight: "700" }}>
                {reloading ? "מרענן..." : "רענון"}
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="לא עכשיו"
              onPress={() => setDismissed(true)}
              hitSlop={8}
              style={({ pressed }) => ({
                width: touchTarget - 12,
                height: touchTarget - 12,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.5 : 1,
              })}
            >
              <SymbolView name="xmark" tintColor={colors.textMuted} size={12} weight="semibold" />
            </Pressable>
          </View>
        </Glass>
      </Animated.View>
    </View>
  );
}
