import { Pressable, StyleSheet, View, type GestureResponderEvent } from "react-native";

import type { CalendarDay } from "../../../../api/schedule.api";
import { radius, space, useTheme } from "../../../../theme";
import type { Booking } from "../../../../types";
import { Surface, ThemedText } from "../../../../ui";
import { customerName, fromMinutes, todayKey, toMinutes } from "../../model";

/** Height of one hour: a 30-minute haircut is a comfortable 48pt block. */
const HOUR = 96;
const PER_MINUTE = HOUR / 60;
const HOURS_COLUMN = 48;
/** A block never gets thinner than one line of text. */
const MIN_BLOCK = 22;
/** A tap on free time books from the quarter hour it landed in. */
const SNAP = 15;
/** Air between back-to-back bookings, so each reads as its own block. */
const BLOCK_GAP = 3;
/** Two lines (name, then service) from this height; one line below it. */
const ROOMY = 44;

type Range = { startTime: string; endTime: string };

interface DayGridProps {
  date: string;
  day: CalendarDay;
  bookings: Booking[];
  /** Minutes since midnight now (`nowMinutes`), from DayAgenda's clock, so the "now" line moves with it. */
  now: number;
  onOpenBooking: (booking: Booking) => void;
  onBook: (time: string) => void;
}

const endOf = (range: Range) => toMinutes(range.endTime || range.startTime);

/**
 * The day as a phone calendar's day view: hours down the right edge, a line
 * per hour, working hours white and the rest muted, each booking a light
 * coffee block with a solid coffee edge, as tall as it is long (name and time
 * inside) and a few points apart from its neighbours, blocks hatched, and a
 * red "now" line on today. Tapping a booking opens it; tapping free working
 * time books at that quarter hour.
 */
export function DayGrid({ date, day, bookings, now, onOpenBooking, onBook }: DayGridProps) {
  const { colors } = useTheme();

  const all: Range[] = [...day.workingHours, ...bookings, ...day.blockedTimes];
  if (all.length === 0) return null;

  const today = todayKey();
  const isPast = date < today;
  const isToday = date === today;

  const start = Math.floor(Math.min(...all.map((r) => toMinutes(r.startTime))) / 60) * 60;
  const end = Math.ceil(Math.max(...all.map(endOf)) / 60) * 60;
  const height = (end - start) * PER_MINUTE;
  const top = (minute: number) => (minute - start) * PER_MINUTE;
  const place = (range: Range) => {
    const s = toMinutes(range.startTime);
    return { top: top(s), height: Math.max((endOf(range) - s) * PER_MINUTE, MIN_BLOCK) };
  };
  // Where the next booking starts, so a block stretched to the minimum height
  // never runs into the one after it.
  const starts = bookings.map((b) => toMinutes(b.startTime)).sort((a, b) => a - b);
  const placeBooking = (booking: Booking) => {
    const s = toMinutes(booking.startTime);
    const box = place(booking);
    const next = starts.find((start) => start > s);
    const room = next === undefined ? box.height : top(next) - box.top;
    const height = Math.min(box.height, room) - BLOCK_GAP;
    return { top: box.top + BLOCK_GAP / 2, height: Math.max(height, 12) };
  };
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, index) => start + index * 60);

  const bookAt = (range: Range, event: GestureResponderEvent) => {
    if (isPast) return;
    const s = toMinutes(range.startTime);
    const e = toMinutes(range.endTime);
    const tapped = s + event.nativeEvent.locationY / PER_MINUTE;
    const earliest = isToday ? Math.max(s, now) : s;
    const minute = Math.min(Math.max(Math.floor(tapped / SNAP) * SNAP, earliest), e - SNAP);
    if (minute < earliest) return;
    if (day.blockedTimes.some((block) => minute >= toMinutes(block.startTime) && minute < toMinutes(block.endTime))) return;
    onBook(fromMinutes(minute));
  };

  return (
    <Surface padded={false} style={{ paddingVertical: space.lg, paddingLeft: space.md }}>
      <View style={{ flexDirection: "row-reverse", height }}>
        {/* The hours, each label centered on its line. */}
        <View style={{ width: HOURS_COLUMN }}>
          {hours.map((minute) => (
            <ThemedText
              key={minute}
              variant="caption"
              tone="muted"
              chrome
              align="center"
              style={{ position: "absolute", top: top(minute) - 8, width: HOURS_COLUMN, fontVariant: ["tabular-nums"] }}
            >
              {fromMinutes(minute)}
            </ThemedText>
          ))}
        </View>

        <View style={{ flex: 1, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted }}>
          {day.workingHours.map((range) => (
            <Pressable
              key={`work-${range.startTime}`}
              accessibilityRole="button"
              accessibilityLabel={`זמן עבודה ${range.startTime.slice(0, 5)} עד ${range.endTime.slice(0, 5)}. לחיצה על זמן פנוי קובעת תור`}
              disabled={isPast || (isToday && toMinutes(range.endTime) <= now)}
              onPress={(event) => bookAt(range, event)}
              style={{ position: "absolute", left: 0, right: 0, ...place(range), backgroundColor: colors.surface }}
            />
          ))}

          {hours.map((minute, index) => (
            <View key={`line-${minute}`} pointerEvents="none">
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: top(minute),
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: colors.border,
                }}
              />
              {index < hours.length - 1 ? (
                <View
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: top(minute + 30),
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: colors.border,
                    opacity: 0.45,
                  }}
                />
              ) : null}
            </View>
          ))}

          {day.blockedTimes.map((range) => (
            <View
              key={`block-${range.id}`}
              pointerEvents="none"
              style={{
                position: "absolute",
                left: space.xs,
                right: space.xs,
                ...place(range),
                borderRadius: radius.sm,
                borderCurve: "continuous",
                borderWidth: 1,
                borderStyle: "dashed",
                borderColor: colors.textMuted,
                backgroundColor: colors.surfaceMuted,
                paddingHorizontal: space.sm,
                justifyContent: "center",
              }}
            >
              <ThemedText variant="caption" tone="muted" chrome numberOfLines={1}>
                {`חסום · ${range.startTime.slice(0, 5)}-${range.endTime.slice(0, 5)}`}
              </ThemedText>
            </View>
          ))}

          {bookings.map((booking) => {
            const box = placeBooking(booking);
            const done = isPast || (isToday && endOf(booking) <= now);
            const name = customerName(booking);
            // Two lines (name + service) only where they fit without clipping.
            const roomy = box.height >= ROOMY;
            return (
              <Pressable
                key={booking.id}
                accessibilityRole="button"
                accessibilityLabel={`${booking.startTime.slice(0, 5)}, ${name}${booking.service ? `, ${booking.service.name}` : ""}`}
                onPress={() => onOpenBooking(booking)}
                style={({ pressed }) => ({
                  position: "absolute",
                  left: space.xs,
                  right: space.xs,
                  top: box.top,
                  height: box.height,
                  borderRadius: radius.sm,
                  borderCurve: "continuous",
                  // A light wash of the accent, with the accent itself as the
                  // leading edge: neighbours stay apart, names stay readable.
                  backgroundColor: `${colors.accent}2E`,
                  borderRightWidth: 3,
                  borderRightColor: colors.accent,
                  opacity: pressed ? 0.7 : done ? 0.5 : 1,
                  paddingHorizontal: space.sm,
                  paddingVertical: roomy ? space.xs + 1 : 0,
                  justifyContent: roomy ? "flex-start" : "center",
                  overflow: "hidden",
                })}
              >
                <View style={{ flexDirection: "row-reverse", alignItems: "baseline", gap: space.sm }}>
                  <ThemedText variant="footnote" chrome numberOfLines={1} style={{ flexShrink: 1, fontWeight: "600" }}>
                    {name}
                  </ThemedText>
                  <ThemedText variant="caption" tone="accent" chrome style={{ fontWeight: "600", fontVariant: ["tabular-nums"] }}>
                    {booking.startTime.slice(0, 5)}
                  </ThemedText>
                </View>
                {roomy && booking.service ? (
                  <ThemedText variant="caption" tone="muted" chrome numberOfLines={1}>
                    {booking.service.name}
                  </ThemedText>
                ) : null}
              </Pressable>
            );
          })}

          {isToday && now > start && now < end ? (
            <View
              pointerEvents="none"
              style={{ position: "absolute", left: 0, right: -5, top: top(now) - 1, flexDirection: "row-reverse", alignItems: "center" }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.destructive }} />
              <View style={{ flex: 1, height: 2, backgroundColor: colors.destructive }} />
            </View>
          ) : null}
        </View>
      </View>
    </Surface>
  );
}
