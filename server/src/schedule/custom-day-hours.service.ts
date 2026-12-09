import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '../common';
import type { custom_day_hours } from '../generated/prisma/client';
import {
  lockDay,
  PrismaService,
  TRANSACTION_OPTIONS,
} from '../prisma/prisma.service';
import {
  BookingConflictsService,
  type WithConflictingBookings,
} from './booking-conflicts.service';
import { CreateCustomDayHoursDto } from './dto/create-custom-day-hours.dto';
import {
  isWithinAny,
  overlapsAny,
  parseMinuteRange,
  toMinuteRange,
  toTimeColumns,
} from './time-range';

/**
 * Hours for one specific day. They replace the default hours of that day.
 * Changes run under the day's lock, so they can't race with a booking.
 */
@Injectable()
export class CustomDayHoursService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conflicts: BookingConflictsService,
  ) {}

  async create(dto: CreateCustomDayHoursDto): Promise<custom_day_hours> {
    const range = parseMinuteRange(dto.startTime, dto.endTime);
    const date = await this.openDayDate(dto.openDayId);

    return this.prisma.$transaction(async (tx) => {
      await lockDay(tx, date);

      const openDay = await tx.open_days.findUnique({
        where: { id: dto.openDayId },
        include: { custom_day_hours: true },
      });
      if (!openDay) throw new NotFoundException('יום לא נמצא');

      if (overlapsAny(range, openDay.custom_day_hours)) {
        throw new ConflictException('קיימת חפיפה עם טווח שעות קיים ביום זה');
      }

      // Every active booking must still fit in the day's hours after the
      // change (the existing custom ranges plus the new one).
      const newWorkingHours = [
        ...openDay.custom_day_hours.map(toMinuteRange),
        range,
      ];
      const activeBookings = await tx.bookings.findMany({
        where: { booking_date: openDay.date, status: BookingStatus.Active },
        select: { start_time: true, end_time: true },
      });
      const bookingsOutside = activeBookings.filter(
        (booking) => !isWithinAny(toMinuteRange(booking), newWorkingHours),
      );
      if (bookingsOutside.length > 0) {
        throw new ConflictException(
          `יש ${bookingsOutside.length} תורים פעילים מחוץ לשעות החדשות — בטל אותם תחילה`,
        );
      }

      return tx.custom_day_hours.create({
        data: { open_day_id: openDay.id, ...toTimeColumns(range) },
      });
    }, TRANSACTION_OPTIONS);
  }

  /**
   * Deletes the range even if customers are booked in it. Bookings left
   * outside working hours are listed in `conflictingBookings`.
   */
  async remove(id: string): Promise<WithConflictingBookings> {
    const existing = await this.prisma.custom_day_hours.findUnique({
      where: { id },
      select: { open_days: { select: { date: true } } },
    });
    if (!existing) throw new NotFoundException('שעות מותאמות לא נמצאו');

    return this.prisma.$transaction(async (tx) => {
      await lockDay(tx, existing.open_days.date);

      const current = await tx.custom_day_hours.findUnique({ where: { id } });
      if (!current) throw new NotFoundException('שעות מותאמות לא נמצאו');

      const conflictingBookings = await this.conflicts.afterRemovingCustomHours(
        current,
        tx,
      );
      await tx.custom_day_hours.delete({ where: { id } });

      return { conflictingBookings };
    }, TRANSACTION_OPTIONS);
  }

  private async openDayDate(openDayId: string): Promise<Date> {
    const day = await this.prisma.open_days.findUnique({
      where: { id: openDayId },
      select: { date: true },
    });
    if (!day) throw new NotFoundException('יום לא נמצא');
    return day.date;
  }
}
