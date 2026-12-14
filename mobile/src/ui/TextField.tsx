import { useState, type Ref } from "react";
import { Pressable, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { SymbolView } from "expo-symbols";
import { radius, selectTransition, space, touchTarget, type, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

export interface TextFieldProps extends Omit<TextInputProps, "style" | "secureTextEntry"> {
  ref?: Ref<TextInputInstance>;
  /** Always above the field, never a placeholder standing in for it. */
  label?: string;
  /** Marks the field "(לא חובה)". Required is the default and carries no mark. */
  optional?: boolean;
  /** Shown under the field before anything goes wrong (rules up front, e.g. "לפחות 8 תווים"). */
  helper?: string;
  /** Replaces the helper; turns the border red and is announced. */
  error?: string;
  /** Red border without a message (part of a group whose message shows once, below it). */
  invalid?: boolean;
  /** A password field: hidden text with a show/hide toggle. */
  password?: boolean;
  align?: "right" | "center";
  style?: StyleProp<ViewStyle>;
}

/**
 * The text field: label above, a flat white box (coffee outline on focus, red
 * on error), helper or error below. Autofill, keyboard type and return key are
 * the caller's job: every field must set them.
 */
export function TextField({
  ref,
  label,
  optional = false,
  helper,
  error,
  invalid = false,
  password = false,
  align = "right",
  style,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error || invalid ? colors.destructive : focused ? colors.accent : "transparent";

  return (
    <View style={[{ gap: space.sm }, style]}>
      {label ? (
        <View style={{ flexDirection: "row-reverse", gap: space.xs }}>
          <ThemedText variant="subhead" chrome style={{ fontWeight: "600" }}>
            {label}
          </ThemedText>
          {optional ? (
            <ThemedText variant="subhead" tone="muted" chrome>
              (לא חובה)
            </ThemedText>
          ) : null}
        </View>
      ) : null}

      <Animated.View
        style={[
          {
            minHeight: 52,
            flexDirection: "row-reverse",
            alignItems: "center",
            borderRadius: radius.md,
            borderCurve: "continuous",
            borderWidth: 1.5,
            borderColor,
            backgroundColor: colors.surface,
            paddingHorizontal: space.lg,
          },
          selectTransition,
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? inputProps.placeholder}
          accessibilityHint={error}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          secureTextEntry={password && !revealed}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            type.body,
            {
              flex: 1,
              minWidth: 0, // web inputs have an intrinsic width that would overflow narrow fields
              alignSelf: "stretch",
              color: colors.textPrimary,
              textAlign: align,
              writingDirection: "rtl",
              paddingVertical: space.md,
            },
          ]}
          {...inputProps}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "הסתרת הסיסמה" : "הצגת הסיסמה"}
            onPress={() => setRevealed((value) => !value)}
            hitSlop={8}
            style={{ width: touchTarget, height: touchTarget, alignItems: "center", justifyContent: "center", marginLeft: -space.md }}
          >
            <SymbolView name={revealed ? "eye.slash" : "eye"} tintColor={colors.textMuted} size={18} />
          </Pressable>
        ) : null}
      </Animated.View>

      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}>
          <SymbolView name="exclamationmark.circle.fill" tintColor={colors.destructive} size={13} />
          <ThemedText variant="footnote" tone="destructive">
            {error}
          </ThemedText>
        </View>
      ) : helper ? (
        <ThemedText variant="footnote" tone="muted">
          {helper}
        </ThemedText>
      ) : null}
    </View>
  );
}
