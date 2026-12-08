import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  addDays,
  BIRTHDAY_GREETING_HOUR,
  BookingStatus,
  DEFAULT_TIME_ZONE,
  nowInTimeZone,
  Role,
  timeColumnToMinutes,
  zonedTimeToInstant,
} from '../common';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { NotificationsService } from './notifications.service';

const MS_PER_MINUTE = 60_000;
const REMINDER_CHECK_EVERY_MINUTES = 5;
const REMINDER_LEAD_MINUTES = 60;

/**
 * Scheduled push notifications.
 * Note: if the server ever runs as several instances, each one runs these jobs.
 */
@Injectable()
export class NotificationsCron {
  private readonly logger = new Logger(NotificationsCron.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Every 5 minutes: remind customers whose booking starts in about an hour.
   *
   * Each run covers the 5-minute window starting exactly 60 minutes after the
   * run's slot, so consecutive runs never overlap and every booking gets
   * exactly one reminder.
   */
  @Cron(`0 */${REMINDER_CHECK_EVERY_MINUTES} * * * *`, {
    name: 'booking-reminders',
    timeZone: DEFAULT_TIME_ZONE,
  })
  async sendBookingReminders(): Promise<void> {
    try {
      const windowMs = REMINDER_CHECK_EVERY_MINUTES * MS_PER_MINUTE;
      const runSlot = Math.floor(Date.now() / windowMs) * windowMs;
      const windowStart = runSlot + REMINDER_LEAD_MINUTES * MS_PER_MINUTE;
      const windowEnd = windowStart + windowMs;

      const timeZone = await this.settings.getTimeZone();
      const today = nowInTimeZone(timeZone).date;

      // The window can cross midnight, so look at today and tomorrow.
      // Guest bookings (no account) have nobody to notify.
      const candidates = await this.prisma.bookings.findMany({
        where: {
          status: BookingStatus.Active,
          customer_id: { not: null },
          booking_date: { gte: today, lte: addDays(today, 1) },
        },
        include: { services: { select: { name: true } } },
      });

      const dueNow = candidates.filter((booking) => {
        const startsAt = zonedTimeToInstant(
          booking.booking_date,
          timeColumnToMinutes(booking.start_time),
          timeZone,
        ).getTime();
        return startsAt >= windowStart && startsAt < windowEnd;
      });

      for (const booking of dueNow) {
        if (!booking.customer_id) continue;
        await this.notifications.sendToUser(
          booking.customer_id,
          'תזכורת תור 🕐',
          `יש לך תור ל${booking.services.name} בעוד שעה`,
          { bookingId: booking.id },
        );
      }

      if (dueNow.length > 0) {
        this.logger.log(`Sent ${dueNow.length} booking reminder(s)`);
      }
    } catch (error) {
      this.logger.error('Booking reminders failed', (error as Error).stack);
    }
  }

  /** Every day at 10:00 in the morning (Israel time): birthday greetings. */
  @Cron(`0 0 ${BIRTHDAY_GREETING_HOUR} * * *`, {
    name: 'birthday-greetings',
    timeZone: DEFAULT_TIME_ZONE,
  })
  async sendBirthdayGreetings(): Promise<void> {
    try {
      const today = nowInTimeZone(await this.settings.getTimeZone()).date;

      const customers = await this.prisma.users.findMany({
        where: { role: Role.Customer, birth_date: { not: null } },
        select: { id: true, full_name: true, birth_date: true },
      });

      const birthdayCustomers = customers.filter(
        ({ birth_date }) =>
          birth_date!.getUTCMonth() === today.getUTCMonth() &&
          birth_date!.getUTCDate() === today.getUTCDate(),
      );

      for (const customer of birthdayCustomers) {
        await this.notifications.sendToUser(
          customer.id,
          ' יום הולדת שמח!',
          `${customer.full_name}, המספרה מאחלת לך יום הולדת שמח!`,
        );
      }

      this.logger.log(`Sent ${birthdayCustomers.length} birthday greeting(s)`);
    } catch (error) {
      this.logger.error('Birthday greetings failed', (error as Error).stack);
    }
  }
}
