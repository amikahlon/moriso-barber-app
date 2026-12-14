import { ActivityIndicator, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { space, useTheme } from "../../theme";

const LOGO = require("../../../assets/splash-logo.png");

/** Must match `imageWidth` of expo-splash-screen in app.json, so the handoff does not jump. */
export const LAUNCH_LOGO_WIDTH = 180;
const LOGO_HEIGHT = Math.round((LAUNCH_LOGO_WIDTH * 228) / 862);

/**
 * The in-app continuation of the native splash: the same cream, the same
 * coffee logo at the same size and position, so the switch is invisible.
 * Shown while the session and the user load. If that takes long, a quiet
 * spinner fades in under the logo (after 800ms, so fast launches never see it).
 */
export function LaunchScreen() {
  const { colors } = useTheme();

  return (
    <View
      accessible
      accessibilityLabel="Moriso Barber Shop, טוען"
      style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}
    >
      <StatusBar style="dark" />
      <Image source={LOGO} contentFit="contain" style={{ width: LAUNCH_LOGO_WIDTH, height: LOGO_HEIGHT }} />
      {/* Absolute, so the logo stays exactly where the native splash put it. */}
      <Animated.View
        entering={FadeIn.duration(400).delay(800)}
        style={{ position: "absolute", top: "50%", marginTop: LOGO_HEIGHT / 2 + space.xxxl }}
      >
        <ActivityIndicator color={colors.textMuted} />
      </Animated.View>
    </View>
  );
}
