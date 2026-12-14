import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type AccessibilityState } from "react-native";
import { SymbolView } from "expo-symbols";
import { radius, rowIconColumn, rowSeparatorInset, space, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

/** iOS inset-grouped list: one flat white sheet, hairline rows, no shadow. */
export function Group({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, borderCurve: "continuous", overflow: "hidden" }}>
      {children}
    </View>
  );
}

/** A hairline between rows. It starts after the icon column unless `full`. */
export function GroupSeparator({ full = false }: { full?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginRight: full ? 0 : rowSeparatorInset }}
    />
  );
}

interface GroupRowProps {
  /** A string renders as a headline; pass a node for mixed styling. */
  title: ReactNode;
  subtitle?: string;
  /** Lines the subtitle may take (default 1). More for real descriptions, like a service's. */
  subtitleLines?: number;
  /** A naked SF Symbol or a status dot, centered in a fixed column. Never a tinted chip. */
  leading?: ReactNode;
  trailing?: ReactNode;
  /**
   * A control at the row's end (a toggle, a call button) on a row that also has `onPress`.
   * It sits beside the pressable area, never inside it: a button inside a button breaks
   * VoiceOver (the inner control is unreachable) and is invalid on web.
   */
  trailingAction?: ReactNode;
  /** Only for rows that push a screen. */
  chevron?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  /** "radio" when the group is a single choice (a service picker). */
  accessibilityRole?: "button" | "radio" | "link";
}

/** A list row: leading icon, title and subtitle, trailing value. Pressed rows highlight, never scale. */
export function GroupRow({
  title,
  subtitle,
  subtitleLines = 1,
  leading,
  trailing,
  trailingAction,
  chevron = false,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  accessibilityRole = "button",
}: GroupRowProps) {
  const { colors } = useTheme();
  const [pressed, setPressed] = useState(false);

  const content = (
    <>
      {leading ? <View style={{ width: rowIconColumn, alignItems: "center" }}>{leading}</View> : null}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === "string" ? (
          <ThemedText variant="headline" numberOfLines={1}>
            {title}
          </ThemedText>
        ) : (
          title
        )}
        {subtitle ? (
          <ThemedText variant="footnote" tone="muted" numberOfLines={subtitleLines}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {trailing}
      {chevron ? <SymbolView name="chevron.left" tintColor={colors.textMuted} size={13} weight="semibold" /> : null}
    </>
  );

  const rowStyle = {
    minHeight: 56,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  } as const;

  if (!onPress) {
    return (
      <View accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel} style={rowStyle}>
        {content}
        {trailingAction}
      </View>
    );
  }
  if (trailingAction) {
    // The highlight lives on the wrapper, so the whole row lights up while only the content is pressable.
    return (
      <View
        style={{
          flexDirection: "row-reverse",
          alignItems: "center",
          paddingLeft: space.lg,
          backgroundColor: pressed ? colors.surfaceMuted : "transparent",
        }}
      >
        <Pressable
          accessibilityRole={accessibilityRole}
          accessibilityLabel={accessibilityLabel ?? (typeof title === "string" ? title : undefined)}
          accessibilityHint={accessibilityHint}
          accessibilityState={accessibilityState}
          onPress={onPress}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={[rowStyle, { flex: 1, paddingLeft: space.md }]}
        >
          {content}
        </Pressable>
        {trailingAction}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? (typeof title === "string" ? title : undefined)}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={({ pressed }) => [rowStyle, { backgroundColor: pressed ? colors.surfaceMuted : "transparent" }]}
    >
      {content}
    </Pressable>
  );
}
