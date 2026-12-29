import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import { bookingsApi } from "../../../api";
import { useAuth, useClockAt } from "../../../hooks";
import type { Booking } from "../../../types";
import { useSettingsQuery, useShopTimeZone } from "../../settings/hooks";
import { homeQueryKeys } from "../constants/queryKeys";
import { bookingMoments, cancelStateOf, getUpcomingBookings, sortBookingsByStart, type CancelPolicy } from "../utils/bookings";

/**
 * A fresh list is reused for this long instead of fetched again, so moving
 * between home, התורים שלי and הכרטיסייה quickly sends one request, not one per
 * tab. Everything that must be current still fetches at once: the 60-second
 * poll, pull to refresh, the app coming back, the connection returning (when
 * stale), a push about a booking, and every booking or cancel (invalidation).
 */
const MY_BOOKINGS_STALE_MS = 15 * 1000;

export const useMyBooking = () => {
  const { isAuthenticated } = useAuth();
  // Tabs stay mounted: only the screen in view keeps polling.
  const isFocused = useIsFocused();
  const query = useQuery({
    queryKey: homeQueryKeys.myBooking,
    queryFn: () => bookingsApi.getMyBooking(),
    enabled: isAuthenticated,
    staleTime: MY_BOOKINGS_STALE_MS,
    refetchInterval: isAuthenticated ? 60 * 1000 : false,
    subscribed: isFocused,
  });

  // The shop's time zone and cancel notice, read as the server reads them.
  const { data: settings } = useSettingsQuery();
  const timeZone = useShopTimeZone();
  const minNoticeMinutes = settings?.minCancelNoticeMinutes;
  const policy = useMemo<CancelPolicy>(() => ({ timeZone, minNoticeMinutes }), [timeZone, minNoticeMinutes]);

  // The list depends on the clock as well as the data: a booking that ends
  // leaves it then, and cancelling closes at its notice, even when a refetch
  // brings back the very same data (React Query keeps the same object then).
  const moments = useMemo(() => bookingMoments(query.data ?? [], policy), [query.data, policy]);
  const now = useClockAt(moments);

  // In start order, nearest first (the screens and `booking` rely on it).
  const upcomingBookings = useMemo(
    () => sortBookingsByStart(getUpcomingBookings(query.data ?? [], policy.timeZone, now), policy.timeZone),
    [query.data, policy.timeZone, now],
  );
  const cancelState = useCallback((booking: Booking) => cancelStateOf(booking, policy, now), [policy, now]);

  return {
    bookings: upcomingBookings,
    booking: upcomingBookings[0] ?? null,
    /** open: cancel in the app; call: too late, call the shop; none: under way, nothing to offer. */
    cancelState,
    isLoading: query.isLoading,
    /** The first load failed: "no bookings" would be a guess, so screens offer a retry. */
    isLoadingError: query.isLoadingError,
    refetch: query.refetch,
    /** For StaleNotice: the bookings on screen are from an earlier load that a refresh failed to renew. */
    query,
  };
};
