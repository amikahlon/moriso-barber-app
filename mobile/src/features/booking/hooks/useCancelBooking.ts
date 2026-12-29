import { useMutation, useQueryClient } from "@tanstack/react-query";

import { bookingsApi, cancelOnce } from "../../../api";
import { homeQueryKeys } from "../../home/constants/queryKeys";
import { bookingQueryKeys } from "../constants/queryKeys";

export const useCancelBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => cancelOnce(() => bookingsApi.cancel(bookingId)),
    // Also after a failure: on a weak line the cancel may have gone through
    // without its answer, and the list should show what really happened.
    onSettled: () => {
      // "all": the other tab showing bookings (home or my bookings) is out of
      // view and unsubscribed; it refetches too, so it is current on return.
      void queryClient.invalidateQueries({
        queryKey: homeQueryKeys.myBooking,
        refetchType: "all",
      });
      // The freed time is bookable again.
      void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.allSlots });
      void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.openDays });
    },
  });
};
