import { Injectable } from '@nestjs/common';
import {
  BookingStatus,
  formatTimeOfDay,
  nowInTimeZone,
  rangesOverlap,
  Role,
} from '../common';
import type { users } from '../generated/prisma/client';
import { PrismaService, type Db } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { isWithinAny, type MinuteRange, toMinuteRange } from './time-range';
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
   * The slots screen. While online booking is switched off, customers see no
   * slots (they couldn't book them anyway); the admin still sees them, to
   * book walk-in and phone customers.
   */
  async getSlotsFor(
    viewer: users,
    date: Date,
    serviceDurationMinutes: number,
  ): Promise<TimeSlot[]> {
    if (
      viewer.role !== Role.Admin &&
      !(await this.settings.isOnlineBookingOpen())
    ) {
      return [];
    }
    return this.getSlots(date, serviceDurationMinutes);
  }

  /**
   * Every slot of a day for a service of the given length, marked available or
   * not, on the slot-interval grid. A slot is unavailable if it overlaps a
   * blocked range or an active booking. Slots that already started today are
   * left out.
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
    const day = await this.loadDay(date, db);
    if (!day) return [];

    const slots: TimeSlot[] = [];
    for (const hours of day.workingHours) {
      for (
        let start = hours.start;
        start + serviceDurationMinutes <= hours.end;
        start += day.slotInterval
      ) {
        if (start < day.earliestStart) continue;

        const range = { start, end: start + serviceDurationMinutes };
        slots.push({
          startTime: formatTimeOfDay(range.start),
          endTime: formatTimeOfDay(range.end),
          isAvailable: isFree(day, range),
        });
      }
    }

    return slots;
  }

  /**
   * True if `range` can be booked on `date` at any start time (off the slot
   * grid): the day is open, the range is inside working hours, overlaps no
   * block or booking, and hasn't started yet. Used for admin bookings.
   */
  async isRangeFree(
    date: Date,
    range: MinuteRange,
    db: Db = this.prisma,
  ): Promise<boolean> {
    const day = await this.loadDay(date, db);
    return day !== null && isFree(day, range);
  }

  /** Everything that decides when `date` is free; null if nothing can be booked. */
  private async loadDay(date: Date, db: Db): Promise<DayAvailability | null> {
    const now = nowInTimeZone(await this.settings.getTimeZone(db));
    if (date < now.date) return null;

    const openDay = await db.open_days.findUnique({
      where: { date },
      include: { custom_day_hours: true, blocked_time_ranges: true },
    });
    if (!openDay) return null;

    const workingHours = await this.workingHours.forOpenDay(openDay, db);
    if (workingHours.length === 0) return null;

    const { slot_interval_minutes: slotInterval } = await this.settings.get(db);
    const booked = await db.bookings.findMany({
      where: { booking_date: date, status: BookingStatus.Active },
      select: { start_time: true, end_time: true },
    });

    return {
      workingHours: workingHours.map(toMinuteRange),
      taken: [...openDay.blocked_time_ranges, ...booked].map(toMinuteRange),
      earliestStart: date.getTime() === now.date.getTime() ? now.minutes : 0,
      slotInterval,
    };
  }
}

/** A day's bookable hours and what's already taken, in minutes. */
interface DayAvailability {
  workingHours: MinuteRange[];
  /** Blocked ranges and active bookings. */
  taken: MinuteRange[];
  /** Nothing may start before this minute (now, if the day is today). */
  earliestStart: number;
  slotInterval: number;
}

/** THE rule for "can this range be booked?", shared by slots and admin bookings. */
function isFree(day: DayAvailability, range: MinuteRange): boolean {
  return (
    range.start >= day.earliestStart &&
    isWithinAny(range, day.workingHours) &&
    !day.taken.some((taken) =>
      rangesOverlap(range.start, range.end, taken.start, taken.end),
    )
  );
}
