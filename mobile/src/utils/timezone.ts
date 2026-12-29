/**
 * Wall-clock times in the shop's time zone, as the server reads them
 * (server/src/common/time/time.utils.ts): a booking's "10:00" is 10:00 in the
 * business time zone, whatever zone the customer's phone is set to.
 */

/** The server's fallback when the business setting is missing or invalid. */
export const DEFAULT_TIME_ZONE = "Asia/Jerusalem";

const OPTIONS: Intl.DateTimeFormatOptions = {
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
};

/** 2026-01-15 15:30:45 UTC: an afternoon, so a 12-hour clock cannot pass for a 24-hour one. */
const PROBE = Date.UTC(2026, 0, 15, 15, 30, 45);

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/**
 * The wall-clock parts of `instant`, or null when they cannot be trusted: a
 * 12-hour clock (a "dayPeriod" part: afternoon hours would be 12 off) or a
 * missing or out-of-range field. Midnight written as 24 reads as 0.
 */
function readParts(formatter: Intl.DateTimeFormat, instant: number): ZonedParts | null {
  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(new Date(instant))) {
    if (part.type === "dayPeriod") return null;
    if (part.type !== "literal") values[part.type] = Number(part.value);
  }
  const { year, month, day, hour, minute, second } = values;
  if (![year, month, day, hour, minute, second].every(Number.isInteger)) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 24 || minute > 59 || second > 59) return null;
  return { year, month, day, hour: hour % 24, minute, second };
}

const ZONE_ALIASES: Record<string, string> = { "etc/utc": "utc", gmt: "utc", "etc/gmt": "utc" };
const zoneKey = (zone: string) => ZONE_ALIASES[zone.toLowerCase()] ?? zone.toLowerCase();

/**
 * A formatter that reads wall-clock time in `timeZone`, or null when this
 * device cannot be trusted to, checked once when it is made:
 * - the engine applies a time zone and the 24-hour clock at all (a known
 *   instant in UTC reads back exactly);
 * - the formatter for `timeZone` gives readable 24-hour parts;
 * - the zone was not silently swapped for the phone's own (resolvedOptions).
 * `DateTimeFormat` is a parameter so the checks can be exercised.
 */
export function createZonedFormatter(
  timeZone: string,
  DateTimeFormat: typeof Intl.DateTimeFormat = Intl.DateTimeFormat,
): Intl.DateTimeFormat | null {
  try {
    const utc = new DateTimeFormat("en-US", { ...OPTIONS, timeZone: "UTC" });
    if (typeof utc.formatToParts !== "function") return null;
    const probe = readParts(utc, PROBE);
    if (
      !probe ||
      probe.year !== 2026 ||
      probe.month !== 1 ||
      probe.day !== 15 ||
      probe.hour !== 15 ||
      probe.minute !== 30 ||
      probe.second !== 45
    ) {
      return null;
    }

    const formatter = new DateTimeFormat("en-US", { ...OPTIONS, timeZone });
    if (!readParts(formatter, PROBE)) return null;

    const resolved = formatter.resolvedOptions?.().timeZone;
    const phone = new DateTimeFormat().resolvedOptions?.().timeZone;
    // Another name than asked is fine (an alias); the phone's own zone instead of the one asked is not.
    if (resolved && phone && zoneKey(resolved) !== zoneKey(timeZone) && zoneKey(resolved) === zoneKey(phone)) return null;

    return formatter;
  } catch {
    return null;
  }
}

/** Made and checked once per zone, never per calculation or render. */
const formatterCache = new Map<string, Intl.DateTimeFormat | null>();

function zonedFormatter(timeZone: string): Intl.DateTimeFormat | null {
  if (!formatterCache.has(timeZone)) formatterCache.set(timeZone, createZonedFormatter(timeZone));
  return formatterCache.get(timeZone) ?? null;
}

/** The business zone if this device can use it, else the server's default (settings.service resolveTimeZone). */
export function resolveTimeZone(timeZone: string | null | undefined): string {
  return timeZone && zonedFormatter(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
}

/** How far `timeZone` is ahead of UTC at the instant, in ms; null when it cannot be read. */
function offsetMs(instantMs: number, formatter: Intl.DateTimeFormat): number | null {
  const parts = readParts(formatter, instantMs);
  if (!parts) return null;
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const truncated = instantMs - (((instantMs % 1000) + 1000) % 1000);
  return asUtc - truncated;
}

/**
 * A wall-clock moment in `timeZone` (year, month 1-12, day, minutes since
 * midnight) -> the real instant in ms. Handles daylight saving time, like the
 * server. A device whose Intl fails the checks above uses its own zone instead
 * (the app's behaviour before shop-zone times), and the server still decides.
 */
export function zonedTimeToInstant(year: number, month: number, day: number, minutes: number, timeZone: string): number {
  const wallClockAsUtc = Date.UTC(year, month - 1, day) + minutes * 60_000;
  const formatter = zonedFormatter(timeZone);
  const local = () => new Date(year, month - 1, day, 0, minutes).getTime();
  if (!formatter) return local();

  // The offset depends on the instant itself (DST), so refine once.
  const first = offsetMs(wallClockAsUtc, formatter);
  if (first === null) return local();
  const second = offsetMs(wallClockAsUtc - first, formatter);
  if (second === null) return local();
  return wallClockAsUtc - second;
}
