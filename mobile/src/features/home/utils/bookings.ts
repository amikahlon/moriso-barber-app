import type { Booking } from "../../../types";
import { formatDate, parseDateKey } from "../../../utils/calendar";
import { zonedTimeToInstant } from "../../../utils/timezone";

const ACTIVE_STATUS: Booking["status"] = "active";
const UNAVAILABLE_DATE_LABEL =
  "\u05ea\u05d0\u05e8\u05d9\u05da \u05dc\u05d0 \u05d6\u05de\u05d9\u05df";

// Hoisted: building an Intl formatter is costly on Hermes, and this runs per booking row.
const bookingDateFormat = new Intl.DateTimeFormat("he-IL", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "יום שני, 28 בדצמבר": the booking's calendar day (a date, so no time zone is involved). */
export const formatBookingDate = (bookingDate: string | null | undefined) =>
  bookingDate ? formatDate(bookingDateFormat, parseDateKey(bookingDate), UNAVAILABLE_DATE_LABEL) : UNAVAILABLE_DATE_LABEL;

/**
 * The real instant of a booking's wall-clock time (its date and "HH:mm",
 * seconds ignored like the server) in the shop's time zone. Null when the
 * date or time cannot be read.
 */
export const bookingInstant = (bookingDate: string | null | undefined, time: string | null | undefined, timeZone: string) => {
  const [datePart = ""] = (bookingDate ?? "").split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hours, minutes] = (time ?? "").slice(0, 5).split(":").map(Number);
  if (!year || !month || !day || !Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  const instant = zonedTimeToInstant(year, month, day, hours * 60 + minutes, timeZone);
  return Number.isFinite(instant) ? instant : null;
};

/**
 * Still ahead or under way: active, and its end has not come (the server's
 * `upcomingActiveBookings`: end_time > now, in the shop's time zone). With no
 * end time, its start stands in.
 */
export const isUpcomingBooking = (booking: Booking, timeZone: string, now = Date.now()) => {
  if (booking.status !== ACTIVE_STATUS) return false;
  const endsAt = bookingInstant(booking.bookingDate, booking.endTime || booking.startTime, timeZone);
  return endsAt !== null && endsAt > now;
};

export const getUpcomingBookings = (bookings: Booking[], timeZone: string, now = Date.now()) =>
  bookings.filter((booking) => isUpcomingBooking(booking, timeZone, now));

/** What the customer may do about cancelling a booking in the app. */
export type CancelState =
  /** Cancel in the app. */
  | "open"
  /** The shop's minimum notice has begun: the server refuses, so call the shop. */
  | "call"
  /** Under way (or over): nothing to cancel, no call to suggest. */
  | "none";

export interface CancelPolicy {
  timeZone: string;
  /** From the business settings; undefined until they load. */
  minNoticeMinutes: number | undefined;
}

const knownNotice = (minutes: number | undefined): minutes is number =>
  typeof minutes === "number" && Number.isFinite(minutes);

/**
 * The server's rule (bookings.service cancelByCustomer): refused when
 * (start - now) in minutes < min_cancel_notice_minutes, in the shop's time
 * zone. Unknown notice never locks a booking ahead: the server still decides.
 */
export const cancelStateOf = (booking: Booking, policy: CancelPolicy, now = Date.now()): CancelState => {
  const startsAt = bookingInstant(booking.bookingDate, booking.startTime, policy.timeZone);
  if (startsAt === null) return "open";
  if (startsAt <= now) return "none";
  if (knownNotice(policy.minNoticeMinutes) && (startsAt - now) / 60_000 < policy.minNoticeMinutes) return "call";
  return "open";
};

/**
 * Every future instant at which one of these bookings changes how it shows:
 * cancelling closes (start minus the notice), it begins, it ends. A clock
 * waits for the nearest one instead of ticking every minute.
 */
export const bookingMoments = (bookings: Booking[], policy: CancelPolicy): number[] => {
  const moments: number[] = [];
  for (const booking of bookings) {
    if (booking.status !== ACTIVE_STATUS) continue;
    const startsAt = bookingInstant(booking.bookingDate, booking.startTime, policy.timeZone);
    const endsAt = bookingInstant(booking.bookingDate, booking.endTime || booking.startTime, policy.timeZone);
    if (startsAt !== null) {
      moments.push(startsAt);
      if (knownNotice(policy.minNoticeMinutes)) moments.push(startsAt - policy.minNoticeMinutes * 60_000);
    }
    if (endsAt !== null) moments.push(endsAt);
  }
  return moments;
};

/** In order of their start, in the shop's time zone; unreadable ones last. */
export const sortBookingsByStart = (bookings: Booking[], timeZone: string) =>
  bookings
    .map((booking) => ({ booking, startsAt: bookingInstant(booking.bookingDate, booking.startTime, timeZone) }))
    .sort((a, b) => (a.startsAt ?? Number.MAX_SAFE_INTEGER) - (b.startsAt ?? Number.MAX_SAFE_INTEGER))
    .map(({ booking }) => booking);
