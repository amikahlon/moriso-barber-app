import { useSyncExternalStore } from "react";
import { focusManager } from "@tanstack/react-query";

const subscribe = (onChange: () => void) => focusManager.subscribe(onChange);
const isActive = () => focusManager.isFocused();

/**
 * Whether the app is in the foreground (AppState "active", through React
 * Query's focusManager, which src/lib/queryClient.ts already keeps in step).
 * For moments the customer must see happen, like new punches landing.
 */
export function useIsAppActive() {
  return useSyncExternalStore(subscribe, isActive, isActive);
}
