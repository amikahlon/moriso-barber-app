import { useRef } from "react";
import { View, type TextInputInstance } from "react-native";
import { SymbolView } from "../../../ui/Symbol";
import { space, useTheme } from "../../../theme";
import { TextField, ThemedText } from "../../../ui";

type Part = "day" | "month" | "year";
const MAX: Record<Part, number> = { day: 2, month: 2, year: 4 };

/** The form value stays "YYYY-MM-DD" (or "" when empty), exactly as the schema expects. */
const split = (value?: string) => {
  const [year = "", month = "", day = ""] = (value ?? "").split("-");
  return { day, month, year };
};
const join = (parts: Record<Part, string>) =>
  parts.year || parts.month || parts.day ? `${parts.year}-${parts.month}-${parts.day}` : "";

/**
 * Birth date as three short number fields (day, month, year, right to left).
 * Typing a full part moves to the next one; a one-digit day or month is padded
 * on blur. Optional.
 */
export function BirthDateField({
  value,
  onChange,
  onBlur,
  error,
  onDone,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
  /** Called when the year is complete, to move on to the next field. */
  onDone?: () => void;
}) {
  const { colors } = useTheme();
  const parts = split(value);
  const refs = { day: useRef<TextInputInstance>(null), month: useRef<TextInputInstance>(null), year: useRef<TextInputInstance>(null) };
  const next: Record<Part, (() => void) | undefined> = {
    day: () => refs.month.current?.focus(),
    month: () => refs.year.current?.focus(),
    year: onDone,
  };

  const change = (part: Part, text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, MAX[part]);
    onChange(join({ ...parts, [part]: digits }));
    if (digits.length === MAX[part]) next[part]?.();
  };

  const blur = (part: Part) => {
    if (part !== "year" && parts[part].length === 1) {
      onChange(join({ ...parts, [part]: parts[part].padStart(2, "0") }));
    }
    onBlur();
  };

  const field = (part: Part, placeholder: string, label: string) => (
    <TextField
      ref={refs[part]}
      value={parts[part]}
      onChangeText={(text) => change(part, text)}
      onBlur={() => blur(part)}
      placeholder={placeholder}
      accessibilityLabel={`תאריך לידה, ${label}`}
      keyboardType="number-pad"
      maxLength={MAX[part]}
      align="center"
      invalid={!!error}
      style={{ flex: part === "year" ? 1.4 : 1, gap: 0 }}
    />
  );

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: "row-reverse", gap: space.xs }}>
        <ThemedText variant="subhead" chrome style={{ fontWeight: "600" }}>
          תאריך לידה
        </ThemedText>
        <ThemedText variant="subhead" tone="muted" chrome>
          (לא חובה)
        </ThemedText>
      </View>
      <View style={{ flexDirection: "row-reverse", gap: space.sm }}>
        {field("day", "יום", "יום")}
        {field("month", "חודש", "חודש")}
        {field("year", "שנה", "שנה")}
      </View>
      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}>
          <SymbolView name="exclamationmark.circle.fill" tintColor={colors.destructive} size={13} />
          <ThemedText variant="footnote" tone="destructive">
            {error}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}
