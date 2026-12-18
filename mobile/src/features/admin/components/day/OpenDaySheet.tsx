import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SymbolView } from "../../../../ui/Symbol";

import type { CalendarDay, HoursRange } from "../../../../api/schedule.api";
import { serverErrorMessage } from "../../../../api";
import { haptics, space, useTheme } from "../../../../theme";
import { Button, Group, GroupRow, GroupSeparator, Notice, PageSection, Sheet, ThemedText } from "../../../../ui";
import { useDayActions } from "../../hooks";
import { dayTitle, rangesText } from "../../model";
import { cleanHours, HoursEditor, hoursError } from "./HoursEditor";

type Choice = "usual" | "other";

/**
 * Opening a closed day, as one question: "לפתוח את יום שלישי, 15 בדצמבר עם
 * השעות הרגילות (09:00-19:00) או עם שעות אחרות?". The usual hours are the
 * weekday's fixed hours; other hours open the day with them in one step.
 * A weekday with no fixed hours starts on "other".
 */
export function OpenDaySheet({ day, onClose, onOpened }: { day: CalendarDay | null; onClose: () => void; onOpened?: () => void }) {
  const { colors } = useTheme();
  const { openDay } = useDayActions();
  const hasUsual = (day?.defaultHours.length ?? 0) > 0;
  const [choice, setChoice] = useState<Choice>("usual");
  const [hours, setHours] = useState<HoursRange[]>([]);
  const [error, setError] = useState<string>();

  // A fresh question for every day. Adjusted during render, React's pattern for state that follows a prop.
  const [shownDate, setShownDate] = useState<string | undefined>(undefined);
  // Closing counts too (undefined), so reopening the same day starts fresh.
  if (day?.date !== shownDate) {
    setShownDate(day?.date);
    if (day) {
      setChoice(day.defaultHours.length > 0 ? "usual" : "other");
      setHours(day.defaultHours.length > 0 ? day.defaultHours : [{ startTime: "09:00", endTime: "19:00" }]);
      setError(undefined);
    }
  }
  // The last day's failed request must not show on this one.
  const resetOpenDay = openDay.reset;
  useEffect(() => {
    if (day?.date) resetOpenDay();
  }, [day?.date, resetOpenDay]);

  const submit = () => {
    if (!day) return;
    const custom = choice === "other" ? cleanHours(hours) : undefined;
    const problem = custom ? hoursError(custom) : undefined;
    setError(problem);
    if (problem) {
      haptics.error();
      return;
    }
    haptics.confirm();
    openDay.mutate(
      { date: day.date, hours: custom },
      {
        onSuccess: () => {
          haptics.success();
          onOpened?.();
          onClose();
        },
        onError: () => haptics.error(),
      },
    );
  };

  const option = (key: Choice, title: string, subtitle: string, disabled = false) => {
    const selected = choice === key;
    return (
      <GroupRow
        accessibilityRole="radio"
        accessibilityState={{ selected, disabled }}
        leading={
          <SymbolView
            name={selected ? "checkmark.circle.fill" : "circle"}
            size={22}
            tintColor={selected ? colors.accent : colors.textMuted}
          />
        }
        title={title}
        subtitle={subtitle}
        onPress={
          disabled
            ? undefined
            : () => {
                if (selected) return;
                haptics.select();
                setChoice(key);
                setError(undefined);
              }
        }
      />
    );
  };

  return (
    <Sheet visible={!!day} title="פתיחת יום" onClose={onClose}>
      {day ? (
        <>
          <ThemedText variant="title">{dayTitle(day.date)}</ThemedText>

          <PageSection label="עם אילו שעות לפתוח?">
            <Group>
              {option(
                "usual",
                "השעות הרגילות",
                hasUsual ? rangesText(day.defaultHours) : "אין שעות קבועות ליום הזה בשבוע",
                !hasUsual,
              )}
              <GroupSeparator />
              {option("other", "שעות אחרות ליום הזה", "רק היום הזה, השעות הקבועות לא משתנות")}
            </Group>
          </PageSection>

          {choice === "other" ? (
            <Animated.View entering={FadeIn.duration(200)}>
              <PageSection label="השעות של היום">
                <HoursEditor value={hours} onChange={setHours} invalid={!!error} />
              </PageSection>
            </Animated.View>
          ) : null}

          <View style={{ gap: space.md }}>
            {error ? (
              <ThemedText variant="footnote" tone="destructive" accessibilityLiveRegion="polite">
                {error}
              </ThemedText>
            ) : null}
            {openDay.isError ? (
              <Notice title="היום לא נפתח" message={serverErrorMessage(openDay.error, "בדוק את החיבור ונסה שוב.")} />
            ) : null}
            <Button variant="primary" label="פתיחת היום" icon="checkmark" loading={openDay.isPending} onPress={submit} />
            <ThemedText variant="footnote" tone="muted" align="center">
              לקוחות יוכלו לקבוע תור ביום הזה מיד.
            </ThemedText>
          </View>
        </>
      ) : null}
    </Sheet>
  );
}
