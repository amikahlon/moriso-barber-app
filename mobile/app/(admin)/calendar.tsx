/**
 * Admin "יומן", the first tab: the bookings, a week and a day at a time,
 * opening on today. The week strip picks the day; the day reads as a
 * timeline of bookings, blocks and free gaps. A booking opens its details
 * (call, punch card, cancel); a free gap or "+" books. Which days are open
 * and their hours live on "ימי עבודה"; a closed day here can still be opened
 * in one step. `?date=YYYY-MM-DD` jumps to a day.
 */
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "../../src/ui/Symbol";

import { AdminPage } from "../../src/features/admin/components/AdminPage";
import { NewBookingSheet, type NewBookingRequest } from "../../src/features/admin/components/booking";
import { BookingSheet, DayAgenda, WeekStrip, type DayView } from "../../src/features/admin/components/calendar";
import { OpenDaySheet } from "../../src/features/admin/components/day";
import { useAdminBookings, useAdminCalendar } from "../../src/features/admin/hooks";
import { addDays, todayKey, weekStart } from "../../src/features/admin/model";
import type { CalendarDay } from "../../src/api";
import { radius, useTheme } from "../../src/theme";
import { InlineMessage, PressableScale, StaleNotice } from "../../src/ui";

export default function AdminCalendarScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const [selected, setSelected] = useState(todayKey);
  const [refreshing, setRefreshing] = useState(false);
  const [newBooking, setNewBooking] = useState<NewBookingRequest | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [openingDay, setOpeningDay] = useState<CalendarDay | null>(null);
  // The list or the day view; kept while moving between days.
  const [view, setView] = useState<DayView>("list");

  // `?date=` jumps to that day, each time it changes. Adjusted during render,
  // React's pattern for state that follows a prop.
  const [jumpedTo, setJumpedTo] = useState<string | undefined>(undefined);
  if (params.date && params.date !== jumpedTo) {
    setJumpedTo(params.date);
    setSelected(params.date);
  }

  // The barber leaves the app open for days: back after midnight, "today"
  // moves on too (unless another day was picked on purpose).
  const todayRef = useRef(todayKey());
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      const today = todayKey();
      const previous = todayRef.current;
      if (today === previous) return;
      todayRef.current = today;
      setSelected((current) => (current === previous ? today : current));
    });
    return () => subscription.remove();
  }, []);

  const from = weekStart(selected);
  const to = addDays(from, 6);
  const calendar = useAdminCalendar(from, to);
  const bookings = useAdminBookings(from, to);

  // Until both belong to this week, the day shows as loading: another week's
  // data standing in would make the day look empty ("no bookings").
  const day = calendar.isReady && bookings.isReady ? calendar.byDate.get(selected) : undefined;
  const dayBookings = bookings.byDate.get(selected) ?? [];
  // Looked up live, so a cancelled booking closes its sheet by itself.
  const openBooking = bookingId ? (dayBookings.find((booking) => booking.id === bookingId) ?? null) : null;
  const canBook = !!day?.isOpen && selected >= todayKey();

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([calendar.refetch(), bookings.refetch()]);
    setRefreshing(false);
  };

  return (
    <AdminPage
      title="יומן"
      onRefresh={refresh}
      refreshing={refreshing}
      accessory={
        canBook ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="תור חדש"
            onPress={() => setNewBooking({ date: selected })}
            hitSlop={6}
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.capsule,
              backgroundColor: colors.accent,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SymbolView name="plus" size={18} weight="semibold" tintColor={colors.onAccent} />
          </PressableScale>
        ) : undefined
      }
    >
      {calendar.isLoadingError || bookings.isLoadingError ? (
        <InlineMessage text="לא הצלחנו לטעון את היומן." action="נסה שוב" onAction={() => void refresh()} />
      ) : (
        // Loaded before, but the latest refresh failed: say the calendar may be out of date.
        <StaleNotice query={bookings.query.isRefetchError ? bookings.query : calendar.query} />
      )}

      <WeekStrip selected={selected} days={calendar.byDate} onSelect={setSelected} />

      <DayAgenda
        date={selected}
        day={day}
        bookings={dayBookings}
        view={view}
        onViewChange={setView}
        onOpenBooking={(booking) => setBookingId(booking.id)}
        onBook={(time) => setNewBooking({ date: selected, time })}
        onNewBooking={() => setNewBooking({ date: selected })}
        onOpenDay={() => setOpeningDay(day ?? null)}
      />

      <NewBookingSheet request={newBooking} onClose={() => setNewBooking(null)} />
      <BookingSheet booking={openBooking} onClose={() => setBookingId(null)} />
      <OpenDaySheet day={openingDay} onClose={() => setOpeningDay(null)} />
    </AdminPage>
  );
}
