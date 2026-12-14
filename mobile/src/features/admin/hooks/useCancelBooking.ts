import { useMutation, useQueryClient } from "@tanstack/react-query";

import { bookingsApi } from "../../../api";
import { adminKeys } from "../constants/queryKeys";

export const useCancelBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => bookingsApi.cancelByAdmin(bookingId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.bookings });
      void queryClient.invalidateQueries({ queryKey: adminKeys.calendar });
    },
  });
};
