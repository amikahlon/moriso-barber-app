import { Injectable } from '@nestjs/common';
import {
  addDays,
  BookingStatus,
  dayOfWeekNumber,
  daysInRange,
  formatDateOnly,
  nowInTimeZone,
  type DateRange,
} from '../common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService, type Db } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import type { CalendarDayDto } from './dto/calendar-day.dto';
import { sortByStart, type TimeColumns, toTimeRangeView } from './time-range';
import {
  chooseWorkingHours,
  WorkingHoursService,
} from './working-hours.service';

const WITH_HOURS_AND_BLOCKS = {
  custom_day_hours: true,
  blocked_time_ranges: true,
} as const;

type OpenDayWithHours = Prisma.open_daysGetPayload<{
  include: typeof WITH_HOURS_AND_BLOCKS;
}>;

/**
 * The admin's calendar: for every day in a range, whether it's open, its
 * working hours (and where they come from), blocks and booking count.
 * The hours come from `chooseWorkingHours`, the same rule that decides
 * which slots customers can book, so the admin always sees what customers see.
 */
@Injectable()
export class CalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly workingHours: WorkingHoursService,
  ) {}

  /** One entry per day of the (already validated) range, in order. */
  async getRange(
    { from, to }: DateRange,
    db: Db = this.prisma,
  ): Promise<CalendarDayDto[]> {
    const today = nowInTimeZone(await this.settings.getTimeZone(db)).date;
    const defaultsByWeekday = await this.workingHours.defaultHoursByWeekday(db);

    const openDays = await db.open_days.findMany({
      where: { date: { gte: from, lte: to } },
      include: WITH_HOURS_AND_BLOCKS,
    });
    const openDayByDate = new Map(
      openDays.map((day) => [day.date.getTime(), day]),
    );

    const bookingCounts = await db.bookings.groupBy({
      by: ['booking_date'],
      where: {
        booking_date: { gte: from, lte: to },
        status: BookingStatus.Active,
      },
      _count: { _all: true },
    });
    const countByDate = new Map(
      bookingCounts.map((row) => [row.booking_date.getTime(), row._count._all]),
    );

    return Array.from({ length: daysInRange({ from, to }) }, (_, i) => {
      const date = addDays(from, i);
      return toCalendarDay({
        date,
        today,
        openDay: openDayByDate.get(date.getTime()),
        defaultHours: defaultsByWeekday.get(dayOfWeekNumber(date)) ?? [],
        activeBookingsCount: countByDate.get(date.getTime()) ?? 0,
      });
    });
  }

  async getDay(date: Date, db: Db = this.prisma): Promise<CalendarDayDto> {
    const [day] = await this.getRange({ from: date, to: date }, db);
    return day;
  }
}

function toCalendarDay({
  date,
  today,
  openDay,
  defaultHours,
  activeBookingsCount,
}: {
  date: Date;
  today: Date;
  openDay: OpenDayWithHours | undefined;
  defaultHours: TimeColumns[];
  activeBookingsCount: number;
}): CalendarDayDto {
  const working = openDay
    ? chooseWorkingHours(openDay.custom_day_hours, defaultHours)
    : null;

  return {
    date: formatDateOnly(date),
    dayOfWeek: dayOfWeekNumber(date),
    isPast: date < today,
    isOpen: Boolean(openDay),
    openDayId: openDay?.id ?? null,
    hoursSource: working?.source ?? null,
    workingHours: working?.hours.map(toTimeRangeView) ?? [],
    defaultHours: defaultHours.map(toTimeRangeView),
    customHours: withIds(openDay?.custom_day_hours ?? []),
    blockedTimes: withIds(openDay?.blocked_time_ranges ?? []),
    activeBookingsCount,
  };
}

function withIds(rows: (TimeColumns & { id: string })[]) {
  return sortByStart(rows).map((row) => ({
    id: row.id,
    ...toTimeRangeView(row),
  }));
}
