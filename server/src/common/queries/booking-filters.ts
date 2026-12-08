import type { Prisma } from '../../generated/prisma/client';
import { BookingStatus } from '../constants';
import { minutesToTimeColumn, nowInTimeZone } from '../time/time.utils';

/**
 * Prisma filter: active bookings that have not ended yet (business timezone).
 *
 * A booking whose time has passed keeps the status "active" in the database
 * (there is no "completed" status), so anything that means "upcoming" — the
 * per-customer limit, "my bookings", schedule conflicts — must use this filter
 * instead of the status alone.
 *
 * A booking counts until its END time, the same rule the mobile app uses.
 * Can be combined with other conditions: `{ customer_id, ...upcomingActiveBookings(tz) }`.
 */
export function upcomingActiveBookings(
  timeZone: string,
  now: Date = new Date(),
): Prisma.bookingsWhereInput {
  const { date: today, minutes } = nowInTimeZone(timeZone, now);

  return {
    status: BookingStatus.Active,
    OR: [
      { booking_date: { gt: today } },
      { booking_date: today, end_time: { gt: minutesToTimeColumn(minutes) } },
    ],
  };
}
