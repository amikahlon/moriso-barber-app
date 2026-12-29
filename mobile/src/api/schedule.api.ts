import { apiClient } from "./client";
import type { TimeSlot } from "../types";
import { extractTime } from "./parse";

export interface CustomDayHour {
  id: string;
  openDayId: string;
  startTime: string;
  endTime: string;
}

export interface BlockedTimeRange {
  id: string;
  openDayId: string;
  startTime: string;
  endTime: string;
}

export interface OpenDay {
  id: string;
  date: string;
  customDayHours: CustomDayHour[];
  blockedTimeRanges: BlockedTimeRange[];
}

/** One working-hours range, as sent to the server. */
export interface HoursRange {
  startTime: string;
  endTime: string;
}

/** A booking a schedule change runs into, as the server lists it. */
export interface ConflictingBooking {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  startTime: string;
  customerName: string;
}

/** One day of the admin calendar (GET /schedule/calendar), open or closed. */
export interface CalendarDay {
  /** YYYY-MM-DD */
  date: string;
  /** 1 = Sunday ... 7 = Saturday */
  dayOfWeek: number;
  isPast: boolean;
  isOpen: boolean;
  openDayId: string | null;
  /** Where the working hours come from; null on a closed day. */
  hoursSource: "custom" | "default" | null;
  /** The hours customers can book in; empty on a closed day. */
  workingHours: HoursRange[];
  /** The weekday's usual hours, also on closed days (offered when opening one). */
  defaultHours: HoursRange[];
  customHours: (HoursRange & { id: string })[];
  blockedTimes: (HoursRange & { id: string })[];
  activeBookingsCount: number;
}

export interface DefaultHour {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface RawTimeRange {
  id: string;
  open_day_id: string;
  start_time: string;
  end_time: string;
  created_at: string;
}

interface RawOpenDay {
  id: string;
  date: string;
  created_at: string;
  custom_day_hours: RawTimeRange[];
  blocked_time_ranges: RawTimeRange[];
}

interface RawDefaultHour {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  created_at: string;
}

type RawSlot =
  | string
  | Partial<TimeSlot>
  | {
      start_time?: unknown;
      end_time?: unknown;
      is_available?: unknown;
    };

type RawSlotsResponse =
  | RawSlot[]
  | {
      slots?: RawSlot[];
      data?: RawSlot[];
      items?: RawSlot[];
      results?: RawSlot[];
    }
  | null;

const normalizeSlotsResponse = (data: RawSlotsResponse): TimeSlot[] => {
  const rawSlots = Array.isArray(data)
    ? data
    : data?.slots ?? data?.data ?? data?.items ?? data?.results ?? [];

  return rawSlots
    .map((slot) => {
      if (typeof slot === "string") {
        return {
          startTime: extractTime(slot),
          endTime: "",
          isAvailable: true,
        };
      }

      const rawSlot = slot as Partial<TimeSlot> & {
        start_time?: unknown;
        end_time?: unknown;
        is_available?: unknown;
      };
      const startTime = extractTime(rawSlot.startTime ?? rawSlot.start_time);
      const endTime = extractTime(rawSlot.endTime ?? rawSlot.end_time);

      if (!startTime) {
        return null;
      }

      return {
        startTime,
        endTime,
        isAvailable:
          typeof rawSlot.isAvailable === "boolean"
            ? rawSlot.isAvailable
            : rawSlot.is_available !== false,
      };
    })
    .filter((slot): slot is TimeSlot => !!slot);
};

const asArray = <T,>(value: T[] | null | undefined): T[] => (Array.isArray(value) ? value : []);

/**
 * The calendar's days with every list a list: the day view spreads and maps
 * them ([...day.workingHours, ...]), so a missing one would crash it.
 */
const normalizeCalendarDay = (day: CalendarDay): CalendarDay => ({
  ...day,
  workingHours: asArray(day.workingHours),
  defaultHours: asArray(day.defaultHours),
  blockedTimes: asArray(day.blockedTimes),
  activeBookingsCount: Number(day.activeBookingsCount) || 0,
});

const mapTimeRange = (raw: RawTimeRange): CustomDayHour => ({
  id: raw.id,
  openDayId: raw.open_day_id,
  startTime: extractTime(raw.start_time),
  endTime: extractTime(raw.end_time),
});

const mapOpenDay = (raw: RawOpenDay): OpenDay => ({
  id: raw.id,
  date: raw.date.split("T")[0],
  customDayHours: (raw.custom_day_hours ?? []).map(mapTimeRange),
  blockedTimeRanges: (raw.blocked_time_ranges ?? []).map(mapTimeRange),
});

const mapDefaultHour = (raw: RawDefaultHour): DefaultHour => ({
  id: raw.id,
  dayOfWeek: raw.day_of_week,
  startTime: extractTime(raw.start_time),
  endTime: extractTime(raw.end_time),
});

export const scheduleApi = {
  getOpenDays: async (): Promise<OpenDay[]> => {
    const { data } = await apiClient.get<RawOpenDay[]>("/schedule/open-days");
    return data.map(mapOpenDay);
  },

  /** Admin: every day from `from` to `to` (at most 62), open or closed. */
  getCalendar: async (from: string, to: string): Promise<CalendarDay[]> => {
    const { data } = await apiClient.get<CalendarDay[]>("/schedule/calendar", { params: { from, to } });
    return asArray(data).map(normalizeCalendarDay);
  },

  /** Opens a day with the weekday's usual hours, or with `hours` in the same step. */
  createOpenDay: async (date: string, hours?: HoursRange[]): Promise<OpenDay> => {
    const { data } = await apiClient.post<RawOpenDay>("/schedule/open-days", {
      date,
      ...(hours?.length ? { hours } : {}),
    });
    return mapOpenDay({
      ...data,
      custom_day_hours: [],
      blocked_time_ranges: [],
    });
  },

  /**
   * Replaces all of an open day's hours ([] = back to the usual hours). If
   * bookings would fall outside them the server answers 409 with the list
   * (read it with `conflictingBookingsOf`); resend with `confirmConflicts`.
   */
  replaceDayHours: async (
    openDayId: string,
    hours: HoursRange[],
    confirmConflicts = false,
  ): Promise<CalendarDay & { conflictingBookings: ConflictingBooking[] }> => {
    const { data } = await apiClient.put<CalendarDay & { conflictingBookings?: ConflictingBooking[] }>(
      `/schedule/open-days/${openDayId}/hours`,
      { hours, confirmConflicts },
    );
    return { ...normalizeCalendarDay(data), conflictingBookings: asArray(data.conflictingBookings) };
  },

  deleteOpenDay: async (id: string): Promise<void> => {
    await apiClient.delete(`/schedule/open-days/${id}`);
  },

  getDefaultHours: async (): Promise<DefaultHour[]> => {
    const { data } = await apiClient.get<RawDefaultHour[]>(
      "/schedule/default-hours",
    );
    return data.map(mapDefaultHour);
  },

  createDefaultHour: async (dto: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }): Promise<DefaultHour> => {
    const { data } = await apiClient.post<RawDefaultHour>(
      "/schedule/default-hours",
      dto,
    );
    return mapDefaultHour(data);
  },

  deleteDefaultHour: async (id: string): Promise<void> => {
    await apiClient.delete(`/schedule/default-hours/${id}`);
  },

  createCustomDayHour: async (dto: {
    openDayId: string;
    startTime: string;
    endTime: string;
  }): Promise<CustomDayHour> => {
    const { data } = await apiClient.post<RawTimeRange>(
      "/schedule/custom-day-hours",
      dto,
    );
    return mapTimeRange(data);
  },

  deleteCustomDayHour: async (id: string): Promise<void> => {
    await apiClient.delete(`/schedule/custom-day-hours/${id}`);
  },

  /** Blocks even over bookings; those come back in `conflictingBookings`. */
  createBlockedTime: async (dto: {
    openDayId: string;
    startTime: string;
    endTime: string;
  }): Promise<BlockedTimeRange & { conflictingBookings: ConflictingBooking[] }> => {
    const { data } = await apiClient.post<RawTimeRange & { conflictingBookings?: ConflictingBooking[] }>(
      "/schedule/blocked-times",
      dto,
    );
    return { ...mapTimeRange(data), conflictingBookings: data.conflictingBookings ?? [] };
  },

  deleteBlockedTime: async (id: string): Promise<void> => {
    await apiClient.delete(`/schedule/blocked-times/${id}`);
  },

  getSlots: async (
    date: string,
    serviceDuration: number,
  ): Promise<TimeSlot[]> => {
    const dateOnly = date.split("T")[0];
    const { data } = await apiClient.get<RawSlotsResponse>(
      `/schedule/slots?date=${encodeURIComponent(
        dateOnly,
      )}&serviceDuration=${encodeURIComponent(serviceDuration)}`,
    );
    return normalizeSlotsResponse(data);
  },
};
