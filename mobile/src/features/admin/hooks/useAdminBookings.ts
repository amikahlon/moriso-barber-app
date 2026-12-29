import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import { bookingsApi } from "../../../api";
import { adminKeys } from "../constants/queryKeys";
import { groupByDate, isCancelled } from "../model";

/**
 * The bookings from `from` to `to` in one request, grouped by date and
 * sorted by time. Cancelled ones are left out: the admin's calendar shows
 * what is going to happen, not what was called off.
 */
export function useAdminBookings(from: string, to: string) {
  // Tabs stay mounted: only the screen in view keeps polling.
  const isFocused = useIsFocused();
  const query = useQuery({
    queryKey: adminKeys.bookingsRange(from, to),
    queryFn: () => bookingsApi.getRange(from, to),
    staleTime: 30 * 1000,
    refetchOnMount: "always",
    refetchInterval: 60 * 1000,
    placeholderData: (previous) => previous,
    subscribed: isFocused,
  });

  const byDate = useMemo(() => groupByDate((query.data ?? []).filter((booking) => !isCancelled(booking))), [query.data]);

  return {
    byDate,
    isLoading: query.isLoading,
    isError: query.isError,
    /** No data for this range at all (not even an older copy): a real load failure. */
    isLoadingError: query.isError && query.data === undefined,
    /**
     * The bookings on screen belong to this range. False while another week's
     * stand in (placeholderData): an empty day then would read as "no bookings".
     */
    isReady: query.data !== undefined && !query.isPlaceholderData,
    refetch: query.refetch,
    /** For StaleNotice. */
    query,
  };
}
