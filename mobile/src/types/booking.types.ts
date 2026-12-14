export interface Service {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
  description?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface BookingUser {
  id: string;
  fullName: string;
  phone: string;
  email: string;
}

export interface Booking {
  id: string;
  /** Empty for a guest booked by the admin (no account). */
  customerId: string;
  serviceId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status:
    | "active"
    | "completed"
    | "cancelled_by_customer"
    | "cancelled_by_admin";
  notes?: string;
  servicePriceSnapshot: number;
  /** A walk-in or phone customer the admin booked without an account. */
  guestName?: string;
  guestPhone?: string;
  user?: BookingUser;
  service?: Service;
}

export interface CreateBookingDto {
  serviceId: string;
  date: string;
  startTime: string;
  notes?: string;
}

/**
 * The admin books for exactly one of a registered customer (`customerId`) or
 * a guest (`guestName`, optional `guestPhone`). The start may be any 5-minute
 * mark and `durationMinutes` may shorten or lengthen this one booking (the
 * price stays the service's).
 */
export type AdminCreateBookingDto = CreateBookingDto & { durationMinutes?: number } & (
    | { customerId: string; guestName?: never; guestPhone?: never }
    | { customerId?: never; guestName: string; guestPhone?: string }
  );
