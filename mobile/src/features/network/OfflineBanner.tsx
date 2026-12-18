import { useSyncExternalStore } from "react";
import { View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { onlineManager } from "@tanstack/react-query";

import { elevation, radius, space, useTheme } from "../../theme";
import { SymbolView, ThemedText } from "../../ui";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const isOnline = () => onlineManager.isOnline();

/** Whether the device can reach the internet (NetInfo, through React Query's onlineManager). */
export function useIsOnline() {
  return useSyncExternalStore(subscribe, isOnline, isOnline);
}

/**
 * A small capsule at the top of every screen while there is no connection,
 * so a failed load reads as "offline", not "broken". It never takes touches;
 * screens refetch on their own when the connection returns.
 */
export function OfflineBanner() {
  const online = useIsOnline();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  if (online) return null;

  return (
    <View pointerEvents="none" style={{ position: "absolute", top: insets.top + space.sm, left: 0, right: 0, alignItems: "center" }}>
      <Animated.View
        entering={FadeInUp.duration(250)}
        exiting={FadeOutUp.duration(200)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.sm,
          paddingVertical: space.sm,
          paddingHorizontal: space.lg,
          borderRadius: radius.capsule,
          backgroundColor: colors.textPrimary,
          boxShadow: elevation.raised,
        }}
      >
        <SymbolView name="wifi.slash" size={14} tintColor={colors.background} />
        <ThemedText variant="footnote" chrome style={{ color: colors.background, fontWeight: "600" }}>
          אין חיבור לאינטרנט
        </ThemedText>
      </Animated.View>
    </View>
  );
}
