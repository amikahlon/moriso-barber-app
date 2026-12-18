import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { bookingsApi } from "../../../api";
import { homeQueryKeys } from "../../home/constants/queryKeys";
import { isSameBooking, type WantedBooking } from "../model";

const RETRY_DELAY_MS = 1000;
/** The customer is already waiting on "שולח…"; the check is a light request, so it gets less time. */
const CHECK_TIMEOUT_MS = 6000;

/** found: the customer already holds this booking. unknown: we could not ask. */
export type OwnBookingCheck = "found" | "missing" | "unknown";

/**
 * After a booking request that may have reached the server without its answer
 * reaching us (a timeout, a dropped line, an unreadable reply), or a 409 that
 * may be our own earlier attempt: asks the server for the customer's bookings
 * (refreshing "התורים שלי" on the way) and says whether this one is among them.
 */
export function useOwnBookingCheck() {
  const queryClient = useQueryClient();

  return useCallback(
    async (wanted: WantedBooking): Promise<OwnBookingCheck> => {
      // A request of its own, started now: React Query would hand back one
      // already under way, which may predate the booking. The answer then
      // refreshes "התורים שלי" too.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          void queryClient.cancelQueries({ queryKey: homeQueryKeys.myBooking });
          const mine = await bookingsApi.getMyBooking({ timeout: CHECK_TIMEOUT_MS });
          queryClient.setQueryData(homeQueryKeys.myBooking, mine);
          return mine.some((booking) => isSameBooking(booking, wanted)) ? "found" : "missing";
        } catch {
          // One more try, a moment later: the line has just dropped once.
          if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        }
      }
      return "unknown";
    },
    [queryClient],
  );
}
