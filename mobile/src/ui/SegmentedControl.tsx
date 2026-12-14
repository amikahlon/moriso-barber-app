import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { elevation, haptics, radius, space, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

interface Option<K extends string> {
  key: K;
  label: string;
}

const INSET = 3;
const SNAP = { duration: 320, dampingRatio: 0.82 } as const;

/**
 * An iOS-style segmented control: a muted track and a white thumb that slides
 * to the chosen segment (first option on the right). The thumb is absolute and
 * childless, so only its transform animates; labels never move.
 */
export function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<K>[];
  value: K;
  onChange: (key: K) => void;
}) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const segment = trackWidth > 0 ? (trackWidth - INSET * 2) / options.length : 0;
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  // Right to left: option 0 sits at the right edge.
  const target = (options.length - 1 - index) * segment;

  const x = useSharedValue(target);
  useEffect(() => {
    x.set(reducedMotion || segment === 0 ? target : withSpring(target, SNAP));
  }, [target, segment, reducedMotion, x]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      style={{
        flexDirection: "row-reverse",
        padding: INSET,
        borderRadius: radius.capsule,
        backgroundColor: colors.surfaceMuted,
      }}
    >
      {segment > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: INSET,
              bottom: INSET,
              left: INSET,
              width: segment,
              borderRadius: radius.capsule,
              backgroundColor: colors.surface,
              boxShadow: elevation.soft,
            },
            thumbStyle,
          ]}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => {
              if (selected) return;
              haptics.select();
              onChange(option.key);
            }}
            style={{ flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", paddingHorizontal: space.md }}
          >
            <ThemedText
              variant="subhead"
              tone={selected ? "primary" : "muted"}
              chrome
              align="center"
              style={{ fontWeight: selected ? "600" : "500" }}
            >
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
