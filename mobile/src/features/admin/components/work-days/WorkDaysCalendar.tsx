import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { CalendarDay } from "../../../../api/schedule.api";
import { radius, space, useTheme } from "../../../../theme";
import { IconButton, Surface, ThemedText } from "../../../../ui";
import { SymbolView } from "../../../../ui/Symbol";
import { createCalendarRows, getMonthLabel, normalizeDateKey } from "../../../../utils/calendar";
import { dayTitle, rangesText, todayKey } from "../../model";

/** Sunday first; the rows are row-reverse, so Sunday sits on the right. */
const WEEKDAY_INITIALS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
/** One column: equal shares from a zero basis, whatever the cell holds. */
const CELL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, alignItems: "center" } as const;
const DAY_SIZE = 40;
/** How far the "היום" tag hangs below its tile (the rows leave room for it). */
const TAG_DROP = 7;
const LEGEND_SIZE = 16;

interface WorkDaysCalendarProps {
  month: Date;
  days: Map<string, CalendarDay>;
  onPressDay: (day: CalendarDay) => void;
  onMonthChange: (direction: 1 | -1) => void;
  canGoBack: boolean;
  canGoForward: boolean;
}

/**
 * Which days of the month are open, at a glance (see DayTile): open days are
 * solid coffee tiles, their own hours add a clock badge, closed days are empty
 * outlined tiles, past days are struck through and not tappable, today wears
 * a ring and a "היום" tag. A legend under the month draws the same tiles.
 */
export function WorkDaysCalendar({ month, days, onPressDay, onMonthChange, canGoBack, canGoForward }: WorkDaysCalendarProps) {
  const { colors } = useTheme();
  const today = todayKey();
  const rows = createCalendarRows(month);

  return (
    <Surface style={{ gap: space.md, paddingHorizontal: space.sm }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs, paddingRight: space.sm }}>
        <ThemedText variant="headline" style={{ flex: 1 }}>
          {getMonthLabel(month)}
        </ThemedText>
        <View style={{ opacity: canGoBack ? 1 : 0.3 }} pointerEvents={canGoBack ? "auto" : "none"}>
          <IconButton symbol="chevron.right" label="החודש הקודם" onPress={() => onMonthChange(-1)} />
        </View>
        <View style={{ opacity: canGoForward ? 1 : 0.3 }} pointerEvents={canGoForward ? "auto" : "none"}>
          <IconButton symbol="chevron.left" label="החודש הבא" onPress={() => onMonthChange(1)} />
        </View>
      </View>

      <View style={{ flexDirection: "row-reverse" }}>
        {WEEKDAY_INITIALS.map((initial) => (
          <View key={initial} style={CELL}>
            <ThemedText variant="caption" tone="muted" chrome align="center">
              {initial}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={{ gap: space.md }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row-reverse" }}>
            {row.map((date, cellIndex) => {
              if (!date) return <View key={`empty-${cellIndex}`} style={CELL} />;
              const key = normalizeDateKey(date);
              const day = days.get(key);
              const past = key < today;
              const open = !!day?.isOpen;
              const custom = open && day?.hoursSource === "custom";
              const label = [
                dayTitle(key),
                key === today ? "היום" : null,
                past ? "עבר" : null,
                open ? `פתוח ${rangesText(day!.workingHours)}` : "סגור",
                custom ? "שעות מיוחדות" : null,
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <View key={key} style={CELL}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ disabled: past || !day }}
                    disabled={past || !day}
                    onPress={() => day && onPressDay(day)}
                    hitSlop={2}
                    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                  >
                    <DayTile open={open} custom={custom} past={past} today={key === today}>
                      {date.getDate()}
                    </DayTile>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {/* The legend draws the same tiles, small, so it reads at a glance. */}
      <View
        style={{
          flexDirection: "row-reverse",
          flexWrap: "wrap",
          columnGap: space.lg,
          rowGap: space.sm,
          paddingRight: space.sm,
          // Clear of the last row (and its "היום" tag): the legend reads as its own line.
          marginTop: space.xxl,
          paddingTop: space.md,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        }}
      >
        <Legend swatch={<DayTile open size={LEGEND_SIZE} />} label="פתוח" />
        <Legend swatch={<DayTile open custom size={LEGEND_SIZE} />} label="שעות מיוחדות" />
        <Legend swatch={<DayTile size={LEGEND_SIZE} />} label="סגור" />
        <Legend swatch={<DayTile past size={LEGEND_SIZE} />} label="עבר" />
      </View>
    </Surface>
  );
}

/**
 * One day, the way the barber reads his month:
 * - open: a solid coffee tile;
 * - open with its own hours: the same, with a small clock badge on its corner;
 * - closed: an empty tile with a hairline outline, a slot waiting to be filled
 *   (tapping opens it);
 * - past: faded behind a diagonal stroke, the same mark as the customer's
 *   calendar (a past open day keeps a faint coffee wash: it was worked);
 * - today: a coffee ring and a "היום" tag hanging off its lower edge.
 */
function DayTile({
  open = false,
  custom = false,
  past = false,
  today = false,
  size = DAY_SIZE,
  children,
}: {
  open?: boolean;
  custom?: boolean;
  past?: boolean;
  today?: boolean;
  size?: number;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const small = size < DAY_SIZE;
  const filled = open && !past;
  const badge = Math.round(size * 0.42);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: small ? 4 : radius.sm,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled ? colors.accent : "transparent",
        borderWidth: today ? 2 : !filled && !past ? StyleSheet.hairlineWidth * 2 : 0,
        borderColor: today ? (filled ? colors.onAccent : colors.accent) : colors.border,
      }}
    >
      {past && open ? (
        <View
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: small ? 4 : radius.sm,
            backgroundColor: colors.accent,
            opacity: 0.14,
          }}
        />
      ) : null}
      {children !== undefined ? (
        <ThemedText
          variant="subhead"
          tone={filled ? "onAccent" : today ? "accent" : "primary"}
          chrome
          align="center"
          style={{
            fontWeight: filled || today ? "700" : "400",
            fontVariant: ["tabular-nums"],
            opacity: past ? 0.35 : 1,
          }}
        >
          {children}
        </ThemedText>
      ) : null}
      {past ? (
        <View
          style={{
            position: "absolute",
            width: size * 0.62,
            height: small ? 1 : 1.5,
            borderRadius: 1,
            backgroundColor: colors.textMuted,
            opacity: 0.55,
            transform: [{ rotate: "-45deg" }],
          }}
        />
      ) : null}
      {custom && !past ? (
        <View
          style={{
            position: "absolute",
            top: -badge / 3,
            left: -badge / 3,
            width: badge,
            height: badge,
            borderRadius: badge / 2,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.accent,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <SymbolView name="clock" tintColor={colors.accent} size={Math.round(badge * 0.7)} weight="semibold" />
        </View>
      ) : null}
      {today && !small ? (
        <View
          style={{
            position: "absolute",
            bottom: -TAG_DROP,
            paddingHorizontal: 5,
            borderRadius: radius.capsule,
            backgroundColor: colors.accent,
            borderWidth: filled ? 1 : 0,
            borderColor: colors.surface,
          }}
        >
          <ThemedText
            variant="caption"
            tone="onAccent"
            maxFontSizeMultiplier={1}
            style={{ fontSize: 10, lineHeight: 14, fontWeight: "700" }}
          >
            היום
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

function Legend({ swatch, label }: { swatch: ReactNode; label: string }) {
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}>
      {swatch}
      <ThemedText variant="caption" tone="muted" chrome>
        {label}
      </ThemedText>
    </View>
  );
}
