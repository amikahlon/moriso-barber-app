import { BadRequestException } from '@nestjs/common';
import {
  formatTimeOfDay,
  minutesToTimeColumn,
  parseTimeOfDay,
  rangesOverlap,
  timeColumnToMinutes,
} from '../common';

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

/** "HH:MM" start/end, as sent and returned by the API. */
export interface TimeRangeView {
  startTime: string;
  endTime: string;
}

/**
 * Parses a day's list of working-hours ranges: each must be valid and they
 * must not overlap each other. Returned sorted by start time.
 */
export function parseWorkingHours(hours: TimeRangeView[]): MinuteRange[] {
  const ranges = hours
    .map(({ startTime, endTime }) => parseMinuteRange(startTime, endTime))
    .sort((a, b) => a.start - b.start);

  for (let i = 1; i < ranges.length; i++) {
    if (ranges[i].start < ranges[i - 1].end) {
      throw new BadRequestException('טווחי השעות חופפים זה לזה');
    }
  }
  return ranges;
}

export function toTimeColumns(range: MinuteRange): TimeColumns {
  return {
    start_time: minutesToTimeColumn(range.start),
    end_time: minutesToTimeColumn(range.end),
  };
}

export function toTimeRangeView(row: TimeColumns): TimeRangeView {
  const { start, end } = toMinuteRange(row);
  return { startTime: formatTimeOfDay(start), endTime: formatTimeOfDay(end) };
}

export function sortByStart<T extends TimeColumns>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => a.start_time.getTime() - b.start_time.getTime(),
  );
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
