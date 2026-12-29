import { useMemo, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { SymbolView } from "../../../../ui/Symbol";

import type { CalendarDay } from "../../../../api/schedule.api";
import { radius, space, useTheme } from "../../../../theme";
import type { Booking } from "../../../../types";
import { Badge, Button, IconButton, SegmentedControl, SkeletonList, Surface, ThemedText } from "../../../../ui";
import { useClockAt } from "../../../../hooks";
import {
  agendaClockMoments,
  customerName,
  customerPhone,
  dayTitle,
  durationLabel,
  freeWindows,
  fromMinutes,
  isGuest,
  nowMinutes,
  rangesText,
  relativeDayTitle,
  toMinutes,
  todayKey,
} from "../../model";
import { DayGrid } from "./DayGrid";
import { callPhone } from "../../../../utils/phone";

/** Wide enough for "09:00" in the headline size, also at larger text settings. */
const TIME_COLUMN = 56;
const RAIL = 20;
const DOT = 10;
/** The dot sits level with the first line of the time column. */
const DOT_TOP = space.md + 4;
const DOT_CENTER = DOT_TOP + DOT / 2;

type Range = { startTime: string; endTime: string };

/** How the day is shown: the list (timeline rail) or the day view (blocks by the hour). */
export type DayView = "list" | "grid";

const VIEWS: { key: DayView; label: string }[] = [
  { key: "list", label: "רשימה" },
  { key: "grid", label: "לוח זמנים" },
];
type Item =
  | { kind: "booking"; booking: Booking; start: string }
  | { kind: "block"; range: Range; start: string }
  | { kind: "free"; range: Range; start: string }
  | { kind: "now"; start: string };

interface DayAgendaProps {
  /** YYYY-MM-DD */
  date: string;
  /** Undefined until the week has loaded (the calendar returns every day of it). */
  day: CalendarDay | undefined;
  /** The day's bookings (cancelled ones left out), earliest first. */
  bookings: Booking[];
  onOpenBooking: (booking: Booking) => void;
  view: DayView;
  onViewChange: (view: DayView) => void;
  /** A new booking at a tapped time (a free gap, or free time in the day view). */
  onBook: (time: string) => void;
  /** A new booking with no time chosen yet. */
  onNewBooking: () => void;
  onOpenDay: () => void;
}

/**
 * One day: its title and hours, a "רשימה / לוח זמנים" switch, then either
 * the list (times on the right, a thin rail with a dot per item, each booking
 * its own card with a call button, free gaps and blocks as quiet lines, a red
 * "עכשיו" mark on today) or `DayGrid`, the phone-calendar day view. A day without bookings says so with
 * "הוספת תור"; a closed day offers to open it.
 */
export function DayAgenda({ date, day, bookings, view, onViewChange, onOpenBooking, onBook, onNewBooking, onOpenDay }: DayAgendaProps) {
  // Today's view follows the clock (the "עכשיו" mark, free gaps from now, done
  // bookings): it re-renders as the minutes move on, without any new data.
  // Only this day re-renders, not the calendar screen; other days never tick.
  const moments = useMemo(() => agendaClockMoments(date), [date]);
  const clock = useClockAt(moments);
  if (!day) return <SkeletonList rows={4} label="טוען את היום" />;

  const today = todayKey();
  const isPast = date < today;
  const isToday = date === today;
  const now = nowMinutes(new Date(clock));
  const open = day.isOpen;

  const header = <DayHeader date={date} day={day} />;

  if (!open && bookings.length === 0) {
    return (
      <View style={{ gap: space.lg }}>
        {header}
        <ClosedDay day={day} isPast={isPast} onOpenDay={onOpenDay} />
      </View>
    );
  }
  if (bookings.length === 0) {
    return (
      <View style={{ gap: space.lg }}>
        {header}
        <NoBookings isPast={isPast} onNewBooking={onNewBooking} />
      </View>
    );
  }

  const from = isPast ? Number.POSITIVE_INFINITY : isToday ? now : 0;
  const free = open && !isPast ? freeWindows(day.workingHours, [...bookings, ...day.blockedTimes], from) : [];
  const next = isToday ? bookings.find((booking) => toMinutes(booking.startTime) >= now - 5) : undefined;
  const dayStart = Math.min(...[...day.workingHours, ...bookings].map((r) => toMinutes(r.startTime)));
  const dayEnd = Math.max(...[...day.workingHours, ...bookings].map((r) => toMinutes(r.endTime || r.startTime)));

  const items: Item[] = [
    ...bookings.map((booking) => ({ kind: "booking" as const, booking, start: booking.startTime.slice(0, 5) })),
    ...day.blockedTimes.map((range) => ({ kind: "block" as const, range, start: range.startTime.slice(0, 5) })),
    ...free.map((range) => ({ kind: "free" as const, range, start: range.startTime.slice(0, 5) })),
    ...(isToday && now > dayStart && now < dayEnd ? [{ kind: "now" as const, start: fromMinutes(now) }] : []),
  ].sort((a, b) => a.start.localeCompare(b.start) || (a.kind === "now" ? -1 : b.kind === "now" ? 1 : 0));

  return (
    <View style={{ gap: space.xl }}>
      <View style={{ gap: space.lg }}>
        {header}
        <SegmentedControl options={VIEWS} value={view} onChange={onViewChange} />
      </View>

      {view === "grid" ? (
        <DayGrid date={date} day={day} bookings={bookings} now={now} onOpenBooking={onOpenBooking} onBook={onBook} />
      ) : (
        <View>
          {items.map((item, index) => {
            const edge = { first: index === 0, last: index === items.length - 1 };
            const key = item.kind === "booking" ? item.booking.id : `${item.kind}-${item.start}`;
            if (item.kind === "booking") {
              const done = isPast || (isToday && toMinutes(item.booking.endTime || item.booking.startTime) <= now);
              return (
                <BookingEntry
                  key={key}
                  {...edge}
                  booking={item.booking}
                  isNext={item.booking.id === next?.id}
                  isDone={done}
                  onPress={() => onOpenBooking(item.booking)}
                />
              );
            }
            if (item.kind === "free")
              return <FreeEntry key={key} {...edge} range={item.range} onPress={() => onBook(item.range.startTime)} />;
            if (item.kind === "block") return <BlockEntry key={key} {...edge} range={item.range} />;
            return <NowEntry key={key} {...edge} time={item.start} />;
          })}
        </View>
      )}
    </View>
  );
}

/** "היום" / "מחר" in coffee over the date, then the day's hours in one quiet line. */
function DayHeader({ date, day }: { date: string; day: CalendarDay }) {
  const relative = relativeDayTitle(date);
  const hours = day.isOpen
    ? `${rangesText(day.workingHours)}${day.hoursSource === "custom" ? " · שעות מיוחדות" : ""}`
    : date < todayKey()
      ? "יום שעבר"
      : "סגור";
  return (
    <View style={{ gap: 2, paddingHorizontal: space.xs }}>
      {relative !== dayTitle(date) ? (
        <ThemedText variant="footnote" tone="accent" chrome style={{ fontWeight: "600" }}>
          {relative}
        </ThemedText>
      ) : null}
      <ThemedText variant="title" accessibilityRole="header">
        {dayTitle(date)}
      </ThemedText>
      <ThemedText variant="subhead" tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
        {hours}
      </ThemedText>
    </View>
  );
}

/**
 * One line of the timeline: the time column, the rail (a line through a dot;
 * it starts at the first dot and ends at the last), then the content.
 */
function Entry({
  first,
  last,
  time,
  timeTone = "primary",
  dot,
  children,
}: {
  first: boolean;
  last: boolean;
  time: ReactNode;
  timeTone?: "primary" | "muted" | "destructive";
  dot: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "stretch" }}>
      <View style={{ width: TIME_COLUMN, paddingTop: space.md }}>
        {typeof time === "string" ? (
          <ThemedText variant="caption" tone={timeTone} chrome numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
            {time}
          </ThemedText>
        ) : (
          time
        )}
      </View>
      <View style={{ width: RAIL, alignItems: "center" }}>
        {first && last ? null : (
          <View
            style={{
              position: "absolute",
              width: 1.5,
              backgroundColor: colors.border,
              ...(first ? { top: DOT_CENTER, bottom: 0 } : last ? { top: 0, height: DOT_CENTER } : { top: 0, bottom: 0 }),
            }}
          />
        )}
        <View style={{ marginTop: DOT_TOP, width: DOT, height: DOT, alignItems: "center", justifyContent: "center" }}>{dot}</View>
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : space.md, paddingRight: space.sm }}>{children}</View>
    </View>
  );
}

function BookingEntry({
  first,
  last,
  booking,
  isNext,
  isDone,
  onPress,
}: {
  first: boolean;
  last: boolean;
  booking: Booking;
  isNext: boolean;
  isDone: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const name = customerName(booking);
  const phone = customerPhone(booking);
  const length = toMinutes(booking.endTime) - toMinutes(booking.startTime);
  const details = [booking.service?.name, length > 0 ? durationLabel(length) : undefined, isGuest(booking) ? "מזדמן" : undefined]
    .filter(Boolean)
    .join(" · ");

  return (
    <Entry
      first={first}
      last={last}
      time={
        <View style={{ opacity: isDone ? 0.5 : 1 }}>
          <ThemedText variant="headline" chrome numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
            {booking.startTime.slice(0, 5)}
          </ThemedText>
          <ThemedText variant="caption" tone="muted" chrome numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
            {(booking.endTime || booking.startTime).slice(0, 5)}
          </ThemedText>
        </View>
      }
      dot={<View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.accent, opacity: isDone ? 0.45 : 1 }} />}
    >
      {/* The card holds two controls side by side (open, call); neither nests in the other. */}
      <View
        style={{
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.sm,
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderCurve: "continuous",
          borderWidth: isNext ? 1.5 : 0,
          borderColor: colors.accent,
          paddingLeft: space.md,
          opacity: isDone ? 0.6 : 1,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${booking.startTime.slice(0, 5)}, ${name}${details ? `, ${details}` : ""}${isNext ? ", התור הבא" : ""}`}
          accessibilityHint="פרטי התור, כרטיסייה וביטול"
          onPress={onPress}
          style={({ pressed }) => ({ flex: 1, gap: 2, paddingVertical: space.md, paddingRight: space.lg, opacity: pressed ? 0.55 : 1 })}
        >
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm }}>
            <ThemedText variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
              {name}
            </ThemedText>
            {isNext ? <Badge label="הבא" /> : null}
          </View>
          {details ? (
            <ThemedText variant="footnote" tone="muted" numberOfLines={1}>
              {details}
            </ThemedText>
          ) : null}
          {booking.notes ? (
            <ThemedText variant="footnote" tone="muted" numberOfLines={2}>
              {`הערה: ${booking.notes}`}
            </ThemedText>
          ) : null}
        </Pressable>
        {phone ? (
          <IconButton symbol="phone.fill" label={`התקשרות אל ${name}`} onPress={() => callPhone(phone)} />
        ) : null}
      </View>
    </Entry>
  );
}

/** A free gap: a hollow dot and one muted line with a small coffee "הוספה". Clearly not a person. */
function FreeEntry({ first, last, range, onPress }: { first: boolean; last: boolean; range: Range; onPress: () => void }) {
  const { colors } = useTheme();
  const length = durationLabel(toMinutes(range.endTime) - toMinutes(range.startTime));
  return (
    <Entry
      first={first}
      last={last}
      time={range.startTime.slice(0, 5)}
      timeTone="muted"
      dot={
        <View
          style={{
            width: DOT,
            height: DOT,
            borderRadius: DOT / 2,
            borderWidth: 1.5,
            borderColor: colors.textMuted,
            backgroundColor: colors.background,
          }}
        />
      }
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`פנוי מ-${range.startTime} עד ${range.endTime}, ${length}. קביעת תור`}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: 40,
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.sm,
          paddingTop: space.xs,
          opacity: pressed ? 0.55 : 1,
        })}
      >
        <ThemedText variant="footnote" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
          {`פנוי · ${length}`}
        </ThemedText>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 4 }}>
          <SymbolView name="plus" size={11} weight="bold" tintColor={colors.accent} />
          <ThemedText variant="caption" tone="accent" chrome style={{ fontWeight: "600" }}>
            הוספה
          </ThemedText>
        </View>
      </Pressable>
    </Entry>
  );
}

function BlockEntry({ first, last, range }: { first: boolean; last: boolean; range: Range }) {
  const { colors } = useTheme();
  return (
    <Entry
      first={first}
      last={last}
      time={range.startTime.slice(0, 5)}
      timeTone="muted"
      dot={<View style={{ width: DOT - 2, height: DOT - 2, borderRadius: 2, backgroundColor: colors.textMuted, opacity: 0.6 }} />}
    >
      <View style={{ minHeight: 40, flexDirection: "row-reverse", alignItems: "center", gap: space.sm, paddingTop: space.xs }}>
        <SymbolView name="nosign" size={13} tintColor={colors.textMuted} />
        <ThemedText variant="footnote" tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
          {`חסום עד ${range.endTime.slice(0, 5)}`}
        </ThemedText>
      </View>
    </Entry>
  );
}

function NowEntry({ first, last, time }: { first: boolean; last: boolean; time: string }) {
  const { colors } = useTheme();
  return (
    <Entry
      first={first}
      last={last}
      time={time}
      timeTone="destructive"
      dot={<View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.destructive }} />}
    >
      <View style={{ minHeight: 40, flexDirection: "row-reverse", alignItems: "center", gap: space.sm, paddingTop: space.xs }}>
        <ThemedText variant="caption" tone="destructive" chrome style={{ fontWeight: "600" }}>
          עכשיו
        </ThemedText>
        <View style={{ flex: 1, height: 1.5, backgroundColor: colors.destructive, opacity: 0.5 }} />
      </View>
    </Entry>
  );
}

function NoBookings({ isPast, onNewBooking }: { isPast: boolean; onNewBooking: () => void }) {
  const { colors } = useTheme();
  return (
    <Surface style={{ alignItems: "center", gap: space.md, paddingVertical: space.xxl }}>
      <SymbolView name="calendar" size={28} tintColor={colors.textMuted} />
      <ThemedText variant="headline" align="center">
        {isPast ? "לא היו תורים ביום הזה" : "אין תורים ביום הזה"}
      </ThemedText>
      {!isPast ? <Button variant="secondary" icon="plus" label="הוספת תור" onPress={onNewBooking} /> : null}
    </Surface>
  );
}

function ClosedDay({ day, isPast, onOpenDay }: { day: CalendarDay; isPast: boolean; onOpenDay: () => void }) {
  const { colors } = useTheme();
  const usual = day.defaultHours;
  return (
    <Surface style={{ alignItems: "center", gap: space.md, paddingVertical: space.xxl }}>
      <SymbolView name="moon.zzz" size={28} tintColor={colors.textMuted} />
      <View style={{ gap: 2, alignItems: "center" }}>
        <ThemedText variant="headline" align="center">
          {isPast ? "לא עבדת ביום הזה" : "היום הזה סגור"}
        </ThemedText>
        {!isPast ? (
          <ThemedText variant="footnote" tone="muted" align="center" style={{ fontVariant: ["tabular-nums"] }}>
            {usual.length ? `השעות הרגילות שלו: ${rangesText(usual)}` : "אין לו שעות קבועות בשבוע"}
          </ThemedText>
        ) : null}
      </View>
      {!isPast ? <Button variant="secondary" icon="calendar.badge.plus" label="פתיחת היום" onPress={onOpenDay} /> : null}
    </Surface>
  );
}
