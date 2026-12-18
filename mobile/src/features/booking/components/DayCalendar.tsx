import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { haptics, radius, space, useTheme } from "../../../theme";
import { IconButton, InlineMessage, ThemedText } from "../../../ui";
import { createCalendarRows, getMonthKey, getMonthLabel, normalizeDateKey, parseDateKey } from "../../../utils/calendar";
import { fullDateLabel, type DayOption } from "../model";

/** Sunday first; the rows are row-reverse, so Sunday sits on the right. */
const WEEKDAY_INITIALS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

/** One column: equal shares from a zero basis, whatever the cell holds. */
const CELL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, alignItems: "center" } as const;
const DAY_SIZE = 40;

interface DayCalendarProps {
  days: DayOption[];
  selected: string | undefined;
  onSelect: (date: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/**
 * The open days on a month calendar, Sunday on the right. Open days are cream
 * circles with a dark number; the picked day is solid coffee; closed and past
 * days fade and do nothing; a coffee dot marks today. The arrows only reach
 * months that have an open day. Content only; the screen puts it in a sheet.
 */
export function DayCalendar({ days, selected, onSelect, isLoading, isError, onRetry }: DayCalendarProps) {
  const { colors } = useTheme();
  const openKeys = useMemo(() => new Set(days.map((day) => day.date)), [days]);

  // Only months with an open day, in order.
  const months = useMemo(() => {
    const seen = new Map<string, Date>();
    for (const day of days) {
      const date = parseDateKey(day.date);
      const key = getMonthKey(date);
      if (!seen.has(key)) seen.set(key, new Date(date.getFullYear(), date.getMonth(), 1, 12));
    }
    return [...seen.values()];
  }, [days]);

  const [monthIndex, setMonthIndex] = useState(0);

  // Follow the picked day when it lands in another month (preselect, "ליום הבא").
  // Adjusted during render, React's pattern for state that follows a prop.
  const [followed, setFollowed] = useState<{ selected?: string; months: Date[] }>({ months: [] });
  if (followed.selected !== selected || followed.months !== months) {
    setFollowed({ selected, months });
    if (selected) {
      const key = getMonthKey(parseDateKey(selected));
      const index = months.findIndex((month) => getMonthKey(month) === key);
      if (index >= 0) setMonthIndex(index);
    }
  }

  if (isLoading) {
    return <View accessible accessibilityLabel="טוען ימים פתוחים" style={{ height: 300 }} />;
  }
  if (isError) return <InlineMessage text="לא הצלחנו לטעון את הימים." action="נסה שוב" onAction={onRetry} />;
  if (months.length === 0) return <InlineMessage text="אין כרגע ימים פתוחים לקביעת תור." />;

  const month = months[Math.min(monthIndex, months.length - 1)];
  const todayKey = normalizeDateKey(new Date());
  const rows = createCalendarRows(month);

  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center" }}>
        <ThemedText variant="headline" style={{ flex: 1 }}>
          {getMonthLabel(month)}
        </ThemedText>
        {months.length > 1 ? (
          <View style={{ flexDirection: "row-reverse", gap: space.xs }}>
            <MonthStep
              symbol="chevron.right"
              label="החודש הקודם"
              enabled={monthIndex > 0}
              onPress={() => setMonthIndex((index) => index - 1)}
            />
            <MonthStep
              symbol="chevron.left"
              label="החודש הבא"
              enabled={monthIndex < months.length - 1}
              onPress={() => setMonthIndex((index) => index + 1)}
            />
          </View>
        ) : null}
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

      <View accessibilityRole="radiogroup" style={{ gap: space.xs }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row-reverse" }}>
            {row.map((date, cellIndex) => {
              if (!date) return <View key={`empty-${cellIndex}`} style={CELL} />;
              const key = normalizeDateKey(date);
              const open = openKeys.has(key);
              const isSelected = key === selected;
              const today = key === todayKey;

              return (
                <View key={key} style={CELL}>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityLabel={`${fullDateLabel(key)}${open ? "" : ", סגור"}`}
                    accessibilityState={{ selected: isSelected, disabled: !open }}
                    disabled={!open}
                    onPress={() => {
                      if (isSelected) return;
                      haptics.select();
                      onSelect(key);
                    }}
                    hitSlop={2}
                    style={({ pressed }) => ({
                      width: DAY_SIZE,
                      height: DAY_SIZE,
                      borderRadius: radius.capsule,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isSelected ? colors.accent : open ? colors.background : "transparent",
                      opacity: pressed ? 0.6 : 1,
                    })}
                  >
                    <ThemedText
                      variant="subhead"
                      tone={isSelected ? "onAccent" : open ? "primary" : "muted"}
                      chrome
                      align="center"
                      style={{
                        fontWeight: open ? "600" : "400",
                        fontVariant: ["tabular-nums"],
                        opacity: open ? 1 : 0.45,
                      }}
                    >
                      {date.getDate()}
                    </ThemedText>
                    {today ? (
                      <View
                        style={{
                          position: "absolute",
                          bottom: 5,
                          width: 4,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: isSelected ? colors.onAccent : colors.accent,
                        }}
                      />
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

function MonthStep({
  symbol,
  label,
  enabled,
  onPress,
}: {
  symbol: "chevron.right" | "chevron.left";
  label: string;
  enabled: boolean;
  onPress: () => void;
}) {
  return (
    <View style={{ opacity: enabled ? 1 : 0.3 }} pointerEvents={enabled ? "auto" : "none"}>
      <IconButton symbol={symbol} label={label} onPress={onPress} />
    </View>
  );
}
