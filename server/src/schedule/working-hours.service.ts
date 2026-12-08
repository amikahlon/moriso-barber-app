import { Injectable } from '@nestjs/common';
import { dayOfWeekNumber } from '../common';
import type { custom_day_hours } from '../generated/prisma/client';
import { PrismaService, type Db } from '../prisma/prisma.service';
import type { TimeColumns } from './time-range';

/**
 * Decides which hours the shop is open on a given open day:
 * the day's custom hours if it has any, otherwise the default hours for that
 * weekday.
 */
@Injectable()
export class WorkingHoursService {
  constructor(private readonly prisma: PrismaService) {}

  async forOpenDay(
    openDay: { date: Date; custom_day_hours: custom_day_hours[] },
    db: Db = this.prisma,
  ): Promise<TimeColumns[]> {
    if (openDay.custom_day_hours.length > 0) {
      return [...openDay.custom_day_hours].sort(
        (a, b) => a.start_time.getTime() - b.start_time.getTime(),
      );
    }

    return db.default_hours.findMany({
      where: { day_of_week: dayOfWeekNumber(openDay.date) },
      orderBy: { start_time: 'asc' },
    });
  }
}
