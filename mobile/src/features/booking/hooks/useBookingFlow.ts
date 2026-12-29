import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { httpStatusOf, isNetworkError } from "../../../api";
import { haptics } from "../../../theme";
import { bookingErrorMessage, isPastTime, isTimeTaken, type HomeService } from "../../home/model";
import { useShopTimeZone } from "../../settings/hooks";
import { freeTimes, fullDateLabel, toDayOption, type DayOption } from "../model";
import { useActiveServices } from "./useActiveServices";
import { useAvailableSlots } from "./useAvailableSlots";
import { useCreateBooking } from "./useCreateBooking";
import { useOpenDays } from "./useOpenDays";
import { useOwnBookingCheck, type OwnBookingCheck } from "./useOwnBookingCheck";
import { bookingQueryKeys } from "../constants/queryKeys";
import { normalizeDateKey, parseDateKey } from "../../../utils/calendar";

/** The request may have been saved without our hearing back, and we could not check. */
const UNCONFIRMED_MESSAGE = "החיבור נקטע ולא קיבלנו אישור. בדוק במסך התורים שלי לפני שתנסה שוב.";
/** No answer, but the server's list says it was not saved. */
const NOT_SAVED_MESSAGE = "התור לא נקבע. נסה שוב.";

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
 * The booking screen's state and actions, one step at a time: the service,
 * then a day, then a time, then a note and one submit. Nothing is preselected
 * past the service, so each step asks for one choice; changing the service or
 * day clears the time, which may no longer fit.
 *
 * Today is offered only while it still has a free time for the chosen service
 * (the open-days list says which days are open, not what is left in them).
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
  const checkOwnBooking = useOwnBookingCheck();
  const queryClient = useQueryClient();
  const timeZone = useShopTimeZone();

  const [serviceId, setServiceId] = useState<string>();
  const [pickedDate, setPickedDate] = useState<string>();
  const [time, setTime] = useState<string>();
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lost, setLost] = useState<LostTime | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);
  /** Asking the server whether an unanswered request went through. */
  const [verifying, setVerifying] = useState(false);
  const submitting = createBooking.isPending || verifying;
  /**
   * Set the moment a booking starts. State alone would let a fast double tap
   * through: both taps run before React re-renders with isPending.
   */
  const inFlight = useRef(false);

  const service = servicesQuery.services.find((s) => s.id === serviceId);

  // Today's free times for this service: when none are left (all taken, or
  // the hours have passed) today drops out of the calendar. Shares its cache
  // with the times query below once today is the picked day.
  const todayKey = normalizeDateKey(new Date());
  const todayOpen = !!openDaysQuery.data?.some((day) => normalizeDateKey(parseDateKey(day.date)) === todayKey);
  const todayQuery = useAvailableSlots({
    date: todayOpen ? todayKey : null,
    durationMinutes: service?.durationMinutes ?? null,
  });
  const todayFull = todayQuery.data ? freeTimes(todayKey, todayQuery.data, new Date(), timeZone).length === 0 : false;
  // Kept while it is the picked day, so a time lost there is explained in
  // place ("taken", "the day is full, next day") rather than vanishing.
  const hideToday = todayFull && pickedDate !== todayKey;

  const days = useMemo<DayOption[]>(
    () =>
      (openDaysQuery.data ?? [])
        .map((day) => toDayOption(day.date))
        .filter((day) => !(hideToday && day.date === todayKey)),
    [openDaysQuery.data, hideToday, todayKey],
  );
  const date = days.some((d) => d.date === pickedDate) ? pickedDate : undefined;

  const slotsQuery = useAvailableSlots({ date: date ?? null, durationMinutes: service?.durationMinutes ?? null });
  const times = useMemo(
    () => (date && slotsQuery.data ? freeTimes(date, slotsQuery.data, new Date(), timeZone) : []),
    [date, slotsQuery.data, timeZone],
  );

  const loseTime = (gone: string, day: string) => {
    setLost({ time: gone, reason: isPastTime(day, gone, new Date(), timeZone) ? "past" : "taken" });
    setTime(undefined);
    setError(null);
  };

  // A fresh list without the picked time: it is gone. Skipped mid-fetch and
  // while booking (our own booking would remove it too). Adjusted during
  // render (it clears `time`, so it runs once per lost time).
  const slotsSettled = !!slotsQuery.data && !slotsQuery.isFetching;
  if (time && date && slotsSettled && !submitting && !times.includes(time)) loseTime(time, date);

  // One error buzz per lost time, however it was lost.
  useEffect(() => {
    if (lost) haptics.error();
  }, [lost]);

  // Stable (setters only), so the screen can use it in effects.
  const selectService = useCallback((id: string) => {
    setServiceId(id);
    setTime(undefined);
    setError(null);
    setLost(null);
  }, []);

  /** Back to the service list, to pick another; the day stays if it was picked. */
  const changeService = useCallback(() => {
    setServiceId(undefined);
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
    if (!service || !date || !time || submitting || inFlight.current) return;
    if (isPastTime(date, time, new Date(), timeZone)) {
      loseTime(time, date);
      void slotsQuery.refetch();
      return;
    }
    inFlight.current = true;

    haptics.confirm();
    setError(null);
    const succeed = () => {
      haptics.success();
      setConfirmed({ service, dateLabel: fullDateLabel(date), time });
      setTime(undefined);
      setNotes("");
    };
    try {
      await createBooking.mutateAsync({ serviceId: service.id, date, startTime: time, notes: notes.trim() || undefined });
      succeed();
    } catch (caught) {
      const status = httpStatusOf(caught);
      const noAnswer = isNetworkError(caught) || (caught as Error | null)?.message === "BOOKING_RESPONSE_INVALID";
      // The request may have gone through (or a 409 may be our own earlier
      // try): ask the server before telling the customer it failed.
      let own: OwnBookingCheck = "missing";
      if (noAnswer || status === 409) {
        setVerifying(true);
        try {
          own = await checkOwnBooking({ serviceId: service.id, date, time });
        } finally {
          setVerifying(false);
        }
      }
      if (own === "found") {
        void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.allSlots });
        void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.openDays });
        succeed();
        return;
      }
      // A taken time is cleared so a fresh one can be picked. The customer's
      // booking limit is a 409 too, but another time would fail the same way:
      // it keeps the time and says why, in the server's words.
      if (isTimeTaken(caught)) {
        loseTime(time, date);
      } else {
        haptics.error();
        setError(!noAnswer ? bookingErrorMessage(caught) : own === "unknown" ? UNCONFIRMED_MESSAGE : NOT_SAVED_MESSAGE);
      }
      void slotsQuery.refetch();
    } finally {
      inFlight.current = false;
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
    days: {
      items: days,
      // Today's check is part of knowing the days, so the calendar waits for it
      // rather than showing today and then taking it away.
      isLoading: openDaysQuery.isLoading || (todayOpen && !!service && todayQuery.isLoading),
      isError: openDaysQuery.isLoadingError,
      refetch: openDaysQuery.refetch,
    },
    times: {
      items: times,
      isLoading: !!service && !!date && slotsQuery.isLoading,
      isError: slotsQuery.isLoadingError,
      refetch: slotsQuery.refetch,
    },
    service,
    date,
    dateLabel: date ? fullDateLabel(date) : undefined,
    time,
    notes,
    setNotes,
    selectService,
    changeService,
    selectDate,
    selectTime,
    submit,
    submitting,
    error,
    lost,
    confirmed,
    reset,
  };
}
