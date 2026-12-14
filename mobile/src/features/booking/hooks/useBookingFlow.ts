import { useCallback, useEffect, useMemo, useState } from "react";

import { haptics } from "../../../theme";
import { bookingErrorMessage, isPastTime, type HomeService } from "../../home/model";
import { freeTimes, fullDateLabel, toDayOption, type DayOption } from "../model";
import { useActiveServices } from "./useActiveServices";
import { useAvailableSlots } from "./useAvailableSlots";
import { useCreateBooking } from "./useCreateBooking";
import { useOpenDays } from "./useOpenDays";

/** What the confirmation shows once the booking is made. */
export interface ConfirmedBooking {
  service: HomeService;
  dateLabel: string;
  time: string;
}

/** The picked time is gone: someone booked it first, or the clock passed it. */
export interface LostTime {
  time: string;
  reason: "taken" | "past";
}

/**
 * The booking screen's state and actions: service, day, time and a note, then
 * one submit. The day defaults to the first open day so times show at once;
 * changing the service or day clears the time, which may no longer fit.
 *
 * Times refresh every 15 seconds. If the picked time drops out of a fresh
 * list (or the server answers 409 on submit) the time is cleared and `lost`
 * says why, so the screen can explain it beside the times instead of the
 * summary quietly going stale or the button going grey without a word.
 */
export function useBookingFlow() {
  const servicesQuery = useActiveServices();
  const openDaysQuery = useOpenDays();
  const createBooking = useCreateBooking();

  const [serviceId, setServiceId] = useState<string>();
  const [pickedDate, setPickedDate] = useState<string>();
  const [time, setTime] = useState<string>();
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lost, setLost] = useState<LostTime | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  const service = servicesQuery.services.find((s) => s.id === serviceId);

  const days = useMemo<DayOption[]>(
    () => (openDaysQuery.data ?? []).map((day) => toDayOption(day.date)),
    [openDaysQuery.data],
  );
  const date = days.some((d) => d.date === pickedDate) ? pickedDate : days[0]?.date;

  const slotsQuery = useAvailableSlots({ date: date ?? null, durationMinutes: service?.durationMinutes ?? null });
  const times = useMemo(
    () => (date && slotsQuery.data ? freeTimes(date, slotsQuery.data) : []),
    [date, slotsQuery.data],
  );

  const loseTime = useCallback((gone: string, day: string) => {
    haptics.error();
    setLost({ time: gone, reason: isPastTime(day, gone) ? "past" : "taken" });
    setTime(undefined);
    setError(null);
  }, []);

  // A fresh list without the picked time: it is gone. Skipped mid-fetch and
  // while booking (our own booking would remove it too).
  const slotsSettled = !!slotsQuery.data && !slotsQuery.isFetching;
  useEffect(() => {
    if (time && date && slotsSettled && !createBooking.isPending && !times.includes(time)) loseTime(time, date);
  }, [time, date, times, slotsSettled, createBooking.isPending, loseTime]);

  // Stable (setters only), so the screen can use it in effects.
  const selectService = useCallback((id: string) => {
    setServiceId(id);
    setTime(undefined);
    setError(null);
    setLost(null);
  }, []);

  const selectDate = (next: string) => {
    setPickedDate(next);
    setTime(undefined);
    setError(null);
    setLost(null);
  };

  const selectTime = (next: string) => {
    setTime(next);
    setError(null);
    setLost(null);
  };

  const submit = async () => {
    if (!service || !date || !time || createBooking.isPending) return;
    if (isPastTime(date, time)) {
      loseTime(time, date);
      void slotsQuery.refetch();
      return;
    }

    haptics.confirm();
    setError(null);
    try {
      await createBooking.mutateAsync({ serviceId: service.id, date, startTime: time, notes: notes.trim() || undefined });
      haptics.success();
      setConfirmed({ service, dateLabel: fullDateLabel(date), time });
      setTime(undefined);
      setNotes("");
    } catch (caught) {
      if ((caught as { response?: { status?: number } }).response?.status === 409) {
        loseTime(time, date);
      } else {
        haptics.error();
        setError(bookingErrorMessage(caught));
      }
      void slotsQuery.refetch();
    }
  };

  /** Back to an empty form (after the confirmation, or on leaving the tab). */
  const reset = useCallback(() => {
    setServiceId(undefined);
    setPickedDate(undefined);
    setTime(undefined);
    setNotes("");
    setError(null);
    setLost(null);
    setConfirmed(null);
  }, []);

  return {
    services: servicesQuery,
    days: { items: days, isLoading: openDaysQuery.isLoading, isError: openDaysQuery.isError, refetch: openDaysQuery.refetch },
    times: {
      items: times,
      isLoading: !!service && !!date && slotsQuery.isLoading,
      isError: slotsQuery.isError,
      refetch: slotsQuery.refetch,
    },
    service,
    date,
    dateLabel: date ? fullDateLabel(date) : undefined,
    time,
    notes,
    setNotes,
    selectService,
    selectDate,
    selectTime,
    submit,
    submitting: createBooking.isPending,
    error,
    lost,
    confirmed,
    reset,
  };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
