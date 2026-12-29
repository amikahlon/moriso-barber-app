import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { servicesApi } from "../../../api/services.api";
import { bookingQueryKeys } from "../../booking/constants/queryKeys";
import { adminKeys } from "../constants/queryKeys";

const QUERY_KEY = adminKeys.services;

export const useServicesManager = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    // What customers can book (home and the booking screen).
    void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.services });
  };

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => servicesApi.getAll(false),
    staleTime: 2 * 60 * 1000,
  });

  const createService = useMutation({
    mutationFn: (dto: Parameters<typeof servicesApi.create>[0]) =>
      servicesApi.create(dto),
    onSuccess: invalidate,
  });

  const updateService = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: Parameters<typeof servicesApi.update>[1];
    }) => servicesApi.update(id, dto),
    onSuccess: invalidate,
  });

  const deleteService = useMutation({
    mutationFn: (id: string) => servicesApi.delete(id),
    onSuccess: invalidate,
  });

  return {
    services: query.data ?? [],
    isLoading: query.isLoading,
    /** The first load failed: nothing to show, so the screen offers a retry instead of an empty list. */
    isLoadingError: query.isLoadingError,
    refetch: query.refetch,
    /** For StaleNotice. */
    query,
    createService,
    updateService,
    deleteService,
  };
};
