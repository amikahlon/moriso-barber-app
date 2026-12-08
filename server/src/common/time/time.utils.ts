/**
 * Date and time helpers. All business logic goes through here, so the server
 * behaves the same whatever timezone the host machine runs in.
 *
 * How the database stores time:
 *  - `@db.Date` columns (e.g. `booking_date`) come back as a JS Date at
 *    00:00 UTC of that calendar day. We call these "date-only" values.
 *  - `@db.Time` columns (e.g. `start_time`) come back as a JS Date on
 *    1970-01-01 whose UTC hours/minutes are the wall-clock time
 *    in the business timezone (Israel). They are NOT real instants.
 *
 * Inside the code, a time of day is "minutes since midnight" (10:30 -> 630).
 */

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;

export const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

// ─── Time of day ─────────────────────────────────────────────

/** "HH:MM" -> minutes since midnight. */
export function parseTimeOfDay(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Minutes since midnight -> "HH:MM". */
export function formatTimeOfDay(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${pad2(hours)}:${pad2(minutes)}`;
}

/** Value read from a `@db.Time` column -> minutes since midnight. */
export function timeColumnToMinutes(value: Date): number {
  return value.getUTCHours() * 60 + value.getUTCMinutes();
}

/** Minutes since midnight -> value to write into a `@db.Time` column. */
export function minutesToTimeColumn(totalMinutes: number): Date {
  return new Date(totalMinutes * MS_PER_MINUTE);
}

/** Half-open ranges [aStart, aEnd) and [bStart, bEnd) overlap. */
export function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

// ─── Calendar dates ──────────────────────────────────────────

/**
 * Any ISO date string ("2026-05-01" or a full timestamp) -> date-only value
 * for a `@db.Date` column. Same truncation Postgres applies, so behavior
 * matches how the API always treated these strings.
 */
export function toDateOnly(value: string | Date): Date {
  const date = new Date(value);
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function isValidDate(value: Date): boolean {
  return !Number.isNaN(value.getTime());
}

export function addDays(dateOnly: Date, days: number): Date {
  return new Date(dateOnly.getTime() + days * MINUTES_PER_DAY * MS_PER_MINUTE);
}

/** Date-only value -> "YYYY-MM-DD". */
export function formatDateOnly(dateOnly: Date): string {
  return dateOnly.toISOString().slice(0, 10);
}

/** Matches `default_hours.day_of_week`: 1 = Sunday ... 7 = Saturday. */
export function dayOfWeekNumber(dateOnly: Date): number {
  return dateOnly.getUTCDay() + 1;
}

// ─── Timezones ───────────────────────────────────────────────

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** The current calendar date and wall-clock time in `timeZone`. */
export function nowInTimeZone(
  timeZone: string,
  now: Date = new Date(),
): { date: Date; minutes: number } {
  const parts = zonedParts(now, timeZone);
  return {
    date: new Date(Date.UTC(parts.year, parts.month - 1, parts.day)),
    minutes: parts.hour * 60 + parts.minute,
  };
}

/**
 * A wall-clock moment in `timeZone` (calendar day + minutes since midnight)
 * -> the real instant. Handles daylight saving time.
 *
 * Example: 2026-05-01 10:00 in Asia/Jerusalem -> 2026-05-01T07:00:00Z.
 */
export function zonedTimeToInstant(
  dateOnly: Date,
  minutes: number,
  timeZone: string,
): Date {
  const wallClockAsUtc = dateOnly.getTime() + minutes * MS_PER_MINUTE;

  // The offset depends on the instant itself (DST), so refine once.
  const firstGuess = wallClockAsUtc - offsetMs(wallClockAsUtc, timeZone);
  const corrected = wallClockAsUtc - offsetMs(firstGuess, timeZone);
  return new Date(corrected);
}

// ─── Internals ───────────────────────────────────────────────

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function zonedFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function zonedParts(instant: Date, timeZone: string): ZonedParts {
  const values: Record<string, number> = {};
  for (const part of zonedFormatter(timeZone).formatToParts(instant)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

/** How far `timeZone` is ahead of UTC at the given instant, in ms. */
function offsetMs(instantMs: number, timeZone: string): number {
  const parts = zonedParts(new Date(instantMs), timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const truncated = instantMs - (((instantMs % 1000) + 1000) % 1000);
  return asUtc - truncated;
}

function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}
