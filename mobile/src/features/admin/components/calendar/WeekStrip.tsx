import { Pressable, View } from "react-native";

import type { CalendarDay } from "../../../../api/schedule.api";
import { haptics, radius, space, useTheme } from "../../../../theme";
import { IconButton, PressableScale, ThemedText } from "../../../../ui";
import { getMonthLabel, parseDateKey } from "../../../../utils/calendar";
import { addDays, bookingsCount, dayTitle, todayKey, weekStart } from "../../model";

const WEEKDAY_INITIALS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
/** One column: equal shares from a zero basis, whatever the cell holds. */
const CELL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, alignItems: "center" } as const;
const DAY_SIZE = 40;
const DOT = 5;

interface WeekStripProps {
  /** YYYY-MM-DD, the chosen day; its week is shown. */
  selected: string;
  days: Map<string, CalendarDay>;
  onSelect: (key: string) => void;
}

/**
 * The calendar's week, straight on the page (no card), Sunday on the right: the month above, arrows to the
 * weeks around it and "היום" to come back. A day with bookings has a coffee
 * dot; closed days are muted; the chosen day is solid coffee.
 */
export function WeekStrip({ selected, days, onSelect }: WeekStripProps) {
  const { colors } = useTheme();
  const today = todayKey();
  const start = weekStart(selected);
  const week = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const showsToday = week.includes(today);

  const go = (key: string) => {
    if (key === selected) return;
    haptics.select();
    onSelect(key);
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs, paddingRight: space.xs }}>
        <ThemedText variant="headline" style={{ flex: 1 }}>
          {getMonthLabel(parseDateKey(selected))}
        </ThemedText>
        {showsToday ? null : (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="חזרה להיום"
            onPress={() => go(today)}
            hitSlop={6}
            style={{
              paddingHorizontal: space.md,
              paddingVertical: space.xs,
              borderRadius: radius.capsule,
              backgroundColor: colors.surfaceMuted,
            }}
          >
            <ThemedText variant="subhead" tone="accent" chrome style={{ fontWeight: "600" }}>
              היום
            </ThemedText>
          </PressableScale>
        )}
        <IconButton symbol="chevron.right" label="השבוע הקודם" onPress={() => go(addDays(selected, -7))} />
        <IconButton symbol="chevron.left" label="השבוע הבא" onPress={() => go(addDays(selected, 7))} />
      </View>

      <View accessibilityRole="radiogroup" style={{ flexDirection: "row-reverse" }}>
        {week.map((key, index) => {
          const day = days.get(key);
          const open = !!day?.isOpen;
          const count = day?.activeBookingsCount ?? 0;
          const isSelected = key === selected;
          const isToday = key === today;
          const state = count ? bookingsCount(count) : open ? "פתוח, בלי תורים" : "סגור";

          return (
            <View key={key} style={CELL}>
              <Pressable
                accessibilityRole="radio"
                accessibilityLabel={`${dayTitle(key)}, ${state}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => go(key)}
                hitSlop={2}
                style={({ pressed }) => ({ alignItems: "center", gap: space.xs, opacity: pressed ? 0.6 : 1 })}
              >
                <ThemedText variant="caption" tone={isToday ? "accent" : "muted"} chrome align="center">
                  {WEEKDAY_INITIALS[index]}
                </ThemedText>
                <View
                  style={{
                    width: DAY_SIZE,
                    height: DAY_SIZE,
                    borderRadius: radius.capsule,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isSelected ? colors.accent : "transparent",
                    borderWidth: isToday && !isSelected ? 1.5 : 0,
                    borderColor: colors.accent,
                  }}
                >
                  <ThemedText
                    variant="headline"
                    tone={isSelected ? "onAccent" : open || count ? "primary" : "muted"}
                    chrome
                    align="center"
                    style={{ fontWeight: isSelected || open ? "600" : "400", fontVariant: ["tabular-nums"] }}
                  >
                    {parseDateKey(key).getDate()}
                  </ThemedText>
                </View>
                <View
                  style={{
                    width: DOT,
                    height: DOT,
                    borderRadius: DOT / 2,
                    backgroundColor: count > 0 ? colors.accent : "transparent",
                  }}
                />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
