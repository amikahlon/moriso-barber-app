import { useMutation, useQueryClient } from "@tanstack/react-query";

import { bookingsApi } from "../../../api";
import type { AdminCreateBookingDto } from "../../../types";
import { adminKeys } from "../constants/queryKeys";

/** The admin books for a customer or a guest; the day's agenda and counts refresh. */
export function useAdminCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: AdminCreateBookingDto) => bookingsApi.createByAdmin(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.bookings });
      void queryClient.invalidateQueries({ queryKey: adminKeys.calendar });
    },
  });
}
