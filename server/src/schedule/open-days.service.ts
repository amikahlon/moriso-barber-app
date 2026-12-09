import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addDays, BookingStatus, nowInTimeZone, toDateOnly } from '../common';
import type { open_days, Prisma } from '../generated/prisma/client';
import {
  lockDay,
  PrismaService,
  TRANSACTION_OPTIONS,
} from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import {
  BookingConflictsService,
  confirmationRequired,
} from './booking-conflicts.service';
import { CalendarService } from './calendar.service';
import type { CalendarDayWithConflictsDto } from './dto/calendar-day.dto';
import { CreateOpenDayDto } from './dto/create-open-day.dto';
import { ReplaceDayHoursDto } from './dto/replace-day-hours.dto';
import { parseWorkingHours, toMinuteRange, toTimeColumns } from './time-range';
import { WorkingHoursService } from './working-hours.service';

const MAX_DAYS_AHEAD = 365;

const WITH_HOURS = {
  custom_day_hours: true,
  blocked_time_ranges: true,
} as const;

type OpenDayWithCustomHours = Prisma.open_daysGetPayload<{
  include: { custom_day_hours: true };
}>;

@Injectable()
export class OpenDaysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly workingHours: WorkingHoursService,
    private readonly conflicts: BookingConflictsService,
    private readonly calendar: CalendarService,
  ) {}

  /** Open days from today onwards, with their custom hours and blocks. */
  async findUpcoming(): Promise<open_days[]> {
    const today = await this.today();
    return this.prisma.open_days.findMany({
      where: { date: { gte: today } },
      orderBy: { date: 'asc' },
      include: WITH_HOURS,
    });
  }

  /**
   * Opens a day for booking. With `hours`, the day opens with those custom
   * hours in the same transaction, so customers never see it open with the
   * wrong (default) hours, and a failure leaves nothing behind.
   */
  async create(dto: CreateOpenDayDto): Promise<OpenDayWithCustomHours> {
    const date = toDateOnly(dto.date);
    const customHours = parseWorkingHours(dto.hours ?? []);
    await this.assertCanOpen(date);

    return this.prisma.$transaction(async (tx) => {
      await lockDay(tx, date);

      const existing = await tx.open_days.findUnique({
        where: { date },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException('היום הזה כבר פתוח לקביעת תורים');
      }

      return tx.open_days.create({
        data: {
          date,
          custom_day_hours: { create: customHours.map(toTimeColumns) },
        },
        include: { custom_day_hours: true },
      });
    }, TRANSACTION_OPTIONS);
  }

  /**
   * Replaces all of an open day's hours at once (an empty list returns the
   * day to its default hours).
   *
   * If upcoming bookings would end up outside the new hours, nothing changes
   * and a 409 lists them, unless `confirmConflicts` is true. Bookings are
   * never cancelled automatically. The check and the change run under the
   * day's lock, so no booking can slip in between them.
   */
  async replaceHours(
    id: string,
    dto: ReplaceDayHoursDto,
  ): Promise<CalendarDayWithConflictsDto> {
    const customHours = parseWorkingHours(dto.hours);
    const { date } = await this.findOrThrow(id);
    if (date < (await this.today())) {
      throw new BadRequestException('לא ניתן לשנות שעות של יום שכבר עבר');
    }

    return this.prisma.$transaction(async (tx) => {
      await lockDay(tx, date);
      // It may have been closed while we waited for the lock.
      if ((await tx.open_days.count({ where: { id } })) === 0) {
        throw new NotFoundException('יום לא נמצא');
      }

      const newWorkingHours =
        customHours.length > 0
          ? customHours
          : (await this.workingHours.defaultHoursFor(date, tx)).map(
              toMinuteRange,
            );
      const conflictingBookings = await this.conflicts.outsideHours(
        date,
        newWorkingHours,
        tx,
      );
      if (conflictingBookings.length > 0 && !dto.confirmConflicts) {
        throw confirmationRequired(conflictingBookings);
      }

      await tx.custom_day_hours.deleteMany({ where: { open_day_id: id } });
      await tx.custom_day_hours.createMany({
        data: customHours.map((range) => ({
          open_day_id: id,
          ...toTimeColumns(range),
        })),
      });

      return {
        ...(await this.calendar.getDay(date, tx)),
        conflictingBookings,
      };
    }, TRANSACTION_OPTIONS);
  }

  /** Closes a day. Refused while it has active bookings. */
  async remove(id: string): Promise<void> {
    const { date } = await this.findOrThrow(id);

    await this.prisma.$transaction(async (tx) => {
      await lockDay(tx, date);

      const activeBookings = await tx.bookings.count({
        where: { booking_date: date, status: BookingStatus.Active },
      });
      if (activeBookings > 0) {
        throw new ConflictException(
          `לא ניתן לסגור יום שיש בו ${activeBookings} תורים פעילים — בטל אותם תחילה`,
        );
      }

      // deleteMany: a concurrent close may already have removed it.
      await tx.open_days.deleteMany({ where: { id } });
    }, TRANSACTION_OPTIONS);
  }

  /** An open day's date never changes, so it is safe to read before locking. */
  private async findOrThrow(id: string): Promise<{ date: Date }> {
    const day = await this.prisma.open_days.findUnique({
      where: { id },
      select: { date: true },
    });
    if (!day) throw new NotFoundException('יום לא נמצא');
    return day;
  }

  private async assertCanOpen(date: Date): Promise<void> {
    const today = await this.today();
    if (date < today) {
      throw new BadRequestException('לא ניתן לפתוח יום שכבר עבר');
    }
    if (date > addDays(today, MAX_DAYS_AHEAD)) {
      throw new BadRequestException(
        `לא ניתן לפתוח יום ביותר מ-${MAX_DAYS_AHEAD} ימים קדימה`,
      );
    }
  }

  private async today(): Promise<Date> {
    return nowInTimeZone(await this.settings.getTimeZone()).date;
  }
}
