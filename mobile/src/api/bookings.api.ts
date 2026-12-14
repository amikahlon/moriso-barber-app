import { apiClient } from "./client";
import type { AdminCreateBookingDto, Booking, CreateBookingDto } from "../types";

interface RawBookingService {
  id?: string;
  name?: string;
  price?: number | string;
  duration_minutes?: number;
}

interface RawBookingUser {
  id?: string;
  full_name?: string;
  phone?: string;
  email?: string;
}

interface RawBooking {
  id?: string;
  customer_id?: string | null;
  guest_name?: string | null;
  guest_phone?: string | null;
  service_id?: string;
  booking_date?: string;
  start_time?: string;
  end_time?: string;
  status?: Booking["status"];
  notes?: string | null;
  service_price_snapshot?: number | string;
  service?: RawBookingService;
  services?: RawBookingService;
  users?: RawBookingUser;
  user?: RawBookingUser;
}

type RawBookingsResponse =
  | RawBooking[]
  | RawBooking
  | {
      bookings?: RawBookingsResponse;
      data?: RawBookingsResponse;
      items?: RawBookingsResponse;
      results?: RawBookingsResponse;
    }
  | null;

const isBookingStatus = (value: unknown): value is Booking["status"] =>
  value === "active" ||
  value === "completed" ||
  value === "cancelled_by_customer" ||
  value === "cancelled_by_admin";

const readString = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;

const extractTime = (raw: unknown): string => {
  if (typeof raw !== "string") return "";
  if (raw.includes("T")) return raw.split("T")[1].slice(0, 5);
  return raw.slice(0, 5);
};

const isRawBooking = (data: unknown): data is RawBooking =>
  !!data &&
  typeof data === "object" &&
  "id" in data &&
  "booking_date" in data &&
  "start_time" in data;

const normalizeBookingsResponse = (data: RawBookingsResponse): RawBooking[] => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (isRawBooking(data)) return [data];

  const nestedResponses = [data.bookings, data.data, data.items, data.results];

  for (const nestedResponse of nestedResponses) {
    const bookings = normalizeBookingsResponse(nestedResponse ?? null);
    if (bookings.length > 0) return bookings;
  }

  return [];
};

const mapBooking = (raw: RawBooking): Booking => {
  const service = raw.services ?? raw.service;
  const user = raw.users ?? raw.user;
  const priceSnapshot = Number(
    raw.service_price_snapshot ?? service?.price ?? 0,
  );

  return {
    id: readString(raw.id),
    customerId: readString(raw.customer_id),
    serviceId: readString(raw.service_id),
    bookingDate: readString(raw.booking_date),
    startTime: extractTime(raw.start_time),
    endTime: extractTime(raw.end_time),
    status: isBookingStatus(raw.status) ? raw.status : "active",
    notes: raw.notes ?? undefined,
    servicePriceSnapshot: Number.isFinite(priceSnapshot) ? priceSnapshot : 0,
    guestName: raw.guest_name ?? undefined,
    guestPhone: raw.guest_phone ?? undefined,
    service: service
      ? {
          id: readString(service.id),
          name: readString(service.name, "Service"),
          price: Number(service.price ?? priceSnapshot),
          durationMinutes: Number(service.duration_minutes ?? 0),
          sortOrder: 0,
          isActive: true,
        }
      : undefined,
    user: user
      ? {
          id: readString(user.id),
          fullName: readString(user.full_name),
          phone: readString(user.phone),
          email: readString(user.email),
        }
      : undefined,
  };
};

export const bookingsApi = {
  getMyBooking: async (): Promise<Booking[]> => {
    const { data } = await apiClient.get<RawBookingsResponse>("/bookings/my");
    return normalizeBookingsResponse(data).map(mapBooking);
  },

  getAllByDate: async (date: string): Promise<Booking[]> => {
    const { data } = await apiClient.get<RawBookingsResponse>(
      `/bookings/by-date?date=${encodeURIComponent(date)}`,
    );
    return normalizeBookingsResponse(data).map(mapBooking);
  },

  /** Admin: every booking (all statuses) from `from` to `to`, at most 62 days. */
  getRange: async (from: string, to: string): Promise<Booking[]> => {
    const { data } = await apiClient.get<RawBookingsResponse>("/bookings", { params: { from, to } });
    return normalizeBookingsResponse(data).map(mapBooking);
  },

  /** Admin: book for a registered customer or a guest. */
  createByAdmin: async (dto: AdminCreateBookingDto): Promise<Booking> => {
    const { data } = await apiClient.post<RawBooking>("/bookings/admin", dto);
    return mapBooking(data);
  },

  create: async (dto: CreateBookingDto): Promise<Booking> => {
    const { data } = await apiClient.post<RawBookingsResponse>(
      "/bookings",
      dto,
    );
    const [booking] = normalizeBookingsResponse(data);

    if (!booking) {
      throw new Error("BOOKING_RESPONSE_INVALID");
    }

    return mapBooking(booking);
  },

  cancel: async (bookingId: string): Promise<Booking> => {
    const { data } = await apiClient.patch<RawBooking>(
      `/bookings/${bookingId}/cancel`,
    );
    return mapBooking(data);
  },

  cancelByAdmin: async (bookingId: string): Promise<Booking> => {
    const { data } = await apiClient.patch<RawBooking>(
      `/bookings/${bookingId}/cancel-by-admin`,
    );
    return mapBooking(data);
  },
};
