import { Injectable } from '@nestjs/common';
import {
  BookingStatus,
  formatTimeOfDay,
  nowInTimeZone,
  rangesOverlap,
} from '../common';
import { PrismaService, type Db } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { toMinuteRange } from './time-range';
import { WorkingHoursService } from './working-hours.service';

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

@Injectable()
export class SlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly workingHours: WorkingHoursService,
  ) {}

  /**
   * Every slot of a day for a service of the given length, marked available or
   * not. A slot is unavailable if it overlaps a blocked range or an active
   * booking. Slots that already started today are left out.
   *
   * Pass a transaction client (`db`) to run every read inside that
   * transaction (used when creating a booking). Never mix in reads through
   * another connection there: under load that can exhaust the pool.
   */
  async getSlots(
    date: Date,
    serviceDurationMinutes: number,
    db: Db = this.prisma,
  ): Promise<TimeSlot[]> {
    const now = nowInTimeZone(await this.settings.getTimeZone(db));

    if (date < now.date) return [];
    const isToday = date.getTime() === now.date.getTime();

    const openDay = await db.open_days.findUnique({
      where: { date },
      include: { custom_day_hours: true, blocked_time_ranges: true },
    });
    if (!openDay) return [];

    const { slot_interval_minutes: slotInterval } = await this.settings.get(db);
    const workingHours = await this.workingHours.forOpenDay(openDay, db);
    if (workingHours.length === 0) return [];

    const blocked = openDay.blocked_time_ranges.map(toMinuteRange);
    const booked = (
      await db.bookings.findMany({
        where: { booking_date: date, status: BookingStatus.Active },
        select: { start_time: true, end_time: true },
      })
    ).map(toMinuteRange);
    const taken = [...blocked, ...booked];

    const slots: TimeSlot[] = [];
    for (const hours of workingHours.map(toMinuteRange)) {
      for (
        let start = hours.start;
        start + serviceDurationMinutes <= hours.end;
        start += slotInterval
      ) {
        if (isToday && start < now.minutes) continue;

        const end = start + serviceDurationMinutes;
        const isTaken = taken.some((range) =>
          rangesOverlap(start, end, range.start, range.end),
        );

        slots.push({
          startTime: formatTimeOfDay(start),
          endTime: formatTimeOfDay(end),
          isAvailable: !isTaken,
        });
      }
    }

    return slots;
  }
}
