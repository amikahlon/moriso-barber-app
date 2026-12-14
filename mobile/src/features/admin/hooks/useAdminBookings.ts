import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { bookingsApi } from "../../../api";
import { adminKeys } from "../constants/queryKeys";
import { groupByDate, isCancelled } from "../model";

/**
 * The bookings from `from` to `to` in one request, grouped by date and
 * sorted by time. Cancelled ones are left out: the admin's calendar shows
 * what is going to happen, not what was called off.
 */
export function useAdminBookings(from: string, to: string) {
  const query = useQuery({
    queryKey: adminKeys.bookingsRange(from, to),
    queryFn: () => bookingsApi.getRange(from, to),
    staleTime: 30 * 1000,
    refetchOnMount: "always",
    refetchInterval: 60 * 1000,
    placeholderData: (previous) => previous,
  });

  const byDate = useMemo(() => groupByDate((query.data ?? []).filter((booking) => !isCancelled(booking))), [query.data]);

  return { byDate, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
