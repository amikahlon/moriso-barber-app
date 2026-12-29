/**
 * Plain helpers for the admin screens: who a booking is for, clock math in
 * minutes, and the date ranges the calendar and bookings queries ask for.
 * No React here, so every screen and hook reads the same rules.
 */
import type { Booking } from "../../types";
import { formatDate, normalizeDateKey, parseDateKey } from "../../utils/calendar";

// ─── Who a booking is for ───────────────────────────────────

/** A walk-in or phone customer the admin booked without an account. */
export const isGuest = (booking: Booking) => !booking.customerId;

export const customerName = (booking: Booking) => booking.user?.fullName || booking.guestName || "לקוח";

export const customerPhone = (booking: Booking) => booking.user?.phone || booking.guestPhone || undefined;

export const isActive = (booking: Booking) => booking.status === "active";

export const isCancelled = (booking: Booking) => booking.status.startsWith("cancelled");

// ─── Clock math ─────────────────────────────────────────────

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isTime = (value: string) => TIME.test(value);

/** "09:30" -> 570 */
export const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
};

/** 570 -> "09:30" */
export const fromMinutes = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

/** "09:00-14:00", in LTR isolates so it reads right inside Hebrew. */
export const rangeText = (range: { startTime: string; endTime: string }) =>
  `⁦${range.startTime.slice(0, 5)}-${range.endTime.slice(0, 5)}⁩`;

/** "09:00-13:00 · 16:00-20:00" (a dot, not a comma: a comma lands oddly between LTR times in Hebrew). */
export const rangesText = (ranges: { startTime: string; endTime: string }[]) => ranges.map(rangeText).join(" · ");

/** Whether two ranges share any minute (touching ends do not). */
export const overlaps = (a: { startTime: string; endTime: string }, b: { startTime: string; endTime: string }) =>
  toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);

/** "30 דק׳", "שעה", "שעה ו-15 דק׳" */
export function durationLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} דק׳`;
  const hoursPart = hours === 1 ? "שעה" : hours === 2 ? "שעתיים" : `${hours} שעות`;
  return rest === 0 ? hoursPart : `${hoursPart} ו-${rest} דק׳`;
}

// ─── Dates ──────────────────────────────────────────────────

export const todayKey = () => normalizeDateKey(new Date());

/** The key `days` after `key` (negative goes back). */
export function addDays(key: string, days: number) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return normalizeDateKey(date);
}

/** The Sunday that starts `key`'s week. */
export function weekStart(key: string) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() - date.getDay());
  return normalizeDateKey(date);
}

/** The first and last day of `month`'s month, as keys. */
export function monthRange(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12);
  return { from: normalizeDateKey(first), to: normalizeDateKey(last) };
}

const longDate = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long" });

/** "יום שלישי, 15 בדצמבר" */
export const dayTitle = (key: string) => formatDate(longDate, parseDateKey(key));

/** "היום", "מחר", or the long date. */
export function relativeDayTitle(key: string) {
  const today = todayKey();
  if (key === today) return "היום";
  if (key === addDays(today, 1)) return "מחר";
  return dayTitle(key);
}

/** "תור אחד", "3 תורים" */
export const bookingsCount = (count: number) => (count === 1 ? "תור אחד" : `${count} תורים`);

/** Minutes since midnight now, rounded up to the next 5: where "from now on" starts today. */
export const nowMinutes = (now = new Date()) => Math.ceil((now.getHours() * 60 + now.getMinutes()) / 5) * 5;

/**
 * The instants at which `nowMinutes` moves on during `date`, if it is today:
 * one minute past each five (10:00 reads 600 until 10:01, then 605), and the
 * midnight that ends the day. None for any other day, so its view never ticks.
 * For `useClockAt`: today's "עכשיו" mark, free gaps and done bookings follow
 * the clock even when no data changes.
 */
export function agendaClockMoments(date: string, now = new Date()): number[] {
  if (date !== normalizeDateKey(now)) return [];
  const day = parseDateKey(date);
  const [year, month, dayOfMonth] = [day.getFullYear(), day.getMonth(), day.getDate()];
  const moments: number[] = [];
  for (let minute = 1; minute < 24 * 60; minute += 5) moments.push(new Date(year, month, dayOfMonth, 0, minute).getTime());
  moments.push(new Date(year, month, dayOfMonth + 1).getTime());
  return moments;
}

/**
 * The free parts of a day's working hours once bookings and blocks are taken
 * out, from `fromMinute` on (now, for today). Gaps shorter than `minLength`
 * minutes are too short to book and are left out.
 */
export function freeWindows(
  hours: { startTime: string; endTime: string }[],
  taken: { startTime: string; endTime: string }[],
  fromMinute = 0,
  minLength = 10,
) {
  const busy = taken.map((range) => [toMinutes(range.startTime), toMinutes(range.endTime)] as const).sort((a, b) => a[0] - b[0]);
  const windows: { startTime: string; endTime: string }[] = [];
  for (const range of hours) {
    const end = toMinutes(range.endTime);
    let cursor = Math.max(toMinutes(range.startTime), fromMinute);
    for (const [busyStart, busyEnd] of busy) {
      if (busyEnd <= cursor || busyStart >= end) continue;
      if (busyStart - cursor >= minLength) windows.push({ startTime: fromMinutes(cursor), endTime: fromMinutes(busyStart) });
      cursor = Math.max(cursor, busyEnd);
    }
    if (end - cursor >= minLength) windows.push({ startTime: fromMinutes(cursor), endTime: fromMinutes(end) });
  }
  return windows;
}

/** Bookings of one day, earliest first. */
export const byStartTime = (a: Booking, b: Booking) => a.startTime.localeCompare(b.startTime);

/** Groups bookings by their YYYY-MM-DD date. */
export function groupByDate(bookings: Booking[]) {
  const groups = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const key = booking.bookingDate.split("T")[0];
    const list = groups.get(key);
    if (list) list.push(booking);
    else groups.set(key, [booking]);
  }
  for (const list of groups.values()) list.sort(byStartTime);
  return groups;
}
