import { Redirect, Slot, router, usePathname } from "expo-router";
import { KeyboardAvoidingView, View, useWindowDimensions } from "react-native";
import Animated, { FadeInDown, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandBar, ShopBackdrop } from "../../src/features/brand";
import { LaunchScreen, UserPending } from "../../src/features/launch";
import { useCurrentUserQuery } from "../../src/features/auth/hooks";
import { getHomeRouteForRole } from "../../src/features/auth/utils/getHomeRouteForRole";
import { useAuth } from "../../src/hooks";
import { easing, elevation, layoutTransition, radius, screenPadding, space, useTheme } from "../../src/theme";
import { Button, Glass, SegmentedControl } from "../../src/ui";

type Mode = "login" | "register";

const MODES: { key: Mode; label: string }[] = [
  { key: "login", label: "התחברות" },
  { key: "register", label: "הרשמה" },
];

/**
 * The auth shell, in the home screen's language: the shop photo full-bleed,
 * the brand on its glass capsule, and one glass card rising over the photo.
 * The card holds a segmented control (sign in / sign up) and the current
 * screen's form. Switching swaps only the form; the photo and the card stay,
 * and the card eases to its new height.
 */
export default function AuthLayout() {
  const { isAuthReady, isAuthenticated } = useAuth();
  const currentUserQuery = useCurrentUserQuery();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { colors } = useTheme();
  const pathname = usePathname();
  const mode: Mode = pathname.endsWith("register") ? "register" : "login";

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  if (!isAuthReady) {
    return <LaunchScreen />;
  }

  if (isAuthenticated) {
    // The role decides where to go: never guess it from a failed load.
    if (!currentUserQuery.data) {
      return <UserPending query={currentUserQuery} />;
    }

    return <Redirect href={getHomeRouteForRole(currentUserQuery.data.role)} />;
  }

  const photoHeight = Math.round(height * 0.62);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="dark" />
      <ShopBackdrop scrollY={scrollY} height={photoHeight} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={process.env.EXPO_OS === "ios" ? "padding" : undefined}>
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "flex-end",
            paddingTop: insets.top + Math.round(height * 0.22),
            paddingBottom: insets.bottom + space.lg,
            paddingHorizontal: screenPadding,
            gap: space.md,
          }}
        >
          {/* The card rises once, when the auth flow opens (never on switching). */}
          <Animated.View
            entering={FadeInDown.duration(520).easing(easing.out).withInitialValues({ transform: [{ translateY: 48 }] })}
            layout={layoutTransition}
            style={{ borderRadius: radius.lg, boxShadow: elevation.hero }}
          >
            <Glass style={{ borderRadius: radius.lg, borderCurve: "continuous", padding: space.xl, gap: space.xl }}>
              <SegmentedControl
                options={MODES}
                value={mode}
                onChange={(next) => router.replace(next === "register" ? "/(auth)/register" : "/(auth)/login")}
              />
              <Slot />
            </Glass>
          </Animated.View>

          <Button
            variant="plain"
            tone="muted"
            label="המשך כאורח"
            onPress={() => router.replace("/(app)/home")}
          />
        </Animated.ScrollView>
      </KeyboardAvoidingView>

      <BrandBar />
    </View>
  );
}
