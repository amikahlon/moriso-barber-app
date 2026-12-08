import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { minutesToTimeColumn } from '../common';
import type { default_hours } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  BookingConflictsService,
  type WithConflictingBookings,
} from './booking-conflicts.service';
import { CreateDefaultHoursDto } from './dto/create-default-hours.dto';
import { overlapsAny, parseMinuteRange } from './time-range';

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
    const dayOfWeek = dto.dayOfWeek ?? null;

    const sameDayHours = await this.prisma.default_hours.findMany({
      where: { day_of_week: dayOfWeek },
    });
    if (overlapsAny(range, sameDayHours)) {
      throw new ConflictException(
        `קיימת חפיפה עם טווח שעות קיים ביום ${dayOfWeek ?? 'גלובלי'}`,
      );
    }

    return this.prisma.default_hours.create({
      data: {
        day_of_week: dayOfWeek,
        start_time: minutesToTimeColumn(range.start),
        end_time: minutesToTimeColumn(range.end),
      },
    });
  }

  /**
   * Deletes the range even if customers are booked in it. Bookings left
   * outside working hours are listed in `conflictingBookings`.
   */
  async remove(id: string): Promise<WithConflictingBookings> {
    const existing = await this.prisma.default_hours.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('שעות ברירת מחדל לא נמצאו');

    const conflictingBookings =
      await this.conflicts.afterRemovingDefaultHours(existing);
    await this.prisma.default_hours.delete({ where: { id } });

    return { conflictingBookings };
  }
}
