import { router } from "expo-router";

import { newBookingParams } from "./entry";

/** Opens the booking tab on a new form (see entry.ts), with this service picked when given. */
export function openNewBooking(serviceId?: string) {
  router.navigate({ pathname: "/(app)/booking", params: { ...newBookingParams(serviceId) } });
}
