import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import type { HoursRange } from "../../../../api/schedule.api";
import { space } from "../../../../theme";
import { Button, IconButton, TextField, ThemedText } from "../../../../ui";
import { isTime, overlaps } from "../../model";
import { normalizeTime } from "../hours/timeRange";

/** At most this many ranges a day (the server's limit). */
const MAX_RANGES = 6;

/** Why these hours can't be saved, in the admin's words, or undefined when they can. */
export function hoursError(ranges: HoursRange[]): string | undefined {
  if (ranges.length === 0) return "הוסף לפחות טווח שעות אחד.";
  if (ranges.some((range) => !isTime(range.startTime) || !isTime(range.endTime))) return "שעה בפורמט 09:00.";
  if (ranges.some((range) => range.startTime >= range.endTime)) return "שעת הסיום אחרי שעת ההתחלה.";
  const sorted = [...ranges].sort((a, b) => a.startTime.localeCompare(b.startTime));
  if (sorted.some((range, index) => index > 0 && overlaps(sorted[index - 1], range))) return "יש טווחים חופפים.";
  return undefined;
}

/** Ranges tidied for the server: normalized times, earliest first. */
export const cleanHours = (ranges: HoursRange[]) =>
  ranges
    .map((range) => ({ startTime: normalizeTime(range.startTime), endTime: normalizeTime(range.endTime) }))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

/**
 * A whole day's working hours as editable ranges ("09:00 עד 13:00"), each
 * removable, plus "הוספת טווח" for a split day. Controlled: the caller keeps
 * the list and validates with `hoursError` before saving.
 */
export function HoursEditor({
  value,
  onChange,
  invalid,
}: {
  value: HoursRange[];
  onChange: (next: HoursRange[]) => void;
  invalid?: boolean;
}) {
  const update = (index: number, patch: Partial<HoursRange>) =>
    onChange(value.map((range, i) => (i === index ? { ...range, ...patch } : range)));

  const tidy = (index: number) => {
    const range = value[index];
    update(index, { startTime: normalizeTime(range.startTime), endTime: normalizeTime(range.endTime) });
  };

  const addRange = () => {
    const last = value[value.length - 1];
    onChange([...value, last && isTime(last.endTime) ? { startTime: last.endTime, endTime: "" } : { startTime: "", endTime: "" }]);
  };

  return (
    <View style={{ gap: space.md }}>
      {value.map((range, index) => (
        <Animated.View key={index} entering={index > 0 ? FadeIn.duration(200) : undefined}>
          <View style={{ flexDirection: "row-reverse", alignItems: "flex-end", gap: space.md }}>
            <TextField
              label="משעה"
              value={range.startTime}
              onChangeText={(startTime) => update(index, { startTime })}
              onBlur={() => tidy(index)}
              placeholder="09:00"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              align="center"
              invalid={invalid}
              style={{ flex: 1 }}
            />
            <ThemedText tone="muted" style={{ paddingBottom: space.md }}>
              עד
            </ThemedText>
            <TextField
              label="עד שעה"
              value={range.endTime}
              onChangeText={(endTime) => update(index, { endTime })}
              onBlur={() => tidy(index)}
              placeholder="19:00"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              align="center"
              invalid={invalid}
              style={{ flex: 1 }}
            />
            {value.length > 1 ? (
              <View style={{ paddingBottom: space.xs }}>
                <IconButton
                  symbol="minus"
                  tone="destructive"
                  label={`הסרת הטווח ${range.startTime || "החדש"}`}
                  onPress={() => onChange(value.filter((_, i) => i !== index))}
                />
              </View>
            ) : null}
          </View>
        </Animated.View>
      ))}
      {value.length < MAX_RANGES ? (
        <Button variant="plain" icon="plus" label="הוספת טווח (למשל אחרי הפסקה)" onPress={addRange} style={{ alignSelf: "flex-end" }} />
      ) : null}
    </View>
  );
}
