import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  type CSSTransitionProperties,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { pressScale, pressSpring } from "../theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, "style"> {
  /** Plain styles, plus Reanimated CSS transitions (e.g. selectTransition). */
  style?: StyleProp<ViewStyle & CSSTransitionProperties>;
}

/**
 * Press feedback for everything tappable that is not a list row: a spring to
 * 0.97 on the UI thread, no re-render per press. Scale only, never opacity, so
 * it is safe around glass. Haptics fire at the call site, on the confirmed action.
 */
export function PressableScale({ disabled, style, onPressIn, onPressOut, ...props }: PressableScaleProps) {
  const pressed = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.get() * (1 - pressScale) }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        if (!reducedMotion && !disabled) pressed.set(withSpring(1, pressSpring));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withSpring(0, pressSpring));
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    />
  );
}
