import { Injectable } from '@nestjs/common';
import { dayOfWeekNumber } from '../common';
import type { default_hours } from '../generated/prisma/client';
import { PrismaService, type Db } from '../prisma/prisma.service';
import { sortByStart, type TimeColumns } from './time-range';

/** Where a day's working hours come from. */
export type HoursSource = 'custom' | 'default';

/**
 * THE rule for a day's working hours, used everywhere (slots, bookings,
 * calendar, conflict checks): the day's custom hours if it has any,
 * otherwise the default hours of its weekday.
 */
export function chooseWorkingHours(
  customHours: TimeColumns[],
  defaultHours: TimeColumns[],
): { source: HoursSource; hours: TimeColumns[] } {
  return customHours.length > 0
    ? { source: 'custom', hours: sortByStart(customHours) }
    : { source: 'default', hours: sortByStart(defaultHours) };
}

/**
 * Loads the data `chooseWorkingHours` needs. Default hours without a weekday
 * ("every day" rows) never apply.
 */
@Injectable()
export class WorkingHoursService {
  constructor(private readonly prisma: PrismaService) {}

  async forOpenDay(
    openDay: { date: Date; custom_day_hours: TimeColumns[] },
    db: Db = this.prisma,
  ): Promise<TimeColumns[]> {
    const custom = openDay.custom_day_hours;
    const defaults =
      custom.length > 0 ? [] : await this.defaultHoursFor(openDay.date, db);
    return chooseWorkingHours(custom, defaults).hours;
  }

  /** The default hours of `date`'s weekday. */
  defaultHoursFor(date: Date, db: Db = this.prisma): Promise<default_hours[]> {
    return db.default_hours.findMany({
      where: { day_of_week: dayOfWeekNumber(date) },
      orderBy: { start_time: 'asc' },
    });
  }

  /** All weekday default hours, grouped by weekday (1=Sunday ... 7=Saturday). */
  async defaultHoursByWeekday(
    db: Db = this.prisma,
  ): Promise<Map<number, default_hours[]>> {
    const rows = await db.default_hours.findMany({
      where: { day_of_week: { not: null } },
      orderBy: { start_time: 'asc' },
    });
    const byWeekday = new Map<number, default_hours[]>();
    for (const row of rows) {
      const weekday = row.day_of_week!;
      byWeekday.set(weekday, [...(byWeekday.get(weekday) ?? []), row]);
    }
    return byWeekday;
  }
}
