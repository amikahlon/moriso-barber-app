import { useState } from "react";
import { Alert } from "react-native";

import { haptics } from "../../../theme";
import type { Booking } from "../../../types";
import { customerName, isGuest } from "../model";
import { useAdminCancelMutation } from "./useAdminCancelMutation";

/**
 * The admin's cancel: a destructive confirmation naming the customer and time,
 * then the cancel with success/error haptics. `onCancelled` runs once it went
 * through; the failed booking id lets the caller show an inline error.
 */
export function useAdminCancelBooking() {
  const cancelBooking = useAdminCancelMutation();
  const [failedId, setFailedId] = useState<string | null>(null);

  const confirmCancel = (booking: Booking, onCancelled?: () => void) => {
    const name = customerName(booking);
    const note = isGuest(booking) ? "לקוח מזדמן לא מקבל התראה, כדאי להודיע לו." : "הלקוח יקבל התראה על הביטול.";
    Alert.alert(`לבטל את התור של ${name}?`, `בשעה ${booking.startTime.slice(0, 5)}. ${note}`, [
      { text: "השאר", style: "cancel" },
      {
        text: "ביטול התור",
        style: "destructive",
        onPress: () => {
          setFailedId(null);
          cancelBooking.mutate(booking.id, {
            onSuccess: () => {
              haptics.success();
              onCancelled?.();
            },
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
    cancellingId: cancelBooking.isPending ? (cancelBooking.variables ?? null) : null,
    failedId,
  };
}
