import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { default_hours } from '../generated/prisma/client';
import {
  lockDefaultHours,
  PrismaService,
  TRANSACTION_OPTIONS,
} from '../prisma/prisma.service';
import {
  BookingConflictsService,
  type WithConflictingBookings,
} from './booking-conflicts.service';
import { CreateDefaultHoursDto } from './dto/create-default-hours.dto';
import { overlapsAny, parseMinuteRange, toTimeColumns } from './time-range';

/**
 * The weekly hours. Changes take the default-hours lock exclusively: they
 * wait for bookings in progress and hold new ones until they commit.
 */
@Injectable()
export class DefaultHoursService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conflicts: BookingConflictsService,
  ) {}

  findAll(): Promise<default_hours[]> {
    return this.prisma.default_hours.findMany({
      orderBy: [{ day_of_week: 'asc' }, { start_time: 'asc' }],
    });
  }

  async create(dto: CreateDefaultHoursDto): Promise<default_hours> {
    const range = parseMinuteRange(dto.startTime, dto.endTime);
    const { dayOfWeek } = dto;

    return this.prisma.$transaction(async (tx) => {
      await lockDefaultHours(tx, { shared: false });

      const sameDayHours = await tx.default_hours.findMany({
        where: { day_of_week: dayOfWeek },
      });
      if (overlapsAny(range, sameDayHours)) {
        throw new ConflictException(
          `קיימת חפיפה עם טווח שעות קיים ביום ${dayOfWeek}`,
        );
      }

      return tx.default_hours.create({
        data: { day_of_week: dayOfWeek, ...toTimeColumns(range) },
      });
    }, TRANSACTION_OPTIONS);
  }

  /**
   * Deletes the range even if customers are booked in it. Bookings left
   * outside working hours are listed in `conflictingBookings`.
   */
  async remove(id: string): Promise<WithConflictingBookings> {
    return this.prisma.$transaction(async (tx) => {
      await lockDefaultHours(tx, { shared: false });

      const existing = await tx.default_hours.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('שעות ברירת מחדל לא נמצאו');

      const conflictingBookings =
        await this.conflicts.afterRemovingDefaultHours(existing, tx);
      await tx.default_hours.delete({ where: { id } });

      return { conflictingBookings };
    }, TRANSACTION_OPTIONS);
  }
}
