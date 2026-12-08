import { BadRequestException } from '@nestjs/common';
import { parseTimeOfDay, rangesOverlap, timeColumnToMinutes } from '../common';

/** A row with `@db.Time` start/end columns (working hours, blocks, bookings). */
export interface TimeColumns {
  start_time: Date;
  end_time: Date;
}

/** A time range in minutes since midnight. */
export interface MinuteRange {
  start: number;
  end: number;
}

export function toMinuteRange(row: TimeColumns): MinuteRange {
  return {
    start: timeColumnToMinutes(row.start_time),
    end: timeColumnToMinutes(row.end_time),
  };
}

/** Parses "HH:MM" start/end and rejects ranges that end before they start. */
export function parseMinuteRange(
  startTime: string,
  endTime: string,
): MinuteRange {
  const range = {
    start: parseTimeOfDay(startTime),
    end: parseTimeOfDay(endTime),
  };
  if (range.end <= range.start) {
    throw new BadRequestException('שעת סיום חייבת להיות אחרי שעת התחלה');
  }
  return range;
}

export function overlapsAny(range: MinuteRange, rows: TimeColumns[]): boolean {
  return rows.some((row) => {
    const other = toMinuteRange(row);
    return rangesOverlap(range.start, range.end, other.start, other.end);
  });
}

/** True if `inner` fits entirely inside one of `outers`. */
export function isWithinAny(
  inner: MinuteRange,
  outers: MinuteRange[],
): boolean {
  return outers.some(
    (outer) => inner.start >= outer.start && inner.end <= outer.end,
  );
}
