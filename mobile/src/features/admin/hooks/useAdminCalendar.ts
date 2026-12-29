import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { scheduleApi, type CalendarDay } from "../../../api/schedule.api";
import { adminKeys } from "../constants/queryKeys";

/**
 * Every day from `from` to `to` (at most 62), open or closed, keyed by date.
 * Fresh on every visit: the day's state is what the admin acts on.
 */
export function useAdminCalendar(from: string, to: string) {
  const query = useQuery({
    queryKey: adminKeys.calendarRange(from, to),
    queryFn: () => scheduleApi.getCalendar(from, to),
    staleTime: 30 * 1000,
    refetchOnMount: "always",
    placeholderData: (previous) => previous,
  });

  const byDate = useMemo(() => new Map<string, CalendarDay>((query.data ?? []).map((day) => [day.date, day])), [query.data]);

  return {
    byDate,
    isLoading: query.isLoading,
    isError: query.isError,
    /** No data for this range at all (not even an older copy): a real load failure. */
    isLoadingError: query.isError && query.data === undefined,
    /**
     * The data on screen belongs to this range. False while another week's data
     * stands in (placeholderData), which must never be read as this week's.
     */
    isReady: query.data !== undefined && !query.isPlaceholderData,
    refetch: query.refetch,
    /** For StaleNotice. */
    query,
  };
}
