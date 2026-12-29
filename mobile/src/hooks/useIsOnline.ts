import { useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const isOnline = () => onlineManager.isOnline();

/**
 * Whether the device can reach the internet (NetInfo, through React Query's
 * onlineManager: only a definite "no" counts as offline). Screens use it to
 * say why something could not load, instead of a bare "failed".
 */
export function useIsOnline() {
  return useSyncExternalStore(subscribe, isOnline, isOnline);
}
