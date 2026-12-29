import type { SFSymbol } from "expo-symbols";
import type { Alert, Service } from "../../types";
import { formatDate, parseDateKey } from "../../utils/calendar";
import { httpStatusOf, isBookingLimitError, isNetworkError, serverErrorMessage } from "../../api/errors";
import { DEFAULT_TIME_ZONE } from "../../utils/timezone";
import { bookingInstant } from "./utils/bookings";

/**
 * The home screen's view models: server data already formatted for display,
 * so the components only lay things out.
 */

export interface HomeService {
  id: string;
  name: string;
  note?: string;
  /** For the free-times lookup only; the length is not shown to customers. */
  durationMinutes: number;
  /** "₪50" */
  price: string;
  symbol: SFSymbol;
}

export interface HomeMessage {
  id: string;
  title: string;
  body: string;
  /** "לפני שעתיים" */
  age: string;
  /** Posted in the last 24 hours. */
  fresh: boolean;
}

export interface FreeTime {
  /** `${date}|${startTime}`, unique across days. */
  id: string;
  /** YYYY-MM-DD, as the booking API expects. */
  date: string;
  /** HH:mm */
  time: string;
  /** "היום", "מחר", "שלישי" */
  day: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** A barbershop symbol picked from the service's name; scissors when nothing matches. */
export function serviceSymbol(name: string): SFSymbol {
  if (/ילד|נוער/.test(name)) return "figure.child";
  if (/גוונ|צבע|החלק/.test(name)) return "paintbrush.pointed.fill";
  if (/זקן/.test(name)) return /תספורת/.test(name) ? "comb" : "mustache";
  return "scissors";
}

export const formatPrice = (price: number) => `₪${Number.isInteger(price) ? price : price.toFixed(2)}`;

export function toHomeService(service: Service): HomeService {
  return {
    id: service.id,
    name: service.name,
    note: service.description?.trim() || undefined,
    durationMinutes: service.durationMinutes,
    price: formatPrice(service.price),
    symbol: serviceSymbol(service.name),
  };
}

/** "עכשיו", "לפני 5 דקות", "לפני שעתיים", "אתמול", "לפני 3 ימים". */
export function relativeAge(iso: string, now = new Date()) {
  const then = new Date(iso);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60000);
  if (!Number.isFinite(minutes) || minutes < 1) return "עכשיו";
  if (minutes < 60) return minutes === 1 ? "לפני דקה" : `לפני ${minutes} דקות`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    if (hours === 1) return "לפני שעה";
    if (hours === 2) return "לפני שעתיים";
    return `לפני ${hours} שעות`;
  }
  const days = Math.round((startOfDay(now) - startOfDay(then)) / DAY_MS);
  if (days <= 1) return "אתמול";
  if (days === 2) return "לפני יומיים";
  return `לפני ${days} ימים`;
}

export function toHomeMessage(alert: Alert, now = new Date()): HomeMessage {
  const created = new Date(alert.createdAt).getTime();
  return {
    id: alert.id,
    title: alert.title,
    body: alert.body,
    age: relativeAge(alert.createdAt, now),
    fresh: Number.isFinite(created) && now.getTime() - created < DAY_MS,
  };
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Whole days from today to a YYYY-MM-DD date (0 = today). */
export function daysFromToday(dateKey: string, now = new Date()) {
  return Math.round((startOfDay(parseDateKey(dateKey)) - startOfDay(now)) / DAY_MS);
}

/** The next booking's badge: "היום", "מחר", "בעוד יומיים", "בעוד 5 ימים". */
export function countdownLabel(dateKey: string, now = new Date()) {
  const days = daysFromToday(dateKey, now);
  if (days <= 0) return "היום";
  if (days === 1) return "מחר";
  if (days === 2) return "בעוד יומיים";
  return `בעוד ${days} ימים`;
}

// Hoisted: building an Intl formatter is costly on Hermes, and this runs per free time.
const weekdayFormat = new Intl.DateTimeFormat("he-IL", { weekday: "long" });

/** A free time's day: "היום", "מחר", else the weekday ("שלישי"). */
export function dayLabel(dateKey: string, now = new Date()) {
  const days = daysFromToday(dateKey, now);
  if (days === 0) return "היום";
  if (days === 1) return "מחר";
  return formatDate(weekdayFormat, parseDateKey(dateKey)).replace(/^יום\s+/, "");
}

const dayMonthFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long" });

/**
 * The invitation's line for the nearest free time, worded by how far it is, so a
 * weekday never reads as "this coming one" when it is weeks away:
 * "היום" / "מחר" / "מחרתיים", then "ביום רביעי הקרוב" within the week, and from a
 * week on the full date: "התור הפנוי הקרוב: יום רביעי, 24 בדצמבר, ב-16:00."
 */
export function nearestFreeTimeLine(dateKey: string, time: string, now = new Date()) {
  const days = daysFromToday(dateKey, now);
  const date = parseDateKey(dateKey);
  const weekday = formatDate(weekdayFormat, date).replace(/^יום\s+/, "");
  if (days <= 0) return `יש מקום פנוי היום ב-${time}.`;
  if (days === 1) return `יש מקום פנוי מחר ב-${time}.`;
  if (days === 2) return `יש מקום פנוי מחרתיים ב-${time}.`;
  if (days < 7) return `יש מקום פנוי ביום ${weekday} הקרוב ב-${time}.`;
  return `התור הפנוי הקרוב: יום ${weekday}, ${formatDate(dayMonthFormat, date)}, ב-${time}.`;
}

/**
 * True when a start time has already come, in the shop's time zone (the
 * server's clock for slots), whatever zone the phone is in. The slots list can
 * lag the clock, so the screens drop these themselves.
 */
export function isPastTime(dateKey: string, time: string, now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const startsAt = bookingInstant(dateKey, time, timeZone);
  return startsAt !== null && startsAt <= now.getTime();
}

const TAKEN_MESSAGE = "השעה נתפסה הרגע. בחר שעה אחרת.";

/**
 * A 409 that means this time was taken (or passed) just now, so the screen
 * clears it and offers the fresh times. Not the customer's booking limit,
 * which another time would not solve.
 */
export const isTimeTaken = (error: unknown) => httpStatusOf(error) === 409 && !isBookingLimitError(error);

/** Why a booking failed, in the customer's words: the server's message when it sent one, else a plain fallback. */
export function bookingErrorMessage(error: unknown) {
  // The server saved it but its reply did not parse (bookingsApi.create): say so, or the customer books twice.
  if ((error as { message?: unknown } | null)?.message === "BOOKING_RESPONSE_INVALID") {
    return "התור כנראה נשמר, אבל לא קיבלנו אישור. בדוק במסך התורים שלי לפני שתנסה שוב.";
  }
  if (isTimeTaken(error)) return TAKEN_MESSAGE;
  if (isNetworkError(error)) return "אין חיבור לשרת. בדוק את החיבור לאינטרנט ונסה שוב.";
  return serverErrorMessage(error, "לא הצלחנו לקבוע את התור. נסה שוב.");
}

/** "בוקר טוב" 05-12, "צהריים טובים" 12-17, "ערב טוב" 17-21, "לילה טוב" otherwise. */
export function timeGreeting(now = new Date()) {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return "בוקר טוב";
  if (hour >= 12 && hour < 17) return "צהריים טובים";
  if (hour >= 17 && hour < 21) return "ערב טוב";
  return "לילה טוב";
}

/** "ערב טוב, עמי" for a signed-in customer, "ערב טוב" for a guest. */
export function greetingLine(fullName?: string | null, now = new Date()) {
  const first = fullName?.trim().split(/\s+/)[0];
  return first ? `${timeGreeting(now)}, ${first}` : timeGreeting(now);
}
