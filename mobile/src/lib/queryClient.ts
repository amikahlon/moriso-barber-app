import { AppState, Platform, type AppStateStatus } from "react-native";
import { QueryClient, focusManager } from "@tanstack/react-query";

/** A 4xx is the server's answer, not a hiccup: asking again gives the same answer. */
const isClientError = (error: unknown) => {
  const status = (error as { response?: { status?: number } }).response?.status;
  return status !== undefined && status >= 400 && status < 500;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => !isClientError(error) && failureCount < 2,
    },
  },
});

/**
 * React Query refetches stale data when the window regains focus; on native
 * there is no window, so returning to the app counts as focus. The barber leaves
 * the app in the background all day, and the calendar must be current on return.
 */
function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== "web") focusManager.setFocused(status === "active");
}

AppState.addEventListener("change", onAppStateChange);
