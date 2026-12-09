import { BadRequestException } from '@nestjs/common';
import { MAX_DATE_RANGE_DAYS } from '../constants';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** An inclusive range of date-only values. */
export interface DateRange {
  from: Date;
  to: Date;
}

/** Number of days in an inclusive date-only range ("1.5" to "1.5" is 1 day). */
export function daysInRange({ from, to }: DateRange): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY) + 1;
}

/**
 * Validates `from`/`to` query values (already parsed to date-only).
 * Both or neither must be given; returns null when neither is.
 */
export function toDateRange(
  from: Date | undefined,
  to: Date | undefined,
  maxDays = MAX_DATE_RANGE_DAYS,
): DateRange | null {
  if (!from && !to) return null;
  if (!from || !to) {
    throw new BadRequestException('יש לשלוח גם from וגם to');
  }
  if (to < from) {
    throw new BadRequestException('תאריך הסיום (to) חייב להיות אחרי from');
  }
  if (daysInRange({ from, to }) > maxDays) {
    throw new BadRequestException(`טווח התאריכים מוגבל ל-${maxDays} ימים`);
  }
  return { from, to };
}
