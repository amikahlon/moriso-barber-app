import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import { bookingsApi } from "../../../api";
import { useAuth } from "../../../hooks";
import { homeQueryKeys } from "../constants/queryKeys";
import { getUpcomingBookings } from "../utils/bookings";

export const useMyBooking = () => {
  const { isAuthenticated } = useAuth();
  // Tabs stay mounted: only the screen in view keeps polling.
  const isFocused = useIsFocused();
  const query = useQuery({
    queryKey: homeQueryKeys.myBooking,
    queryFn: () => bookingsApi.getMyBooking(),
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated ? 60 * 1000 : false,
    subscribed: isFocused,
  });

  const upcomingBookings = useMemo(() => getUpcomingBookings(query.data ?? []), [query.data]);

  return {
    bookings: upcomingBookings,
    booking: upcomingBookings[0] ?? null,
    isLoading: query.isLoading,
    /** The first load failed: "no bookings" would be a guess, so screens offer a retry. */
    isLoadingError: query.isLoadingError,
    refetch: query.refetch,
  };
};
