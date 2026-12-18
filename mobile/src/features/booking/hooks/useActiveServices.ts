import { useMemo } from "react";

import { toHomeService, type HomeService } from "../../home/model";
import { useBookingServices } from "./useBookingServices";

/**
 * The bookable services, in the shop's order, formatted for display. Shared by
 * home (quick booking, price list) and the booking screen.
 */
export function useActiveServices() {
  const query = useBookingServices();
  const services = useMemo<HomeService[]>(
    () =>
      (query.data ?? [])
        .filter((service) => service.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(toHomeService),
    [query.data],
  );

  return {
    services,
    isLoading: query.isLoading,
    // A failed refresh keeps the services already shown; only a failed first load is an error.
    isError: query.isLoadingError,
    refetch: query.refetch,
  };
}
