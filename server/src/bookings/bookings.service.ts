import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BookingStatus,
  formatDateOnly,
  formatTimeOfDay,
  MAX_ACTIVE_BOOKINGS_PER_CUSTOMER,
  minutesToTimeColumn,
  parseTimeOfDay,
  Role,
  timeColumnToMinutes,
  toDateOnly,
  upcomingActiveBookings,
  zonedTimeToInstant,
  type CancelledBy,
} from '../common';
import { Prisma, type bookings, type users } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { lockForTransaction, PrismaService } from '../prisma/prisma.service';
import { SlotsService } from '../schedule/slots.service';
import { resolveTimeZone, SettingsService } from '../settings/settings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const ORDER_BY_DATE_AND_TIME: Prisma.bookingsOrderByWithRelationInput[] = [
  { booking_date: 'asc' },
  { start_time: 'asc' },
];

/** Fields needed to describe a booking in a notification. */
const WITH_CUSTOMER_AND_SERVICE = {
  users: { select: { id: true, full_name: true } },
  services: { select: { name: true } },
} as const;

type BookingWithDetails = Prisma.bookingsGetPayload<{
  include: typeof WITH_CUSTOMER_AND_SERVICE;
}>;

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly slots: SlotsService,
    private readonly notifications: NotificationsService,
  ) {}

  // ─── Queries ─────────────────────────────────────────────

  findAll(): Promise<bookings[]> {
    return this.prisma.bookings.findMany({
      orderBy: ORDER_BY_DATE_AND_TIME,
      include: {
        users: {
          select: { id: true, full_name: true, phone: true, email: true },
        },
        services: { select: { id: true, name: true, duration_minutes: true } },
      },
    });
  }

  findByDate(date: Date): Promise<bookings[]> {
    return this.prisma.bookings.findMany({
      where: { booking_date: date, status: BookingStatus.Active },
      orderBy: { start_time: 'asc' },
      include: {
        users: { select: { id: true, full_name: true, phone: true } },
        services: { select: { id: true, name: true, duration_minutes: true } },
      },
    });
  }

  /** The customer's bookings that haven't ended yet. */
  async findActiveByCustomer(customerId: string): Promise<bookings[]> {
    const timeZone = await this.settings.getTimeZone();
    return this.prisma.bookings.findMany({
      where: { customer_id: customerId, ...upcomingActiveBookings(timeZone) },
      orderBy: ORDER_BY_DATE_AND_TIME,
      include: { services: true, open_days: true },
    });
  }

  // ─── Create ──────────────────────────────────────────────

  /**
   * Books a slot for the customer, then notifies the admins.
   *
   * All checks and the insert run in one transaction holding two locks (the
   * customer and the day), so two simultaneous requests cannot grab the same
   * slot or push a customer past the booking limit. Locks are always taken in
   * the same order, so they cannot deadlock.
   */
  async create(customerId: string, dto: CreateBookingDto): Promise<bookings> {
    const bookingDate = toDateOnly(dto.date);
    const startMinutes = parseTimeOfDay(dto.startTime);

    const booking = await this.prisma.$transaction(
      async (tx) => {
        await lockForTransaction(tx, `booking:customer:${customerId}`);
        await lockForTransaction(
          tx,
          `booking:date:${formatDateOnly(bookingDate)}`,
        );

        // Only bookings that haven't ended count: past visits never block a
        // regular customer from booking again.
        const timeZone = await this.settings.getTimeZone(tx);
        const activeCount = await tx.bookings.count({
          where: {
            customer_id: customerId,
            ...upcomingActiveBookings(timeZone),
          },
        });
        if (activeCount >= MAX_ACTIVE_BOOKINGS_PER_CUSTOMER) {
          throw new ConflictException(
            `ניתן לקבוע עד ${MAX_ACTIVE_BOOKINGS_PER_CUSTOMER} תורים פעילים בלבד`,
          );
        }

        const service = await tx.services.findUnique({
          where: { id: dto.serviceId },
        });
        if (!service) throw new NotFoundException('שירות לא נמצא');
        if (!service.is_active) {
          throw new BadRequestException('השירות אינו פעיל');
        }

        const openDay = await tx.open_days.findUnique({
          where: { date: bookingDate },
          select: { id: true },
        });
        if (!openDay) {
          throw new BadRequestException('היום לא פתוח לקביעת תורים');
        }

        const slots = await this.slots.getSlots(
          bookingDate,
          service.duration_minutes,
          tx,
        );
        const isFree = slots.some(
          (slot) => slot.startTime === dto.startTime && slot.isAvailable,
        );
        if (!isFree) throw new ConflictException('השעה המבוקשת אינה פנויה');

        return tx.bookings.create({
          data: {
            customer_id: customerId,
            service_id: service.id,
            booking_date: bookingDate,
            start_time: minutesToTimeColumn(startMinutes),
            end_time: minutesToTimeColumn(
              startMinutes + service.duration_minutes,
            ),
            status: BookingStatus.Active,
            notes: dto.notes,
            service_price_snapshot: service.price,
            open_day_id: openDay.id,
          },
          include: {
            users: { select: { full_name: true } },
            services: { select: { name: true } },
          },
        });
      },
      { maxWait: 5_000, timeout: 15_000 },
    );

    void this.notifications.sendToAdmins(
      'תור חדש 📅',
      `${booking.users.full_name} קבע תור ל${booking.services.name} ב-${dto.startTime} (${formatHebrewDate(bookingDate)})`,
      { bookingId: booking.id },
    );

    return booking;
  }

  // ─── Cancel ──────────────────────────────────────────────

  /**
   * Customer cancellation. Must be the booking's owner (or an admin) and
   * respect the minimum notice from the business settings.
   * If an admin cancels someone else's booking this way, the customer is told.
   */
  async cancelByCustomer(bookingId: string, actor: users): Promise<bookings> {
    const booking = await this.findActiveOrThrow(bookingId);

    if (booking.customer_id !== actor.id && actor.role !== Role.Admin) {
      throw new ForbiddenException('אין לך הרשאה לבטל תור זה');
    }

    const settings = await this.settings.get();
    const minNoticeMinutes = settings.min_cancel_notice_minutes;
    const startsAt = zonedTimeToInstant(
      booking.booking_date,
      timeColumnToMinutes(booking.start_time),
      resolveTimeZone(settings.timezone),
    );
    const minutesUntilBooking = (startsAt.getTime() - Date.now()) / 60_000;

    if (minutesUntilBooking < minNoticeMinutes) {
      throw new BadRequestException(
        `לא ניתן לבטל פחות מ-${minNoticeMinutes} דקות לפני התור`,
      );
    }

    const cancelled = await this.markCancelled(bookingId, 'customer');

    void this.notifications.sendToAdmins(
      'ביטול תור ❌',
      `${booking.users.full_name} ביטל תור ל${booking.services.name}`,
      { bookingId: booking.id },
    );
    if (booking.customer_id !== actor.id) {
      this.notifyCustomerOfCancellation(booking);
    }

    return cancelled;
  }

  /** Cancellation by the shop. The customer gets a push notification. */
  async cancelByAdmin(bookingId: string): Promise<bookings> {
    const booking = await this.findActiveOrThrow(bookingId);
    const cancelled = await this.markCancelled(bookingId, 'admin');
    this.notifyCustomerOfCancellation(booking);
    return cancelled;
  }

  /** Fire-and-forget: a failed push must not fail the cancellation. */
  private notifyCustomerOfCancellation(booking: BookingWithDetails): void {
    const date = formatHebrewDate(booking.booking_date);
    const time = formatTimeOfDay(timeColumnToMinutes(booking.start_time));

    void this.notifications.sendToUser(
      booking.customer_id,
      'התור שלך בוטל',
      `התור שלך ל${booking.services.name} ב-${date} בשעה ${time} בוטל על ידי המספרה`,
      { bookingId: booking.id },
    );
  }

  private async findActiveOrThrow(
    bookingId: string,
  ): Promise<BookingWithDetails> {
    const booking = await this.prisma.bookings.findUnique({
      where: { id: bookingId },
      include: WITH_CUSTOMER_AND_SERVICE,
    });
    if (!booking) throw new NotFoundException('תור לא נמצא');
    if (booking.status !== BookingStatus.Active) {
      throw new BadRequestException('התור כבר בוטל');
    }
    return booking;
  }

  /** Only cancels a booking that is still active, so a double tap is safe. */
  private async markCancelled(
    bookingId: string,
    cancelledBy: CancelledBy,
  ): Promise<bookings> {
    try {
      return await this.prisma.bookings.update({
        where: { id: bookingId, status: BookingStatus.Active },
        data: {
          status:
            cancelledBy === 'customer'
              ? BookingStatus.CancelledByCustomer
              : BookingStatus.CancelledByAdmin,
          cancelled_by: cancelledBy,
          cancelled_at: new Date(),
          updated_at: new Date(),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new BadRequestException('התור כבר בוטל');
      }
      throw error;
    }
  }
}

/** Date-only value -> "1.5.2026", independent of the server's timezone. */
function formatHebrewDate(dateOnly: Date): string {
  return dateOnly.toLocaleDateString('he-IL', { timeZone: 'UTC' });
}
