import { View } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { elevation, radius, space, useTheme } from "../../theme";
import { Glass } from "../../ui";

const LOGO = require("../../../assets/new/new-logo-app.png");

/**
 * The brand, iOS 26 style: the coffee logo on a floating liquid-glass capsule
 * pinned under the status bar, the way iOS 26 floats its top controls instead
 * of drawing a bar. Content scrolls beneath it.
 */
export function BrandBar() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: insets.top + space.xs, left: 0, right: 0, alignItems: "center" }}
    >
      <View style={{ borderRadius: radius.capsule, boxShadow: elevation.raised }}>
        <Glass style={{ borderRadius: radius.capsule, paddingHorizontal: space.xxl, paddingVertical: space.md }}>
          <Image
            source={LOGO}
            tintColor={colors.accent}
            contentFit="contain"
            accessibilityLabel="Moriso Barber Shop"
            style={{ width: 112, height: 31 }}
          />
        </Glass>
      </View>
    </View>
  );
}
