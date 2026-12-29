import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingsApi } from "../../../api";
import { homeQueryKeys } from "../../home/constants/queryKeys";
import type { CreateBookingDto } from "../../../types";
import { bookingQueryKeys } from "../constants/queryKeys";

export const useCreateBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateBookingDto) => bookingsApi.create(dto),
    onSuccess: () => {
      // "all": also while home and my bookings are out of view (their queries
      // are unsubscribed then), so the new booking is already there when the
      // customer goes back, instead of the old card swapping in front of them.
      void queryClient.invalidateQueries({
        queryKey: homeQueryKeys.myBooking,
        refetchType: "all",
      });
      void queryClient.invalidateQueries({
        queryKey: bookingQueryKeys.openDays,
      });
      void queryClient.invalidateQueries({
        queryKey: bookingQueryKeys.allSlots,
      });
    },
  });
};
