import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addDays, BookingStatus, nowInTimeZone, toDateOnly } from '../common';
import type { open_days } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

const MAX_DAYS_AHEAD = 365;

const WITH_HOURS = {
  custom_day_hours: true,
  blocked_time_ranges: true,
} as const;

@Injectable()
export class OpenDaysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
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

  async create(dateInput: string): Promise<open_days> {
    const date = toDateOnly(dateInput);
    const today = await this.today();

    if (date < today) {
      throw new BadRequestException('לא ניתן לפתוח יום שכבר עבר');
    }
    if (date > addDays(today, MAX_DAYS_AHEAD)) {
      throw new BadRequestException(
        `לא ניתן לפתוח יום ביותר מ-${MAX_DAYS_AHEAD} ימים קדימה`,
      );
    }

    const existing = await this.prisma.open_days.findUnique({
      where: { date },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('היום הזה כבר פתוח לקביעת תורים');
    }

    return this.prisma.open_days.create({ data: { date } });
  }

  async remove(id: string): Promise<void> {
    const day = await this.prisma.open_days.findUnique({ where: { id } });
    if (!day) throw new NotFoundException('יום לא נמצא');

    const activeBookings = await this.prisma.bookings.count({
      where: { booking_date: day.date, status: BookingStatus.Active },
    });
    if (activeBookings > 0) {
      throw new ConflictException(
        `לא ניתן לסגור יום שיש בו ${activeBookings} תורים פעילים — בטל אותם תחילה`,
      );
    }

    await this.prisma.open_days.delete({ where: { id } });
  }

  private async today(): Promise<Date> {
    return nowInTimeZone(await this.settings.getTimeZone()).date;
  }
}
