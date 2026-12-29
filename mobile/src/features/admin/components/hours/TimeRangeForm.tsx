import { useRef, useState } from "react";
import { View } from "react-native";

import { haptics, space } from "../../../../theme";
import { Button, Chip, Notice, Surface, TextField, ThemedText } from "../../../../ui";
import { normalizeTime, rangeError, type RangePreset } from "./timeRange";

/**
 * Adds one time range: a preset fills both fields, or type them. Errors show
 * under the fields; a failed save shows a notice and keeps what was typed.
 */
export function TimeRangeForm({
  title,
  presets,
  submitLabel,
  onSubmit,
  submitting,
}: {
  title: string;
  presets: RangePreset[];
  submitLabel: string;
  /** Resolve `false` when the caller backed out (nothing added, fields kept). */
  onSubmit: (range: { startTime: string; endTime: string }) => Promise<unknown>;
  submitting: boolean;
}) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState<string>();
  const [failed, setFailed] = useState(false);

  /** Set the moment a save is sent: a fast double tap must not save twice. */
  const inFlight = useRef(false);

  const submit = async () => {
    if (inFlight.current) return;
    const startTime = normalizeTime(start);
    const endTime = normalizeTime(end);
    setStart(startTime);
    setEnd(endTime);
    const problem = rangeError(startTime, endTime);
    setError(problem);
    if (problem) {
      haptics.error();
      return;
    }
    setFailed(false);
    inFlight.current = true;
    try {
      if ((await onSubmit({ startTime, endTime })) === false) return;
      haptics.success();
      setStart("");
      setEnd("");
    } catch {
      haptics.error();
      setFailed(true);
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <View style={{ gap: space.lg }}>
      <ThemedText variant="headline">{title}</ThemedText>
      <Surface padded={false} style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: space.xs, padding: space.xs }}>
        {presets.map((preset) => (
          <Chip
            key={preset.label}
            label={`${preset.label} \u2066${preset.start}-${preset.end}\u2069`}
            selected={start === preset.start && end === preset.end}
            onSelect={() => {
              setStart(preset.start);
              setEnd(preset.end);
              setError(undefined);
            }}
          />
        ))}
      </Surface>
      <View style={{ flexDirection: "row-reverse", gap: space.md }}>
        <TextField
          label="משעה"
          value={start}
          onChangeText={setStart}
          placeholder="09:00"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          align="center"
          invalid={!!error}
          style={{ flex: 1 }}
        />
        <TextField
          label="עד שעה"
          value={end}
          onChangeText={setEnd}
          placeholder="18:00"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          align="center"
          invalid={!!error}
          style={{ flex: 1 }}
        />
      </View>
      {error ? (
        <ThemedText variant="footnote" tone="destructive" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}
      {failed ? <Notice title="ההוספה לא עברה" message="ייתכן שהטווח חופף לטווח קיים. בדוק ונסה שוב." /> : null}
      <Button variant="primary" label={submitLabel} loading={submitting} onPress={submit} />
    </View>
  );
}
