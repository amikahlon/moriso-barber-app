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
      void queryClient.invalidateQueries({
        queryKey: homeQueryKeys.myBooking,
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
