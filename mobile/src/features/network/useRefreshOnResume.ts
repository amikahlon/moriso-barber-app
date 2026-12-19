import { useEffect } from "react";
import { AppState } from "react-native";
import { onlineManager, useQueryClient, type Query } from "@tanstack/react-query";

import { bookingQueryKeys } from "../booking/constants/queryKeys";
import { homeQueryKeys } from "../home/constants/queryKeys";
import { punchCardQueryKeys } from "../punch-card/constants/queryKeys";
import { settingsQueryKeys } from "../settings/constants/queryKeys";

/** Away for less than this (a glance at a message, the control center) is not a return. */
export const RESUME_THRESHOLD_MS = 30 * 1000;

/**
 * What a customer must see current after a while away: the barber's messages,
 * whether booking is open (settings), the services, their next booking and their
 * punch card. Slots and open days refetch on every focus already; the admin
 * screens go stale after 30 seconds and refetch on focus by themselves.
 */
const RESUME_ROOTS = new Set<unknown>([
  homeQueryKeys.alerts[0],
  homeQueryKeys.myBooking[0],
  settingsQueryKeys.settings[0],
  bookingQueryKeys.services[0],
  punchCardQueryKeys.mine[0],
]);

const isResumeQuery = (query: Query) => RESUME_ROOTS.has(query.queryKey[0]);

/**
 * After 30 seconds or more in the background, marks the customer's data stale.
 * Online: the queries on screen refetch now; the rest refetch when their screen
 * next subscribes. Offline: nothing is sent; React Query refetches the stale
 * queries itself when the connection returns (refetchOnReconnect).
 * The cached data stays on screen throughout (an invalidation is a background
 * fetch, never a loading state), and `cancelRefetch: false` joins a fetch that is
 * already running (the focus refetch, a poll) instead of sending a second one.
 */
export function useRefreshOnResume() {
  const queryClient = useQueryClient();

  useEffect(() => {
    let leftAt: number | null = AppState.currentState === "active" ? null : Date.now();

    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "active") {
        // iOS passes through "inactive" on the way out: count from the first step.
        leftAt ??= Date.now();
        return;
      }
      const awayMs = leftAt === null ? 0 : Date.now() - leftAt;
      leftAt = null;
      if (awayMs < RESUME_THRESHOLD_MS) return;

      void queryClient.invalidateQueries(
        { predicate: isResumeQuery, refetchType: onlineManager.isOnline() ? "active" : "none" },
        { cancelRefetch: false },
      );
    });

    return () => subscription.remove();
  }, [queryClient]);
}
