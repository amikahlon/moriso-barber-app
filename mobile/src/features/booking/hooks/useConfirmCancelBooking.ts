import { useState } from "react";
import { Alert } from "react-native";

import { isNetworkError, serverErrorMessage } from "../../../api";
import { haptics } from "../../../theme";
import type { Booking } from "../../../types";
import { formatBookingDate } from "../../home/utils/bookings";
import { useCancelBooking } from "./useCancelBooking";

const NO_ANSWER_MESSAGE = "לא קיבלנו אישור על הביטול. בדוק את החיבור לאינטרנט ונסה שוב.";
const FALLBACK_MESSAGE = "משהו השתבש. נסה שוב, או התקשר למספרה.";

/** Why a cancel failed, in the customer's words: the server's reason when it gave one. */
const cancelErrorMessage = (error: unknown) =>
  isNetworkError(error) ? NO_ANSWER_MESSAGE : serverErrorMessage(error, FALLBACK_MESSAGE);

export interface CancelFailure {
  id: string;
  message: string;
}

/**
 * Cancelling a customer's booking: the system's destructive confirmation (the
 * one place an Alert belongs), then the request, with haptics for the outcome.
 * `failure` lets the screen show the reason inline under that booking (for
 * example the server's "too late to cancel").
 */
export function useConfirmCancelBooking() {
  const cancelBooking = useCancelBooking();
  const [failure, setFailure] = useState<CancelFailure | null>(null);

  const confirmCancel = (booking: Booking) => {
    Alert.alert("לבטל את התור?", `${formatBookingDate(booking.bookingDate)} בשעה ${booking.startTime.slice(0, 5)}`, [
      { text: "השאר את התור", style: "cancel" },
      {
        text: "ביטול התור",
        style: "destructive",
        onPress: () => {
          setFailure(null);
          cancelBooking.mutate(booking.id, {
            onSuccess: () => haptics.success(),
            onError: (error) => {
              haptics.error();
              setFailure({ id: booking.id, message: cancelErrorMessage(error) });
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
    failure,
  };
}
