/**
 * How the app starts a booking. Every "קביעת תור" button (home, a service on
 * home, my bookings, the punch card) opens the booking tab on a new, empty
 * form, with the service already picked when one was tapped. The tab stays
 * mounted, so the request travels as route params with a one-off `start`
 * token: tapping the same button twice is still two requests. Opening the tab
 * from the tab bar sends no params, and the form stays as the customer left it.
 */
export type BookingEntryParams = {
  start?: string;
  serviceId?: string;
};

/** The params for a new booking; `now` makes each request unique. */
export function newBookingParams(serviceId?: string, now = Date.now()): BookingEntryParams {
  return serviceId ? { start: String(now), serviceId } : { start: String(now) };
}

/**
 * What the booking screen should do with its params: null when there is no
 * request (the tab bar, or a request already handled and cleared); otherwise
 * start over, with this service when one came along. A bare `serviceId` (an
 * older link without `start`) counts as a request too.
 */
export function readBookingEntry(params: BookingEntryParams): { serviceId: string | undefined } | null {
  const start = params.start?.trim() || undefined;
  const serviceId = params.serviceId?.trim() || undefined;
  if (!start && !serviceId) return null;
  return { serviceId };
}
