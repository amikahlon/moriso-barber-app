import { useState } from "react";
import { Alert } from "react-native";

import { haptics } from "../../../theme";
import type { Booking } from "../../../types";
import { formatBookingDate } from "../../home/utils/bookings";
import { useCancelBooking } from "./useCancelBooking";

/**
 * Cancelling a customer's booking: the system's destructive confirmation (the
 * one place an Alert belongs), then the request, with haptics for the outcome.
 * `failedId` lets the screen show an inline error under that booking.
 */
export function useConfirmCancelBooking() {
  const cancelBooking = useCancelBooking();
  const [failedId, setFailedId] = useState<string | null>(null);

  const confirmCancel = (booking: Booking) => {
    Alert.alert("לבטל את התור?", `${formatBookingDate(booking.bookingDate)} בשעה ${booking.startTime.slice(0, 5)}`, [
      { text: "השאר את התור", style: "cancel" },
      {
        text: "ביטול התור",
        style: "destructive",
        onPress: () => {
          setFailedId(null);
          cancelBooking.mutate(booking.id, {
            onSuccess: () => haptics.success(),
            onError: () => {
              haptics.error();
              setFailedId(booking.id);
            },
          });
        },
      },
    ]);
  };

  return {
    confirmCancel,
    /** The booking being cancelled right now, if any. */
    cancellingId: cancelBooking.isPending ? (cancelBooking.variables ?? null) : null,
    failedId,
  };
}
