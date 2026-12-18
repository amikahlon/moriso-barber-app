export const bookingQueryKeys = {
  services: ["booking-services"] as const,
  openDays: ["open-days"] as const,
  /** Every day's slots: what a booking or a cancellation changes. */
  allSlots: ["slots"] as const,
  slots: (date: string, duration: number) => ["slots", date, duration] as const,
};
