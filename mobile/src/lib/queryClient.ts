import { AppState, Platform, type AppStateStatus } from "react-native";
import NetInfo, { type NetInfoState } from "@react-native-community/netinfo";
import { QueryClient, focusManager, onlineManager } from "@tanstack/react-query";

import { isTimeoutError } from "../api/errors";

/** A 4xx is the server's answer, not a hiccup: asking again gives the same answer. */
const isClientError = (error: unknown) => {
  const status = (error as { response?: { status?: number } }).response?.status;
  return status !== undefined && status >= 400 && status < 500;
};

/**
 * Requests run whatever the network says ("always"), so every screen keeps
 * its designed error state with "נסה שוב" instead of waiting silently; with
 * no connection they fail at once rather than retrying into the void, and
 * active screens refetch by themselves when the connection returns.
 * Mutations never retry: a booking must not be sent twice.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: "always",
      // React Query turns this off for "always"; the app wants it on.
      refetchOnReconnect: true,
      // A dropped line gets two more tries; a server too slow to answer within
      // the time limit gets one (each try waits the whole limit again).
      retry: (failureCount, error) =>
        onlineManager.isOnline() && !isClientError(error) && failureCount < (isTimeoutError(error) ? 1 : 2),
    },
    mutations: {
      networkMode: "always",
    },
  },
});

/**
 * Online means a network that reaches the internet. `isInternetReachable` is
 * null until NetInfo has checked; only a definite "no" counts as offline.
 */
export const isOnlineState = (state: NetInfoState) =>
  state.isConnected !== false && state.isInternetReachable !== false;

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(isOnlineState(state));
  }),
);

/**
 * React Query refetches stale data when the window regains focus; on native
 * there is no window, so returning to the app counts as focus. The barber leaves
 * the app in the background all day, and the calendar must be current on return.
 */
function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== "web") focusManager.setFocused(status === "active");
}

AppState.addEventListener("change", onAppStateChange);
