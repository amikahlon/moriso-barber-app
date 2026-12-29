import { useMemo } from "react";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import { scheduleApi } from "../../../api";
import type { TimeSlot } from "../../../types";
import { normalizeDateKey, parseDateKey } from "../../../utils/calendar";
import { bookingQueryKeys } from "../../booking/constants/queryKeys";
import { useOpenDays } from "../../booking/hooks";
import { useShopTimeZone } from "../../settings/hooks";
import { dayLabel, isPastTime, type FreeTime } from "../model";

/** Open days scanned for the home strip; the full booking screen has the rest. */
const DAYS_SCANNED = 3;
/** Enough to fill the strip with a little scroll, not a whole calendar. */
const MAX_TIMES = 8;

/**
 * The days' slot queries as one value. Module-level, so React Query keeps the
 * combined result (and its `data` array) stable until a query really changes.
 */
const combineSlots = (results: UseQueryResult<TimeSlot[]>[]) => ({
  data: results.map((result) => result.data),
  isLoading: results.some((result) => result.isLoading),
  isError: results.some((result) => result.isLoadingError),
  refetch: () => Promise.all(results.map((result) => result.refetch())),
});

/**
 * The nearest free times for one service, across the next few open days, for
 * the quick-booking strip. Same slots endpoint and cache keys as the booking
 * screen, so a booking made in either place refreshes both. Disabled for
 * guests: the schedule needs a signed-in customer. Polls only while its
 * screen is in view.
 */
export function useQuickBookTimes(durationMinutes: number | null, { enabled = true }: { enabled?: boolean } = {}) {
  const isFocused = useIsFocused();
  const timeZone = useShopTimeZone();
  const openDays = useOpenDays({ enabled });
  const dates = useMemo(
    () =>
      (openDays.data ?? [])
        .slice(0, DAYS_SCANNED)
        .map((day) => normalizeDateKey(parseDateKey(day.date))),
    [openDays.data],
  );

  const slots = useQueries({
    queries: dates.map((date) => ({
      queryKey: bookingQueryKeys.slots(date, durationMinutes ?? 0),
      queryFn: () => scheduleApi.getSlots(date, durationMinutes!),
      enabled: enabled && !!durationMinutes,
      staleTime: 30 * 1000,
      refetchInterval: 60 * 1000,
    })),
    combine: combineSlots,
    subscribed: isFocused,
  });

  const times = useMemo<FreeTime[]>(() => {
    const now = new Date();
    const result: FreeTime[] = [];
    dates.forEach((date, i) => {
      for (const slot of slots.data[i] ?? []) {
        const time = slot.startTime.slice(0, 5);
        if (!slot.isAvailable || isPastTime(date, time, now, timeZone)) continue;
        result.push({ id: `${date}|${time}`, date, time, day: dayLabel(date, now) });
      }
    });
    return result.slice(0, MAX_TIMES);
  }, [dates, slots.data, timeZone]);

  const isLoading = enabled && (openDays.isLoading || (!!durationMinutes && slots.isLoading));
  const isError = openDays.isLoadingError || (times.length === 0 && slots.isError);

  return {
    times,
    isLoading,
    isError,
    refetch: () => Promise.all([openDays.refetch(), slots.refetch()]),
  };
}
