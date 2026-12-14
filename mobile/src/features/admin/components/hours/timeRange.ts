export interface TimeRange {
  id: string;
  startTime: string;
  endTime: string;
}

export interface RangePreset {
  label: string;
  start: string;
  end: string;
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** "9:00" and "900" become "09:00"; anything else is returned as typed. */
export function normalizeTime(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 3) return `0${digits[0]}:${digits.slice(1)}`;
  if (digits.length === 4) return `${digits.slice(0, 2)}:${digits.slice(2)}`;
  return value.trim();
}

/** Why a range can't be saved, in the admin's words, or undefined when it can. */
export function rangeError(start: string, end: string) {
  if (!TIME.test(start) || !TIME.test(end)) return "שעה בפורמט 09:00.";
  if (start >= end) return "שעת הסיום אחרי שעת ההתחלה.";
  return undefined;
}

export const byStart = <T extends TimeRange>(ranges: T[]) =>
  ranges.slice().sort((a, b) => a.startTime.localeCompare(b.startTime));

/** "09:00-14:00", wrapped in LTR isolates so it reads right inside Hebrew. */
export const rangeLabel = (range: Pick<TimeRange, "startTime" | "endTime">) =>
  `\u2066${range.startTime.slice(0, 5)}-${range.endTime.slice(0, 5)}\u2069`;

export const WEEKDAYS = [
  { value: 1, label: "ראשון", short: "א" },
  { value: 2, label: "שני", short: "ב" },
  { value: 3, label: "שלישי", short: "ג" },
  { value: 4, label: "רביעי", short: "ד" },
  { value: 5, label: "חמישי", short: "ה" },
  { value: 6, label: "שישי", short: "ו" },
  { value: 7, label: "שבת", short: "ש" },
] as const;
