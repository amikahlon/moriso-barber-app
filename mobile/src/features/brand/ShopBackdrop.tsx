import { StyleSheet } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from "react-native-reanimated";
import { useTheme } from "../../theme";

const SHOP = require("../../../assets/images/barber.jpeg");

/**
 * The real shop, full-bleed behind the top of the home screen, the way hotel
 * and restaurant apps open on their space. One gradient: a faint cream wash at
 * the very top (the logo's own halo does the rest) and a melt into the cream
 * page at the bottom, under the glass card. Drawn under the scroll view: pull down and it stretches from the top
 * edge; scroll and it moves a third slower than the content (the drift is off
 * under Reduce Motion).
 */
export function ShopBackdrop({ scrollY, height }: { scrollY: SharedValue<number>; height: number }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  const style = useAnimatedStyle(() => {
    const y = scrollY.get();
    if (y < 0) return { transform: [{ translateY: -y / 2 }, { scale: 1 - y / height }] };
    return { transform: [{ translateY: -y * (reducedMotion ? 1 : 0.67) }, { scale: 1 }] };
  });

  const bg = colors.background;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: 0, left: 0, right: 0, height }, style]}
    >
      <Image
        source={SHOP}
        contentFit="cover"
        contentPosition={{ top: "55%" }}
        accessible={false}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[`${bg}66`, `${bg}00`, `${bg}00`, `${bg}B3`, bg]}
        locations={[0, 0.22, 0.55, 0.82, 1]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}
