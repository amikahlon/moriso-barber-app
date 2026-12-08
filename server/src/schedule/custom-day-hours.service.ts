import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, minutesToTimeColumn } from '../common';
import type { custom_day_hours } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomDayHoursDto } from './dto/create-custom-day-hours.dto';
import {
  isWithinAny,
  overlapsAny,
  parseMinuteRange,
  toMinuteRange,
} from './time-range';

/** Hours for one specific day. They replace the default hours of that day. */
@Injectable()
export class CustomDayHoursService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCustomDayHoursDto): Promise<custom_day_hours> {
    const range = parseMinuteRange(dto.startTime, dto.endTime);

    const openDay = await this.prisma.open_days.findUnique({
      where: { id: dto.openDayId },
      include: { custom_day_hours: true },
    });
    if (!openDay) throw new NotFoundException('יום לא נמצא');

    if (overlapsAny(range, openDay.custom_day_hours)) {
      throw new ConflictException('קיימת חפיפה עם טווח שעות קיים ביום זה');
    }

    // Every active booking must still fit in the day's hours after the change
    // (the existing custom ranges plus the new one).
    const newWorkingHours = [
      ...openDay.custom_day_hours.map(toMinuteRange),
      range,
    ];
    const activeBookings = await this.prisma.bookings.findMany({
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

    return this.prisma.custom_day_hours.create({
      data: {
        open_day_id: openDay.id,
        start_time: minutesToTimeColumn(range.start),
        end_time: minutesToTimeColumn(range.end),
      },
    });
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.custom_day_hours.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('שעות מותאמות לא נמצאו');
    await this.prisma.custom_day_hours.delete({ where: { id } });
  }
}
