import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Link } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { elevation, radius, space, touchTarget, useTheme } from "../../../theme";
import { Badge, Button, Glass, ThemedText } from "../../../ui";

/** The hero's clear glass slab over the shop photo. */
export function HeroGlass({ children }: { children: ReactNode }) {
  return (
    <View style={{ borderRadius: radius.lg, boxShadow: elevation.hero }}>
      <Glass variant="clear" style={{ borderRadius: radius.lg, borderCurve: "continuous", padding: space.xxl, gap: space.lg }}>
        {children}
      </Glass>
    </View>
  );
}

/**
 * The card's first line: the time-of-day greeting with the customer's first
 * name, and an optional badge on the left. The label under it says what the
 * card holds.
 */
export function HeroHeader({ greeting, label, badge }: { greeting: string; label: string; badge?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: space.md }}>
        <ThemedText variant="title" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>
          {greeting}
        </ThemedText>
        {badge ? <Badge label={badge} variant="surface" /> : null}
      </View>
      <ThemedText variant="footnote" tone="muted" chrome>
        {label}
      </ThemedText>
    </View>
  );
}

interface NextBookingHeroProps {
  /** "ערב טוב, עמי" */
  greeting: string;
  time: string;
  date: string;
  service: string;
  countdown: string;
  /** Upcoming bookings after this one. */
  moreCount: number;
  /** Absent when the shop has no address or map link. */
  onNavigate?: () => void;
  onCancel: () => void;
  cancelling: boolean;
  /** A small "קביעת תור נוסף" under the buttons. Absent while online booking is closed. */
  onBookAnother?: () => void;
}

/**
 * The screen's one signature element: the next booking on clear liquid glass
 * over the shop photo, with the time set in the display style.
 */
export function NextBookingHero({
  greeting,
  time,
  date,
  service,
  countdown,
  moreCount,
  onNavigate,
  onCancel,
  cancelling,
  onBookAnother,
}: NextBookingHeroProps) {
  const { colors } = useTheme();
  return (
    <HeroGlass>
      <HeroHeader greeting={greeting} label="התור הבא שלך" badge={countdown} />

      <ThemedText variant="display" selectable accessibilityLabel={`בשעה ${time}`}>
        {time}
      </ThemedText>

      <View style={{ gap: 2 }}>
        <ThemedText variant="headline">{date}</ThemedText>
        <ThemedText variant="subhead" tone="muted">
          {service}
        </ThemedText>
      </View>

      <View style={{ flexDirection: "row-reverse", gap: space.sm, marginTop: space.xs }}>
        {onNavigate ? (
          <Button label="ניווט למספרה" icon="location.fill" accessibilityRole="link" onPress={onNavigate} style={{ flex: 1 }} />
        ) : null}

        {/* Tap opens the bookings; touch and hold opens the native menu (iOS). */}
        <Link href="/(app)/my-bookings" asChild>
          <Link.Trigger>
            <Button
              label="ניהול התור"
              icon="slider.horizontal.3"
              tone="primary"
              loading={cancelling}
              accessibilityHint="לחיצה ארוכה פותחת אפשרויות"
              style={{ flex: 1 }}
            />
          </Link.Trigger>
          <Link.Menu>
            <Link.MenuAction icon="xmark.circle" destructive onPress={onCancel}>
              ביטול התור
            </Link.MenuAction>
          </Link.Menu>
        </Link>
      </View>

      {/* Quiet links under the buttons: more bookings (right) and booking another (left). */}
      {moreCount > 0 || onBookAnother ? (
        <View
          style={{
            flexDirection: "row-reverse",
            alignItems: "center",
            justifyContent: moreCount > 0 && onBookAnother ? "space-between" : "center",
            marginBottom: -space.md,
          }}
        >
          {moreCount > 0 ? (
            <Link href="/(app)/my-bookings" asChild>
              <Pressable accessibilityRole="link" hitSlop={8} style={{ minHeight: touchTarget, justifyContent: "center" }}>
                <ThemedText variant="subhead" tone="accent" chrome align="center">
                  {moreCount === 1 ? "ועוד תור אחד" : `ועוד ${moreCount} תורים`}
                </ThemedText>
              </Pressable>
            </Link>
          ) : null}
          {onBookAnother ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="קביעת תור נוסף"
              hitSlop={8}
              onPress={onBookAnother}
              style={{ minHeight: touchTarget, flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}
            >
              <SymbolView name="plus" tintColor={colors.accent} size={13} weight="semibold" />
              <ThemedText variant="subhead" tone="accent" chrome>
                קביעת תור נוסף
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </HeroGlass>
  );
}

/**
 * A guest's card: a welcome and two large ways in, nothing else. The welcome
 * borrows the logo's voice: thin against bold, between two hairlines, like
 * "— BARBER SHOP —" under the wordmark.
 */
export function GuestHero({ onRegister, onLogin }: { onRegister: () => void; onLogin: () => void }) {
  const { colors } = useTheme();
  const hairline = { flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.accent, opacity: 0.35 };
  return (
    <HeroGlass>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md, paddingVertical: space.sm }}>
        <View style={hairline} />
        <ThemedText variant="largeTitle" accessibilityRole="header" align="center">
          <ThemedText variant="largeTitle" style={{ fontWeight: "200" }}>
            ברוכים{" "}
          </ThemedText>
          <ThemedText variant="largeTitle" tone="accent">
            הבאים
          </ThemedText>
        </ThemedText>
        <View style={hairline} />
      </View>
      <View style={{ gap: space.sm }}>
        <Button variant="primary" label="הרשמה" icon="person.badge.plus" onPress={onRegister} />
        <Button label="התחברות" icon="person.crop.circle" tone="primary" onPress={onLogin} />
      </View>
    </HeroGlass>
  );
}

/**
 * A signed-in customer with nothing booked: a warm, short invitation and one
 * clear way in. The greeting carries the name; one line says when the chair is
 * free (when known); one button opens booking.
 */
export function InviteHero({ greeting, note, onBook }: { greeting: string; note: string; onBook: () => void }) {
  return (
    <HeroGlass>
      <HeroHeader greeting={greeting} label="אין לך תור קרוב" />
      <View style={{ gap: space.sm, paddingVertical: space.sm }}>
        <ThemedText variant="largeTitle" accessibilityRole="header">
          הכיסא מחכה לך
        </ThemedText>
        <ThemedText variant="body" tone="muted">
          {note}
        </ThemedText>
      </View>
      <Button label="קביעת תור" icon="calendar" onPress={onBook} />
    </HeroGlass>
  );
}

/** Holds the hero's place while the bookings load, so nothing jumps. */
export function HeroPlaceholder() {
  return (
    <HeroGlass>
      <View accessibilityLabel="טוען את התור הבא" style={{ height: 236 }} />
    </HeroGlass>
  );
}
