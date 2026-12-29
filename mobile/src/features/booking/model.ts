import type { Booking, TimeSlot } from "../../types";
import { formatDate, normalizeDateKey, parseDateKey } from "../../utils/calendar";
import { dayLabel, isPastTime } from "../home/model";

/** An open day as a tile in the day strip. */
export interface DayOption {
  /** YYYY-MM-DD */
  date: string;
  /** "היום", "מחר", "שלישי" */
  weekday: string;
  /** "15" */
  dayNumber: string;
  /** "דצמ׳" */
  month: string;
}

// Hoisted: building an Intl formatter is costly on Hermes, and these run per day in lists.
const shortMonth = new Intl.DateTimeFormat("he-IL", { month: "short" });
const fullDate = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long" });

export function toDayOption(rawDate: string, now = new Date()): DayOption {
  const date = normalizeDateKey(parseDateKey(rawDate));
  const parsed = parseDateKey(date);
  return {
    date,
    weekday: dayLabel(date, now),
    dayNumber: String(parsed.getDate()),
    month: formatDate(shortMonth, parsed),
  };
}

/** "יום שלישי, 15 בדצמבר" */
export function fullDateLabel(date: string) {
  return formatDate(fullDate, parseDateKey(date));
}

/** The free start times of a day, in order, with past ones dropped. */
export function freeTimes(date: string, slots: TimeSlot[], now = new Date(), timeZone?: string): string[] {
  return slots
    .filter((slot) => slot.isAvailable)
    .map((slot) => slot.startTime.slice(0, 5))
    .filter((time) => !isPastTime(date, time, now, timeZone));
}

/** The booking a customer asked for: which service, which day, which time. */
export interface WantedBooking {
  serviceId: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  time: string;
}

/** Whether `booking` is the customer's active booking for exactly `wanted`. */
export const isSameBooking = (booking: Booking, wanted: WantedBooking) =>
  booking.status === "active" &&
  booking.serviceId === wanted.serviceId &&
  normalizeDateKey(parseDateKey(booking.bookingDate)) === wanted.date &&
  booking.startTime.slice(0, 5) === wanted.time;
