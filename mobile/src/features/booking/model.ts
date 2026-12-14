import type { TimeSlot } from "../../types";
import { normalizeDateKey, parseDateKey } from "../../utils/calendar";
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
    month: shortMonth.format(parsed),
  };
}

/** "יום שלישי, 15 בדצמבר" */
export function fullDateLabel(date: string) {
  return fullDate.format(parseDateKey(date));
}

/** The free start times of a day, in order, with past ones dropped. */
export function freeTimes(date: string, slots: TimeSlot[], now = new Date()): string[] {
  return slots
    .filter((slot) => slot.isAvailable)
    .map((slot) => slot.startTime.slice(0, 5))
    .filter((time) => !isPastTime(date, time, now));
}
