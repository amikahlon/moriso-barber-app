import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { alertsApi } from "../../../api/alerts.api";
import { homeQueryKeys } from "../../home/constants/queryKeys";
import { adminKeys } from "../constants/queryKeys";

const QUERY_KEY = adminKeys.alerts;

export const useAlertsManager = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    // The customers' home shows the active messages.
    void queryClient.invalidateQueries({ queryKey: homeQueryKeys.alerts });
  };

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: alertsApi.getAll,
    staleTime: 2 * 60 * 1000,
  });

  const createAlert = useMutation({
    mutationFn: (dto: Parameters<typeof alertsApi.create>[0]) =>
      alertsApi.create(dto),
    onSuccess: invalidate,
  });

  const updateAlert = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: Parameters<typeof alertsApi.update>[1];
    }) => alertsApi.update(id, dto),
    onSuccess: invalidate,
  });

  const deleteAlert = useMutation({
    mutationFn: (id: string) => alertsApi.delete(id),
    onSuccess: invalidate,
  });

  return {
    alerts: query.data ?? [],
    isLoading: query.isLoading,
    /** The first load failed: nothing to show, so the screen offers a retry instead of an empty list. */
    isLoadingError: query.isLoadingError,
    refetch: query.refetch,
    /** For StaleNotice. */
    query,
    createAlert,
    updateAlert,
    deleteAlert,
  };
};
