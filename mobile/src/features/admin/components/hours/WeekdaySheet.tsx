import { Alert } from "react-native";

import type { DefaultHour } from "../../../../api/schedule.api";
import { haptics } from "../../../../theme";
import { PageSection, Sheet } from "../../../../ui";
import { useDefaultHours } from "../../hooks/useDefaultHours";
import { RangeList } from "./RangeList";
import { TimeRangeForm } from "./TimeRangeForm";
import { byStart, rangeLabel, WEEKDAYS } from "./timeRange";

const PRESETS = [
  { label: "בוקר", start: "09:00", end: "14:00" },
  { label: "צהריים", start: "12:00", end: "18:00" },
  { label: "יום מלא", start: "09:00", end: "19:00" },
];

/** The fixed hours of one weekday, which every open day of that weekday uses by default. */
export function WeekdaySheet({ weekday, onClose }: { weekday: number | null; onClose: () => void }) {
  const { defaultHours, addHour, removeHour } = useDefaultHours();
  const name = WEEKDAYS.find((day) => day.value === weekday)?.label ?? "";
  const hours = byStart(defaultHours.filter((hour) => hour.dayOfWeek === weekday));

  const remove = (hour: DefaultHour) =>
    Alert.alert(`להסיר את ${rangeLabel(hour)} מיום ${name}?`, undefined, [
      { text: "השאר", style: "cancel" },
      {
        text: "הסרה",
        style: "destructive",
        onPress: () =>
          removeHour.mutate(hour.id, {
            onSuccess: () => haptics.success(),
            onError: () => haptics.error(),
          }),
      },
    ]);

  return (
    <Sheet visible={weekday !== null} title={`יום ${name}`} onClose={onClose}>
      <PageSection label="שעות העבודה הקבועות">
        <RangeList ranges={hours} empty={`יום ${name} סגור כברירת מחדל.`} symbol="clock" onRemove={remove} />
      </PageSection>
      <TimeRangeForm
        key={weekday ?? "none"}
        title="הוספת שעות"
        presets={PRESETS}
        submitLabel="הוספת השעות"
        submitting={addHour.isPending}
        onSubmit={(range) => (weekday ? addHour.mutateAsync({ dayOfWeek: weekday, ...range }) : Promise.resolve())}
      />
    </Sheet>
  );
}
