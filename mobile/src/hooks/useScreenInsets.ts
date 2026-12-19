import { initialWindowMetrics, useSafeAreaInsets, type EdgeInsets } from "react-native-safe-area-context";

/**
 * Safe-area insets that do not blink when a tab opens.
 *
 * On iOS, NativeTabs wraps each tab in its own SafeAreaProvider. A tab that is
 * shown for the first time (or re-attached) measures its insets while still
 * detached from the window, so for a frame or two it reports a top inset of 0:
 * the page title jumps up under the Dynamic Island and back down. The app is
 * portrait-only, so the window's insets at launch are the true floor: never
 * go below them. Off iOS (or on web, where there are no window metrics) this is
 * plain `useSafeAreaInsets`.
 */
export function useScreenInsets(): EdgeInsets {
  const insets = useSafeAreaInsets();
  const window = initialWindowMetrics?.insets;
  if (!window) return insets;
  return {
    top: Math.max(insets.top, window.top),
    bottom: Math.max(insets.bottom, window.bottom),
    left: insets.left,
    right: insets.right,
  };
}
