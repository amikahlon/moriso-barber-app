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

  return { byDate, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
