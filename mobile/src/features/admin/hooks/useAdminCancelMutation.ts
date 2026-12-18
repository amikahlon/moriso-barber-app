import { useMutation, useQueryClient } from "@tanstack/react-query";

import { bookingsApi, cancelOnce } from "../../../api";
import { adminKeys } from "../constants/queryKeys";

/** The admin's cancel request; the confirmation around it is `useAdminCancelBooking`. */
export const useAdminCancelMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => cancelOnce(() => bookingsApi.cancelByAdmin(bookingId)),
    // Also after a failure: on a weak line the cancel may have gone through
    // without its answer, and the calendar should show what really happened.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.bookings });
      void queryClient.invalidateQueries({ queryKey: adminKeys.calendar });
    },
  });
};
