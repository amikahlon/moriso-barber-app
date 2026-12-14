import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";

import { scheduleApi } from "../../../api";
import { normalizeDateKey, parseDateKey } from "../../../utils/calendar";
import { bookingQueryKeys } from "../../booking/constants/queryKeys";
import { useOpenDays } from "../../booking/hooks";
import { dayLabel, isPastTime, type FreeTime } from "../model";

/** Open days scanned for the home strip; the full booking screen has the rest. */
const DAYS_SCANNED = 3;
/** Enough to fill the strip with a little scroll, not a whole calendar. */
const MAX_TIMES = 8;

/**
 * The nearest free times for one service, across the next few open days, for
 * the quick-booking strip. Same slots endpoint and cache keys as the booking
 * screen, so a booking made in either place refreshes both. Disabled for
 * guests: the schedule needs a signed-in customer.
 */
export function useQuickBookTimes(durationMinutes: number | null, { enabled = true }: { enabled?: boolean } = {}) {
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
  });

  const times = useMemo<FreeTime[]>(() => {
    const now = new Date();
    const result: FreeTime[] = [];
    dates.forEach((date, i) => {
      for (const slot of slots[i]?.data ?? []) {
        const time = slot.startTime.slice(0, 5);
        if (!slot.isAvailable || isPastTime(date, time, now)) continue;
        result.push({ id: `${date}|${time}`, date, time, day: dayLabel(date, now) });
      }
    });
    return result.slice(0, MAX_TIMES);
    // `slots` is a new array each render; its data stamps are the real dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dates, slots.map((q) => q.dataUpdatedAt).join()]);

  const isLoading =
    enabled && (openDays.isLoading || (!!durationMinutes && slots.some((q) => q.isLoading)));
  const isError = openDays.isError || (times.length === 0 && slots.some((q) => q.isError));

  return {
    times,
    isLoading,
    isError,
    refetch: () => Promise.all([openDays.refetch(), ...slots.map((q) => q.refetch())]),
  };
}
