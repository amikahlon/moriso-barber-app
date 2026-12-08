import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { minutesToTimeColumn } from '../common';
import type { blocked_time_ranges } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  BookingConflictsService,
  type WithConflictingBookings,
} from './booking-conflicts.service';
import { CreateBlockedTimeDto } from './dto/create-blocked-time.dto';
import { isWithinAny, parseMinuteRange, toMinuteRange } from './time-range';
import { WorkingHoursService } from './working-hours.service';

/** Time ranges the admin blocks inside a working day (breaks, errands...). */
@Injectable()
export class BlockedTimesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workingHours: WorkingHoursService,
    private readonly conflicts: BookingConflictsService,
  ) {}

  /**
   * Blocks the range even if customers are booked in it. Those bookings are
   * listed in `conflictingBookings` so the admin can handle them.
   */
  async create(
    dto: CreateBlockedTimeDto,
  ): Promise<blocked_time_ranges & WithConflictingBookings> {
    const range = parseMinuteRange(dto.startTime, dto.endTime);

    const openDay = await this.prisma.open_days.findUnique({
      where: { id: dto.openDayId },
      include: { custom_day_hours: true },
    });
    if (!openDay) throw new NotFoundException('היום לא נמצא');

    const workingHours = await this.workingHours.forOpenDay(openDay);
    if (workingHours.length === 0) {
      throw new BadRequestException('אין שעות עבודה מוגדרות ליום זה');
    }
    if (!isWithinAny(range, workingHours.map(toMinuteRange))) {
      throw new BadRequestException('החסימה חייבת להיות בתוך שעות העבודה');
    }

    const blocked = await this.prisma.blocked_time_ranges.create({
      data: {
        open_day_id: openDay.id,
        start_time: minutesToTimeColumn(range.start),
        end_time: minutesToTimeColumn(range.end),
      },
    });
    const conflictingBookings = await this.conflicts.overlapping(
      openDay.date,
      range,
    );

    return { ...blocked, conflictingBookings };
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.blocked_time_ranges.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('חסימה לא נמצאה');
    await this.prisma.blocked_time_ranges.delete({ where: { id } });
  }
}
