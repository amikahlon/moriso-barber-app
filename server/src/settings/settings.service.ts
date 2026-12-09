import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DEFAULT_TIME_ZONE, isValidTimeZone } from '../common';
import type { business_settings } from '../generated/prisma/client';
import { PrismaService, type Db } from '../prisma/prisma.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** `db` lets callers read inside their own transaction. */
  async get(db: Db = this.prisma): Promise<business_settings> {
    const settings = await db.business_settings.findFirst();
    if (!settings) throw new NotFoundException('הגדרות עסק לא נמצאו');
    return settings;
  }

  /** The business timezone, falling back to Israel if missing or invalid. */
  async getTimeZone(db: Db = this.prisma): Promise<string> {
    const settings = await db.business_settings.findFirst({
      select: { timezone: true },
    });
    return resolveTimeZone(settings?.timezone, this.logger);
  }

  /**
   * The admin's "online booking" switch. While it is off, customers can't
   * book (the admin still can). Never set counts as on.
   */
  async isOnlineBookingOpen(db: Db = this.prisma): Promise<boolean> {
    const settings = await db.business_settings.findFirst({
      select: { is_booking_enabled: true },
    });
    return settings?.is_booking_enabled !== false;
  }

  async upsert(dto: UpdateSettingsDto): Promise<business_settings> {
    const fields = {
      slot_interval_minutes: dto.slotIntervalMinutes,
      min_cancel_notice_minutes: dto.minCancelNoticeMinutes,
      timezone: dto.timezone,
      address: dto.address,
      google_maps_url: dto.googleMapsUrl,
      phone: dto.phone,
      is_booking_enabled: dto.isBookingEnabled,
      business_name: dto.businessName,
      instagram_url: dto.instagramUrl,
      facebook_url: dto.facebookUrl,
      logo_url: dto.logoUrl,
    };

    const existing = await this.prisma.business_settings.findFirst({
      select: { id: true },
    });

    if (existing) {
      return this.prisma.business_settings.update({
        where: { id: existing.id },
        data: { ...fields, updated_at: new Date() },
      });
    }

    return this.prisma.business_settings.create({
      data: {
        ...fields,
        slot_interval_minutes: dto.slotIntervalMinutes ?? 30,
        min_cancel_notice_minutes: dto.minCancelNoticeMinutes ?? 60,
        timezone: dto.timezone ?? DEFAULT_TIME_ZONE,
        is_booking_enabled: dto.isBookingEnabled ?? true,
      },
    });
  }
}

export function resolveTimeZone(
  timeZone: string | null | undefined,
  logger?: Logger,
): string {
  if (timeZone && isValidTimeZone(timeZone)) return timeZone;
  if (timeZone) {
    logger?.warn(`Invalid business timezone "${timeZone}", using default`);
  }
  return DEFAULT_TIME_ZONE;
}
