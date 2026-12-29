import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { scheduleApi } from "../../../api/schedule.api";
import { adminKeys } from "../constants/queryKeys";

const QUERY_KEY = adminKeys.defaultHours;

export const useDefaultHours = () => {
  const queryClient = useQueryClient();

  // The weekly hours are every default day's working hours, so the calendar changes too.
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: adminKeys.calendar });
  };

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: scheduleApi.getDefaultHours,
    staleTime: 5 * 60 * 1000,
  });

  const addHour = useMutation({
    mutationFn: (dto: {
      dayOfWeek: number;
      startTime: string;
      endTime: string;
    }) => scheduleApi.createDefaultHour(dto),
    onSuccess: invalidate,
  });

  const removeHour = useMutation({
    mutationFn: (id: string) => scheduleApi.deleteDefaultHour(id),
    onSuccess: invalidate,
  });

  return {
    defaultHours: query.data ?? [],
    isLoading: query.isLoading,
    /** The first load failed: nothing to show, so the screen offers a retry instead of an empty list. */
    isLoadingError: query.isLoadingError,
    refetch: query.refetch,
    /** For StaleNotice. */
    query,
    addHour,
    removeHour,
  };
};
