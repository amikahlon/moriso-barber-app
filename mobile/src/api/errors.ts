import type { ConflictingBooking } from "./schedule.api";

/**
 * The bookings a schedule change would leave outside working hours, from a
 * 409 that asks the admin to confirm (`message.conflictingBookings`), or
 * undefined when the error is anything else.
 */
export function conflictingBookingsOf(error: unknown): ConflictingBooking[] | undefined {
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } }).response;
  if (response?.status !== 409) return undefined;
  const body = response.data?.message;
  const list = body && typeof body === "object" ? (body as { conflictingBookings?: unknown }).conflictingBookings : undefined;
  return Array.isArray(list) ? (list as ConflictingBooking[]) : undefined;
}

/**
 * The server's own message for a failed request, else the fallback.
 * The server nests it: `{ statusCode, path, message: { message, error } }`;
 * validation errors carry a list. Older shapes (a plain string) still work.
 */
export function serverErrorMessage(error: unknown, fallback: string): string {
  const body = (error as { response?: { data?: { message?: unknown } } }).response?.data?.message;
  const message = body && typeof body === "object" && !Array.isArray(body) ? (body as { message?: unknown }).message : body;

  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message)) {
    const lines = message.filter((line): line is string => typeof line === "string" && line.trim() !== "");
    if (lines.length > 0) return lines.join("\n");
  }
  return fallback;
}
