import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";

import { alertsApi } from "../../../api";
import { homeQueryKeys } from "../constants/queryKeys";

/** The barber can post a message any time: home checks quietly while it is on screen. */
const ALERTS_POLL_MS = 3 * 60 * 1000;

export const useHome = () => {
  // Tabs stay mounted: only polls while home is the screen in view. React Query
  // also pauses the interval while the app is in the background
  // (refetchIntervalInBackground is off by default, and focusManager follows AppState).
  const isFocused = useIsFocused();
  const alertsQuery = useQuery({
    queryKey: homeQueryKeys.alerts,
    queryFn: alertsApi.getActive,
    placeholderData: [],
    retry: 1,
    staleTime: 60 * 1000,
    refetchInterval: isFocused ? ALERTS_POLL_MS : false,
  });

  return { alerts: alertsQuery.data ?? [] };
};
