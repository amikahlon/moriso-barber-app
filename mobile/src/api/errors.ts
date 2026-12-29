import { isAxiosError } from "axios";

import type { ConflictingBooking } from "./schedule.api";

/**
 * The request never got an answer: no connection, a timeout, or the line
 * dropped mid-way. The server may still have acted on it.
 */
export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

/** The HTTP status the server answered with; undefined when no answer came. */
export function httpStatusOf(error: unknown): number | undefined {
  const status = (error as { response?: { status?: unknown } } | null)?.response?.status;
  return typeof status === "number" ? status : undefined;
}

/** The server took longer than the request's time limit (it may still be working on it). */
export function isTimeoutError(error: unknown): boolean {
  return isAxiosError(error) && (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT");
}

/**
 * The bookings a schedule change would leave outside working hours, from a
 * 409 that asks the admin to confirm (`message.conflictingBookings`), or
 * undefined when the error is anything else.
 */
export function conflictingBookingsOf(error: unknown): ConflictingBooking[] | undefined {
  // `| null` and `?.`: a caught value can be anything, null and undefined included.
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } } | null)?.response;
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
  // `| null` and `?.`: a caught value can be anything, null and undefined included.
  const body = (error as { response?: { data?: { message?: unknown } } } | null)?.response?.data?.message;
  const message = body && typeof body === "object" && !Array.isArray(body) ? (body as { message?: unknown }).message : body;

  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message)) {
    const lines = message.filter((line): line is string => typeof line === "string" && line.trim() !== "");
    if (lines.length > 0) return lines.join("\n");
  }
  return fallback;
}

/** The server's words when a booking is no longer active (bookings.service). */
const ALREADY_CANCELLED_MESSAGE = "התור כבר בוטל";

/**
 * The booking was already cancelled: usually our own earlier attempt, whose
 * answer was lost on a weak line. The wanted outcome, so not an error.
 */
export function isAlreadyCancelledError(error: unknown): boolean {
  return httpStatusOf(error) === 400 && serverErrorMessage(error, "") === ALREADY_CANCELLED_MESSAGE;
}

/**
 * The start of the server's message when a customer already holds the most
 * active bookings allowed (bookings.service assertCustomerCanBook:
 * "ניתן לקבוע עד 5 תורים פעילים בלבד"). Sent as a 409, like a taken time.
 */
const BOOKING_LIMIT_MESSAGE_START = "ניתן לקבוע עד";

/**
 * A 409 that is the customer's booking limit, not a taken time: choosing
 * another time would fail the same way, so the screen shows the server's words.
 */
export function isBookingLimitError(error: unknown): boolean {
  return httpStatusOf(error) === 409 && serverErrorMessage(error, "").startsWith(BOOKING_LIMIT_MESSAGE_START);
}

/** Runs a cancel request, counting "already cancelled" as done. */
export async function cancelOnce(cancel: () => Promise<unknown>): Promise<void> {
  try {
    await cancel();
  } catch (error) {
    if (!isAlreadyCancelledError(error)) throw error;
  }
}
