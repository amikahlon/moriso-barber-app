import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import type { CalendarDay } from "../../../../api/schedule.api";
import { radius, space, useTheme } from "../../../../theme";
import { IconButton, Surface, ThemedText } from "../../../../ui";
import { createCalendarRows, getMonthLabel, normalizeDateKey } from "../../../../utils/calendar";
import { dayTitle, rangesText, todayKey } from "../../model";

/** Sunday first; the rows are row-reverse, so Sunday sits on the right. */
const WEEKDAY_INITIALS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
/** One column: equal shares from a zero basis, whatever the cell holds. */
const CELL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, alignItems: "center" } as const;
const DAY_SIZE = 40;
const DOT = 5;

interface WorkDaysCalendarProps {
  month: Date;
  days: Map<string, CalendarDay>;
  onPressDay: (day: CalendarDay) => void;
  onMonthChange: (direction: 1 | -1) => void;
  canGoBack: boolean;
  canGoForward: boolean;
}

/**
 * Which days of the month are open, at a glance: open days solid coffee
 * (a dot under those with their own hours), closed days plain, today ringed,
 * past days faded and not tappable.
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

      <View style={{ gap: space.xs }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row-reverse" }}>
            {row.map((date, cellIndex) => {
              if (!date) return <View key={`empty-${cellIndex}`} style={CELL} />;
              const key = normalizeDateKey(date);
              const day = days.get(key);
              const past = key < today;
              const open = !!day?.isOpen;
              const custom = open && day?.hoursSource === "custom";
              const label = open
                ? `${dayTitle(key)}, פתוח ${rangesText(day!.workingHours)}`
                : `${dayTitle(key)}, סגור`;

              return (
                <View key={key} style={CELL}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ disabled: past || !day }}
                    disabled={past || !day}
                    onPress={() => day && onPressDay(day)}
                    hitSlop={2}
                    style={({ pressed }) => ({ alignItems: "center", gap: 3, opacity: pressed ? 0.6 : past ? 0.35 : 1 })}
                  >
                    <View
                      style={{
                        width: DAY_SIZE,
                        height: DAY_SIZE,
                        borderRadius: radius.capsule,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: open ? colors.accent : "transparent",
                        borderWidth: key === today && !open ? 1.5 : 0,
                        borderColor: colors.accent,
                      }}
                    >
                      <ThemedText
                        variant="subhead"
                        tone={open ? "onAccent" : "primary"}
                        chrome
                        align="center"
                        style={{ fontWeight: open ? "600" : "400", fontVariant: ["tabular-nums"] }}
                      >
                        {date.getDate()}
                      </ThemedText>
                    </View>
                    <View
                      style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: custom ? colors.accent : "transparent" }}
                    />
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", columnGap: space.lg, rowGap: space.xs, paddingRight: space.sm }}>
        <Legend swatch={<View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent }} />} label="פתוח" />
        <Legend
          swatch={<View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: colors.textMuted }} />}
          label="סגור"
        />
        <Legend swatch={<View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.accent }} />} label="שעות מיוחדות" />
      </View>
    </Surface>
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
