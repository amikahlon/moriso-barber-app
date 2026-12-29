/**
 * Admin "ימי עבודה": which days customers can book. The month shows open and
 * closed days; tapping a closed day opens it (usual hours or others), tapping
 * an open one edits its hours and blocks or closes it. The weekly hours the
 * usual hours come from live under "הגדרות".
 */
import { useState } from "react";

import type { CalendarDay } from "../../src/api";
import { AdminPage } from "../../src/features/admin/components/AdminPage";
import { DayHoursSheet, OpenDaySheet } from "../../src/features/admin/components/day";
import { WorkDaysCalendar } from "../../src/features/admin/components/work-days";
import { useAdminBookings, useAdminCalendar } from "../../src/features/admin/hooks";
import { monthRange } from "../../src/features/admin/model";
import { InlineMessage, StaleNotice } from "../../src/ui";

/** How far the arrows reach: a month of history, half a year ahead. */
const MONTHS_BACK = 1;
const MONTHS_AHEAD = 6;

/** While another month's days stand in: none shown (they are not this month's). */
const NO_DAYS = new Map<string, CalendarDay>();

const currentMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 12);
};

/** Whole months between the current month and `month`. */
const monthOffset = (month: Date) => {
  const now = new Date();
  return (month.getFullYear() - now.getFullYear()) * 12 + month.getMonth() - now.getMonth();
};

export default function WorkDaysScreen() {
  const [month, setMonth] = useState(currentMonth);
  const [refreshing, setRefreshing] = useState(false);
  const [opening, setOpening] = useState<CalendarDay | null>(null);
  const [editingDate, setEditingDate] = useState<string | null>(null);

  const { from, to } = monthRange(month);
  const calendar = useAdminCalendar(from, to);
  const bookings = useAdminBookings(from, to);
  const offset = monthOffset(month);

  // Read live from the calendar, so the sheet shows each change as it lands.
  const editing = editingDate ? (calendar.byDate.get(editingDate) ?? null) : null;

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([calendar.refetch(), bookings.refetch()]);
    setRefreshing(false);
  };

  return (
    <AdminPage title="ימי עבודה" onRefresh={refresh} refreshing={refreshing}>
      {calendar.isLoadingError ? (
        <InlineMessage text="לא הצלחנו לטעון את החודש." action="נסה שוב" onAction={() => void refresh()} />
      ) : (
        // Loaded before, but the latest refresh failed: say the month may be out of date.
        <StaleNotice query={calendar.query.isRefetchError ? calendar.query : bookings.query} />
      )}

      <WorkDaysCalendar
          month={month}
          days={calendar.isReady ? calendar.byDate : NO_DAYS}
          onPressDay={(day) => (day.isOpen ? setEditingDate(day.date) : setOpening(day))}
          onMonthChange={(direction) => setMonth(new Date(month.getFullYear(), month.getMonth() + direction, 1, 12))}
          canGoBack={offset > -MONTHS_BACK}
          canGoForward={offset < MONTHS_AHEAD}
        />

      <OpenDaySheet day={opening} onClose={() => setOpening(null)} />
      <DayHoursSheet
        day={editing}
        // Null until this month's bookings are in: another month's (or none) must not read as "no bookings".
        bookings={!bookings.isReady ? null : editingDate ? (bookings.byDate.get(editingDate) ?? []) : []}
        onClose={() => setEditingDate(null)}
      />
    </AdminPage>
  );
}
