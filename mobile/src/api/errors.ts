import { isAxiosError } from "axios";

import type { ConflictingBooking } from "./schedule.api";

/**
 * The request never got an answer: no connection, a timeout, or the line
 * dropped mid-way. The server may still have acted on it.
 */
export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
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

/** The server's words when a booking is no longer active (bookings.service). */
const ALREADY_CANCELLED_MESSAGE = "התור כבר בוטל";

/**
 * The booking was already cancelled: usually our own earlier attempt, whose
 * answer was lost on a weak line. The wanted outcome, so not an error.
 */
export function isAlreadyCancelledError(error: unknown): boolean {
  const status = (error as { response?: { status?: number } }).response?.status;
  return status === 400 && serverErrorMessage(error, "") === ALREADY_CANCELLED_MESSAGE;
}

/** Runs a cancel request, counting "already cancelled" as done. */
export async function cancelOnce(cancel: () => Promise<unknown>): Promise<void> {
  try {
    await cancel();
  } catch (error) {
    if (!isAlreadyCancelledError(error)) throw error;
  }
}
