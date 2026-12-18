import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import type { OpenDay } from "../../../api/schedule.api";
import { scheduleApi } from "../../../api";
import { useRefetchOnRefocus } from "../../../hooks";
import {
  normalizeDateKey,
  parseDateKey,
} from "../../../utils/calendar";
import { bookingQueryKeys } from "../constants/queryKeys";

/** `todayKey` onwards, in date order. */
const upcomingInOrder = (openDays: OpenDay[], todayKey: string) =>
  openDays
    .filter((day) => normalizeDateKey(parseDateKey(day.date)) >= todayKey)
    .sort((a, b) =>
      normalizeDateKey(parseDateKey(a.date)).localeCompare(
        normalizeDateKey(parseDateKey(b.date)),
      ),
    );

/**
 * `enabled: false` skips the request (open days need a signed-in customer).
 * Tabs stay mounted: only the screen in view polls, and it refetches the
 * moment it comes back into view.
 */
export const useOpenDays = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const isFocused = useIsFocused();
  // Stable for the whole day, so React Query reruns the selection only when the
  // data changes or the date does.
  const todayKey = normalizeDateKey(new Date());
  const select = useCallback((openDays: OpenDay[]) => upcomingInOrder(openDays, todayKey), [todayKey]);
  const query = useQuery({
    queryKey: bookingQueryKeys.openDays,
    queryFn: scheduleApi.getOpenDays,
    enabled,
    select,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: true,
    refetchInterval: enabled && isFocused ? 60 * 1000 : false,
  });
  useRefetchOnRefocus(query.refetch, enabled);
  return query;
};
