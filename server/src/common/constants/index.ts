/** Values stored in `users.role`. */
export const Role = {
  Admin: 'admin',
  Customer: 'customer',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/** Values stored in `bookings.status`. */
export const BookingStatus = {
  Active: 'active',
  CancelledByCustomer: 'cancelled_by_customer',
  CancelledByAdmin: 'cancelled_by_admin',
} as const;

/** Who cancelled a booking. Stored in `bookings.cancelled_by`. */
export type CancelledBy = 'customer' | 'admin';

/**
 * The business runs in Israel. Used for cron schedules, which need a fixed
 * zone, and as the fallback when `business_settings.timezone` is empty.
 */
export const DEFAULT_TIME_ZONE = 'Asia/Jerusalem';

export const MAX_ACTIVE_BOOKINGS_PER_CUSTOMER = 5;

/** Longest accepted full name (registration and profile updates). */
export const FULL_NAME_MAX_LENGTH = 100;

/** Birthday greetings go out at this hour (business timezone). */
export const BIRTHDAY_GREETING_HOUR = 10;

/** Longest date range (inclusive, in days) a calendar/range query may ask for. */
export const MAX_DATE_RANGE_DAYS = 62;

/** Punches that fill a punch card. A full card earns a free haircut. */
export const PUNCH_CARD_SIZE = 10;

/** Values stored in `punch_card_events.type`. */
export const PunchCardEventType = {
  Punch: 'punch',
  Redeem: 'redeem',
} as const;
export type PunchCardEventType =
  (typeof PunchCardEventType)[keyof typeof PunchCardEventType];
