import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  bookingCustomerName,
  BookingStatus,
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
  type DateRange,
} from '../common';
import { Prisma, type bookings, type users } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import {
  lockDay,
  lockForTransaction,
  PrismaService,
  TRANSACTION_OPTIONS,
  type Db,
} from '../prisma/prisma.service';
import { SlotsService } from '../schedule/slots.service';
import { resolveTimeZone, SettingsService } from '../settings/settings.service';
import {
  ADMIN_BOOKING_STEP_MINUTES,
  AdminCreateBookingDto,
  STEP_MESSAGE,
} from './dto/admin-create-booking.dto';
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

/** Who a booking is for. */
type BookingCustomer =
  | { kind: 'registered'; id: string }
  | { kind: 'guest'; name: string; phone: string | null };

/**
 * Who is making the booking. Only a customer's own booking is subject to the
 * online-booking switch and the per-customer limit; the admin's is not.
 */
type BookedBy = 'customer' | 'admin';

interface BookingRequest {
  customer: BookingCustomer;
  slot: CreateBookingDto;
  bookedBy: BookedBy;
  /** Admin only: this booking's length instead of the service's. */
  durationMinutes?: number;
}

export const ONLINE_BOOKING_CLOSED_MESSAGE =
  'קביעת תורים באפליקציה סגורה כרגע. לתיאום תור אפשר לפנות למספרה';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly slots: SlotsService,
    private readonly notifications: NotificationsService,
  ) {}

  // ─── Queries ─────────────────────────────────────────────

  /** All bookings (any status), or only those inside `range` when given. */
  findAll(range: DateRange | null = null): Promise<bookings[]> {
    return this.prisma.bookings.findMany({
      where: range
        ? { booking_date: { gte: range.from, lte: range.to } }
        : undefined,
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

  /** A customer books for themselves. The admins are notified. */
  async create(customerId: string, dto: CreateBookingDto): Promise<bookings> {
    const booking = await this.book({
      customer: { kind: 'registered', id: customerId },
      slot: dto,
      bookedBy: 'customer',
    });

    void this.notifications.sendToAdmins(
      'תור חדש 📅',
      `${bookingCustomerName(booking)} קבע תור ל${booking.services.name} ב-${dto.startTime} (${formatHebrewDate(booking.booking_date)})`,
      { bookingId: booking.id },
    );

    return booking;
  }

  /**
   * The admin books for a registered customer (who gets a push notification)
   * or for a guest without an account (a typed name, optional phone).
   * The admin may start at any 5-minute mark and set a custom length
   * (`durationMinutes`); the booking must still fit in working hours and
   * overlap no block or booking. No per-customer limit.
   */
  async createByAdmin(dto: AdminCreateBookingDto): Promise<bookings> {
    if (parseTimeOfDay(dto.startTime) % ADMIN_BOOKING_STEP_MINUTES !== 0) {
      throw new BadRequestException(`שעת ההתחלה חייבת להיות ${STEP_MESSAGE}`);
    }
    const customer = toBookingCustomer(dto);
    const booking = await this.book({
      customer,
      slot: dto,
      bookedBy: 'admin',
      durationMinutes: dto.durationMinutes,
    });

    if (customer.kind === 'registered') {
      const date = formatHebrewDate(booking.booking_date);
      void this.notifications.sendToUser(
        customer.id,
        'נקבע לך תור 📅',
        `נקבע לך תור ל${booking.services.name} ב-${date} בשעה ${dto.startTime}`,
        { bookingId: booking.id },
      );
    }

    return booking;
  }

  /**
   * Checks the slot and saves the booking. A customer's own booking is
   * refused (403) while online booking is switched off.
   *
   * All checks and the insert run in one transaction holding locks on the
   * customer (registered only) and the day (see `lockDay`), so two
   * simultaneous requests cannot grab the same slot or push a customer past
   * the limit, and a schedule change cannot slip in between the check and
   * the insert. Locks are always taken in the same order, so they cannot
   * deadlock.
   */
  private async book({
    customer,
    slot,
    bookedBy,
    durationMinutes,
  }: BookingRequest) {
    const bookingDate = toDateOnly(slot.date);
    const startMinutes = parseTimeOfDay(slot.startTime);

    return this.prisma.$transaction(async (tx) => {
      if (
        bookedBy === 'customer' &&
        !(await this.settings.isOnlineBookingOpen(tx))
      ) {
        throw new ForbiddenException(ONLINE_BOOKING_CLOSED_MESSAGE);
      }

      if (customer.kind === 'registered') {
        await lockForTransaction(tx, `booking:customer:${customer.id}`);
      }
      await lockDay(tx, bookingDate);

      if (customer.kind === 'registered') {
        await this.assertCustomerCanBook(
          tx,
          customer.id,
          bookedBy === 'customer',
        );
      }

      const service = await tx.services.findUnique({
        where: { id: slot.serviceId },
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

      const range = {
        start: startMinutes,
        end: startMinutes + (durationMinutes ?? service.duration_minutes),
      };
      if (bookedBy === 'customer') {
        // Customers book only the times they were offered (the slot grid).
        const slots = await this.slots.getSlots(
          bookingDate,
          service.duration_minutes,
          tx,
        );
        const isOffered = slots.some(
          (s) => s.startTime === slot.startTime && s.isAvailable,
        );
        if (!isOffered) {
          throw new ConflictException('השעה המבוקשת אינה פנויה');
        }
      } else if (!(await this.slots.isRangeFree(bookingDate, range, tx))) {
        throw new ConflictException(
          'הזמן המבוקש אינו פנוי — הוא מחוץ לשעות העבודה, חסום, תפוס או שכבר עבר',
        );
      }

      return tx.bookings.create({
        data: {
          ...customerColumns(customer),
          service_id: service.id,
          booking_date: bookingDate,
          start_time: minutesToTimeColumn(range.start),
          end_time: minutesToTimeColumn(range.end),
          status: BookingStatus.Active,
          notes: slot.notes,
          service_price_snapshot: service.price,
          open_day_id: openDay.id,
        },
        include: {
          users: { select: { full_name: true } },
          services: { select: { name: true } },
        },
      });
    }, TRANSACTION_OPTIONS);
  }

  /**
   * The customer must exist. With the limit on, they may hold only a few
   * bookings that haven't ended yet: past visits never block a regular.
   */
  private async assertCustomerCanBook(
    tx: Db,
    customerId: string,
    enforceLimit: boolean,
  ): Promise<void> {
    const exists = await tx.users.findUnique({
      where: { id: customerId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('משתמש לא נמצא');
    if (!enforceLimit) return;

    const timeZone = await this.settings.getTimeZone(tx);
    const upcomingCount = await tx.bookings.count({
      where: { customer_id: customerId, ...upcomingActiveBookings(timeZone) },
    });
    if (upcomingCount >= MAX_ACTIVE_BOOKINGS_PER_CUSTOMER) {
      throw new ConflictException(
        `ניתן לקבוע עד ${MAX_ACTIVE_BOOKINGS_PER_CUSTOMER} תורים פעילים בלבד`,
      );
    }
  }

  // ─── Cancel ──────────────────────────────────────────────

  /**
   * Customer cancellation. Must be the booking's owner (or an admin) and
   * respect the minimum notice from the business settings.
   * If an admin cancels someone else's booking this way, the customer is told.
   * Guest bookings have no owner, so only an admin can cancel them.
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
      `${bookingCustomerName(booking)} ביטל תור ל${booking.services.name}`,
      { bookingId: booking.id },
    );
    if (booking.customer_id !== actor.id) {
      this.notifyCustomerOfCancellation(booking);
    }

    return cancelled;
  }

  /** Cancellation by the shop. A registered customer gets a push notification. */
  async cancelByAdmin(bookingId: string): Promise<bookings> {
    const booking = await this.findActiveOrThrow(bookingId);
    const cancelled = await this.markCancelled(bookingId, 'admin');
    this.notifyCustomerOfCancellation(booking);
    return cancelled;
  }

  /** Fire-and-forget: a failed push must not fail the cancellation. */
  private notifyCustomerOfCancellation(booking: BookingWithDetails): void {
    if (!booking.customer_id) return; // guests have no app to notify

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

// ─── Helpers ─────────────────────────────────────────────────

/** Exactly one of a registered customer or a guest name must be given. */
function toBookingCustomer(dto: AdminCreateBookingDto): BookingCustomer {
  if (dto.customerId && dto.guestName) {
    throw new BadRequestException(
      'יש לבחור לקוח רשום או להזין שם לקוח מזדמן — לא את שניהם',
    );
  }
  if (dto.customerId) {
    if (dto.guestPhone) {
      throw new BadRequestException('טלפון אפשר להזין רק ללקוח מזדמן');
    }
    return { kind: 'registered', id: dto.customerId };
  }
  if (dto.guestName) {
    return {
      kind: 'guest',
      name: dto.guestName,
      phone: dto.guestPhone ?? null,
    };
  }
  throw new BadRequestException('יש לבחור לקוח רשום או להזין שם לקוח מזדמן');
}

/** The booking columns that say who the booking is for. */
function customerColumns(customer: BookingCustomer) {
  return customer.kind === 'registered'
    ? { customer_id: customer.id, guest_name: null, guest_phone: null }
    : {
        customer_id: null,
        guest_name: customer.name,
        guest_phone: customer.phone,
      };
}

/** Date-only value -> "1.5.2026", independent of the server's timezone. */
function formatHebrewDate(dateOnly: Date): string {
  return dateOnly.toLocaleDateString('he-IL', { timeZone: 'UTC' });
}
