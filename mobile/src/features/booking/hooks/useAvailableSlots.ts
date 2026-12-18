import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import { scheduleApi } from "../../../api";
import { useRefetchOnRefocus } from "../../../hooks";
import { bookingQueryKeys } from "../constants/queryKeys";

interface UseAvailableSlotsProps {
  date: string | null;
  durationMinutes: number | null;
}

export const useAvailableSlots = ({
  date,
  durationMinutes,
}: UseAvailableSlotsProps) => {
  // Tabs stay mounted: only the screen in view polls, and it refetches the
  // moment it comes back into view.
  const isFocused = useIsFocused();
  const enabled = !!date && !!durationMinutes;
  const query = useQuery({
    queryKey: bookingQueryKeys.slots(date ?? "", durationMinutes ?? 0),
    queryFn: () => scheduleApi.getSlots(date!, durationMinutes!),
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: true,
    refetchInterval: enabled && isFocused ? 15 * 1000 : false,
  });
  useRefetchOnRefocus(query.refetch, enabled);
  return query;
};
