import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BookingStatus,
  PUNCH_CARD_SIZE,
  PunchCardEventType,
  Role,
} from '../common';
import type { punch_card_events } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import {
  lockForTransaction,
  PrismaService,
  TRANSACTION_OPTIONS,
  type Db,
} from '../prisma/prisma.service';
import type {
  PunchCardDto,
  PunchCardEventDto,
  PunchCardWithHistoryDto,
} from './dto/punch-card.dto';
import type { PunchDto } from './dto/punch.dto';

/** How many past events the admin sees with a card. */
const HISTORY_LIMIT = 50;

/**
 * Computes the new punch count from the current one, inside the card's
 * transaction. Throws to refuse the change.
 */
type CardChange = (tx: Db, punches: number) => Promise<number>;

/**
 * Punch cards: after a haircut the admin punches the customer's card by
 * hand. A full card (PUNCH_CARD_SIZE) means the next haircut is free; it
 * stays full until the admin redeems it, which resets it to 0.
 *
 * `users.punch_count` holds the current count; `punch_card_events` keeps
 * every punch and redemption, so a mistake can be undone and the history
 * explained. Both change together, in one transaction.
 */
@Injectable()
export class PunchCardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  // ─── Reading ─────────────────────────────────────────────

  /** The card of a user already loaded (e.g. the signed-in customer). */
  toCard(user: { id: string; punch_count: number }): PunchCardDto {
    const punches = Math.min(user.punch_count, PUNCH_CARD_SIZE);
    return {
      userId: user.id,
      punches,
      size: PUNCH_CARD_SIZE,
      remaining: PUNCH_CARD_SIZE - punches,
      isRewardReady: punches >= PUNCH_CARD_SIZE,
    };
  }

  async findWithHistory(userId: string): Promise<PunchCardWithHistoryDto> {
    const customer = await this.findCustomer(this.prisma, userId);
    const events = await this.prisma.punch_card_events.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
      take: HISTORY_LIMIT,
    });

    return { ...this.toCard(customer), history: events.map(toEventView) };
  }

  // ─── Admin actions ───────────────────────────────────────

  /**
   * Adds one punch. Refused while the card is full (redeem it first).
   * The punch that fills the card tells the customer the next haircut is free.
   */
  async punch(
    userId: string,
    adminId: string,
    dto: PunchDto,
  ): Promise<PunchCardDto> {
    const card = await this.change(userId, async (tx, punches) => {
      if (punches >= PUNCH_CARD_SIZE) {
        throw new ConflictException(
          'הכרטיסייה מלאה. יש לממש את התספורת החינמית לפני ניקוב חדש',
        );
      }
      if (dto.bookingId) {
        await this.assertBookingCanBePunched(tx, userId, dto.bookingId);
      }

      await this.record(tx, {
        userId,
        adminId,
        type: PunchCardEventType.Punch,
        bookingId: dto.bookingId,
      });
      return punches + 1;
    });

    if (card.isRewardReady) this.notifyRewardReady(userId);
    return card;
  }

  /** Gives the free haircut: only a full card, and it goes back to 0. */
  redeem(userId: string, adminId: string): Promise<PunchCardDto> {
    return this.change(userId, async (tx, punches) => {
      if (punches < PUNCH_CARD_SIZE) {
        throw new BadRequestException(
          `אפשר לממש רק כרטיסייה מלאה (${punches} מתוך ${PUNCH_CARD_SIZE} ניקובים)`,
        );
      }

      await this.record(tx, {
        userId,
        adminId,
        type: PunchCardEventType.Redeem,
      });
      return 0;
    });
  }

  /**
   * Undoes the latest action still in effect: a punch comes off, a
   * redemption puts the full card back. Calling it again goes one step
   * further back. The event is marked, not deleted, so the history stays.
   */
  undoLast(userId: string): Promise<PunchCardDto> {
    return this.change(userId, async (tx, punches) => {
      const last = await tx.punch_card_events.findFirst({
        where: { user_id: userId, undone_at: null },
        orderBy: { created_at: 'desc' },
      });
      if (!last) throw new BadRequestException('אין פעולה לביטול');

      await tx.punch_card_events.update({
        where: { id: last.id },
        data: { undone_at: new Date() },
      });
      return last.type === PunchCardEventType.Redeem
        ? PUNCH_CARD_SIZE
        : Math.max(0, punches - 1);
    });
  }

  // ─── Helpers ─────────────────────────────────────────────

  /**
   * Runs one change to a customer's card and saves the new count, in a
   * transaction holding a lock on that card: two quick taps on the admin's
   * phone are applied one after the other, never both on the same count.
   */
  private async change(
    userId: string,
    apply: CardChange,
  ): Promise<PunchCardDto> {
    const punches = await this.prisma.$transaction(async (tx) => {
      await lockForTransaction(tx, `punch-card:${userId}`);
      const customer = await this.findCustomer(tx, userId);

      const next = await apply(tx, customer.punch_count);
      await tx.users.update({
        where: { id: userId },
        data: { punch_count: next },
      });
      return next;
    }, TRANSACTION_OPTIONS);

    return this.toCard({ id: userId, punch_count: punches });
  }

  /** Only customers have a punch card. */
  private async findCustomer(db: Db, userId: string) {
    const user = await db.users.findUnique({
      where: { id: userId },
      select: { id: true, role: true, punch_count: true },
    });
    if (!user) throw new NotFoundException('משתמש לא נמצא');
    if (user.role !== Role.Customer) {
      throw new BadRequestException('כרטיסיית ניקובים קיימת רק ללקוחות');
    }
    return user;
  }

  /**
   * A punch may name the haircut it was for: a booking of this customer,
   * not cancelled, and not punched already (an undone punch doesn't count).
   * The database enforces "once per booking" too (003_punch_cards.sql).
   */
  private async assertBookingCanBePunched(
    tx: Db,
    userId: string,
    bookingId: string,
  ): Promise<void> {
    const booking = await tx.bookings.findUnique({
      where: { id: bookingId },
      select: { customer_id: true, status: true },
    });
    if (!booking) throw new NotFoundException('תור לא נמצא');
    if (booking.customer_id !== userId) {
      throw new BadRequestException('התור שייך ללקוח אחר');
    }
    if (booking.status !== BookingStatus.Active) {
      throw new BadRequestException('התור בוטל');
    }

    const alreadyPunched = await tx.punch_card_events.findFirst({
      where: {
        booking_id: bookingId,
        type: PunchCardEventType.Punch,
        undone_at: null,
      },
      select: { id: true },
    });
    if (alreadyPunched) throw new ConflictException('התור הזה כבר נוקב');
  }

  /**
   * Saves one event. The time is taken here, after the card's lock, so the
   * events of one card are always in the order they were applied (undo
   * relies on that).
   */
  private async record(
    tx: Db,
    event: {
      userId: string;
      adminId: string;
      type: PunchCardEventType;
      bookingId?: string;
    },
  ): Promise<void> {
    await tx.punch_card_events.create({
      data: {
        user_id: event.userId,
        created_by: event.adminId,
        type: event.type,
        booking_id: event.bookingId ?? null,
        created_at: new Date(),
      },
    });
  }

  /** Fire-and-forget: a failed push must not fail the punch. */
  private notifyRewardReady(userId: string): void {
    void this.notifications.sendToUser(
      userId,
      'הכרטיסייה מלאה ✂️',
      `צברת ${PUNCH_CARD_SIZE} ניקובים. התספורת הבאה שלך עלינו!`,
      { type: 'punch_card_full' },
    );
  }
}

function toEventView(event: punch_card_events): PunchCardEventDto {
  return {
    id: event.id,
    type: event.type as PunchCardEventType,
    bookingId: event.booking_id,
    createdAt: event.created_at,
    undoneAt: event.undone_at,
  };
}
