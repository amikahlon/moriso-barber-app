/**
 * The admin's React Query keys. Prefixes are what mutations invalidate:
 * anything that changes a day invalidates `calendar`, anything that changes
 * a booking invalidates `bookings` (and `calendar`, for the counts).
 */
export const adminKeys = {
  calendar: ["admin-calendar"] as const,
  calendarRange: (from: string, to: string) => ["admin-calendar", from, to] as const,
  bookings: ["admin-bookings"] as const,
  bookingsRange: (from: string, to: string) => ["admin-bookings", "range", from, to] as const,
  users: ["admin-users"] as const,
  defaultHours: ["admin-default-hours"] as const,
  alerts: ["admin-alerts"] as const,
  services: ["admin-services"] as const,
  punchCard: (userId: string) => ["admin-punch-card", userId] as const,
  slots: (date: string | null, length: number) => ["admin-slots", date, length] as const,
};
