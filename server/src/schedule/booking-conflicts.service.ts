import { ConflictException, Injectable } from '@nestjs/common';
import {
  bookingCustomerName,
  dayOfWeekNumber,
  formatDateOnly,
  formatTimeOfDay,
  rangesOverlap,
  timeColumnToMinutes,
  upcomingActiveBookings,
} from '../common';
import type {
  custom_day_hours,
  default_hours,
  Prisma,
} from '../generated/prisma/client';
import { PrismaService, type Db } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { isWithinAny, type MinuteRange, toMinuteRange } from './time-range';
import { WorkingHoursService } from './working-hours.service';

/** A booking affected by a schedule change, as returned to the admin. */
export interface ConflictingBooking {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM" */
  startTime: string;
  customerName: string;
}

/** Extra field added to the response of schedule changes. */
export interface WithConflictingBookings {
  conflictingBookings: ConflictingBooking[];
}

const WITH_CUSTOMER_NAME = {
  users: { select: { full_name: true } },
} as const;

type BookingWithCustomer = Prisma.bookingsGetPayload<{
  include: typeof WITH_CUSTOMER_NAME;
}>;

/**
 * 409 for a change that needs the admin's explicit OK. Same body shape as
 * every other 409 (`message.message`), plus `message.conflictingBookings`.
 */
export function confirmationRequired(
  conflictingBookings: ConflictingBooking[],
): ConflictException {
  return new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message: `יש ${conflictingBookings.length} תורים שיישארו מחוץ לשעות העבודה. לאישור, שלח שוב עם confirmConflicts: true`,
    conflictingBookings,
  });
}

/**
 * Finds upcoming bookings that a schedule change runs into, so the admin
 * can deal with them. It only reports: nothing is cancelled automatically.
 *
 * Every method takes an optional `db`: pass the transaction client so the
 * check sees exactly what the change will see (and doesn't use a second
 * connection while the transaction holds one).
 */
@Injectable()
export class BookingConflictsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly workingHours: WorkingHoursService,
  ) {}

  /** Bookings on `date` that overlap `range` (e.g. a new blocked time). */
  async overlapping(
    date: Date,
    range: MinuteRange,
    db: Db = this.prisma,
  ): Promise<ConflictingBooking[]> {
    const bookings = await this.findUpcoming({ booking_date: date }, db);
    return bookings
      .filter((booking) => overlaps(range, booking))
      .map(toConflictingBooking);
  }

  /** Bookings on `date` that would not fit inside `workingHours`. */
  async outsideHours(
    date: Date,
    workingHours: MinuteRange[],
    db: Db = this.prisma,
  ): Promise<ConflictingBooking[]> {
    const bookings = await this.findUpcoming({ booking_date: date }, db);
    return bookings
      .filter((booking) => !isWithinAny(toMinuteRange(booking), workingHours))
      .map(toConflictingBooking);
  }

  /**
   * Bookings left outside working hours once this default-hours range is
   * deleted. Only weekdays without custom hours are affected (custom hours
   * replace the default ones). "Every day" ranges (no weekday) never produce
   * slots, so removing one affects nothing.
   */
  async afterRemovingDefaultHours(
    removed: default_hours,
    db: Db = this.prisma,
  ): Promise<ConflictingBooking[]> {
    const weekday = removed.day_of_week;
    if (weekday === null) return [];

    const remainingHours = await db.default_hours.findMany({
      where: { day_of_week: weekday, id: { not: removed.id } },
    });

    const onThatWeekday = (await this.findUpcoming({}, db)).filter(
      (booking) => dayOfWeekNumber(booking.booking_date) === weekday,
    );
    const daysWithCustomHours = await datesWithCustomHours(
      db,
      onThatWeekday.map((booking) => booking.booking_date),
    );
    const usingDefaultHours = onThatWeekday.filter(
      (booking) => !daysWithCustomHours.has(booking.booking_date.getTime()),
    );

    return lostHours(
      usingDefaultHours,
      toMinuteRange(removed),
      remainingHours.map(toMinuteRange),
    );
  }

  /**
   * Bookings left outside working hours once this custom-hours range is
   * deleted. If it was the day's last custom range, the day falls back to its
   * default hours, which may still cover the booking.
   */
  async afterRemovingCustomHours(
    removed: custom_day_hours,
    db: Db = this.prisma,
  ): Promise<ConflictingBooking[]> {
    const openDay = await db.open_days.findUnique({
      where: { id: removed.open_day_id },
      include: { custom_day_hours: true },
    });
    if (!openDay) return [];

    const remainingHours = await this.workingHours.forOpenDay(
      {
        date: openDay.date,
        custom_day_hours: openDay.custom_day_hours.filter(
          (hours) => hours.id !== removed.id,
        ),
      },
      db,
    );
    const bookings = await this.findUpcoming(
      { booking_date: openDay.date },
      db,
    );

    return lostHours(
      bookings,
      toMinuteRange(removed),
      remainingHours.map(toMinuteRange),
    );
  }

  private async findUpcoming(
    where: Prisma.bookingsWhereInput,
    db: Db,
  ): Promise<BookingWithCustomer[]> {
    const timeZone = await this.settings.getTimeZone(db);
    return db.bookings.findMany({
      where: { ...where, ...upcomingActiveBookings(timeZone) },
      include: WITH_CUSTOMER_NAME,
      orderBy: [{ booking_date: 'asc' }, { start_time: 'asc' }],
    });
  }
}

// ─── Helpers ─────────────────────────────────────────────────

/** Dates (as ms timestamps) among `dates` whose open day has custom hours. */
async function datesWithCustomHours(
  db: Db,
  dates: Date[],
): Promise<Set<number>> {
  if (dates.length === 0) return new Set();
  const days = await db.open_days.findMany({
    where: { date: { in: dates }, custom_day_hours: { some: {} } },
    select: { date: true },
  });
  return new Set(days.map((day) => day.date.getTime()));
}

function overlaps(range: MinuteRange, booking: BookingWithCustomer): boolean {
  const { start, end } = toMinuteRange(booking);
  return rangesOverlap(range.start, range.end, start, end);
}

/** Bookings inside the removed hours that don't fit the hours that remain. */
function lostHours(
  bookings: BookingWithCustomer[],
  removed: MinuteRange,
  remaining: MinuteRange[],
): ConflictingBooking[] {
  return bookings
    .filter(
      (booking) =>
        overlaps(removed, booking) &&
        !isWithinAny(toMinuteRange(booking), remaining),
    )
    .map(toConflictingBooking);
}

function toConflictingBooking(
  booking: BookingWithCustomer,
): ConflictingBooking {
  return {
    id: booking.id,
    date: formatDateOnly(booking.booking_date),
    startTime: formatTimeOfDay(timeColumnToMinutes(booking.start_time)),
    customerName: bookingCustomerName(booking),
  };
}
