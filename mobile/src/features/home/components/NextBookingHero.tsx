import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Link } from "expo-router";
import { SymbolView } from "../../../ui/Symbol";
import { elevation, radius, space, touchTarget, useTheme } from "../../../theme";
import { Badge, BrandTitle, Button, Glass, PressableScale, ThemedText } from "../../../ui";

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
 * The card's head: the time-of-day greeting in the brand's two weights
 * ("ערב טוב," thin, the first name bold coffee), like the page titles, then a
 * small coffee label saying what the card holds.
 */
export function HeroHeader({ greeting, label }: { greeting: string; label: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <BrandTitle title={greeting} variant="title" />
      <ThemedText variant="caption" tone="accent" chrome style={{ fontWeight: "700", letterSpacing: 0.4 }}>
        {label}
      </ThemedText>
    </View>
  );
}

/**
 * The next booking as a ticket on the glass (the Wallet / boarding-pass
 * idiom): a white slip with the time large and the countdown beside it, the
 * day under it, a dashed tear line, and the service on the stub.
 */
function BookingTicket({
  time,
  date,
  service,
  countdown,
  onNavigate,
  onCall,
}: {
  time: string;
  date: string;
  service: string;
  countdown: string;
  onNavigate?: () => void;
  onCall?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        borderRadius: radius.md,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        boxShadow: elevation.soft,
        overflow: "hidden",
      }}
    >
      <View accessible accessibilityLabel={`${date} בשעה ${time}, ${countdown}`} style={{ padding: space.lg, gap: space.xs }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "flex-start", justifyContent: "space-between", gap: space.md }}>
          <ThemedText variant="display" selectable>
            {time}
          </ThemedText>
          <View style={{ paddingTop: space.sm }}>
            <Badge label={countdown} variant="accent" />
          </View>
        </View>
        <ThemedText variant="headline">{date}</ThemedText>
      </View>

      {/* The tear line between the slip and its stub. */}
      <View style={{ marginHorizontal: space.lg, borderTopWidth: 1, borderStyle: "dashed", borderColor: colors.border }} />

      {/* The stub: the service, and the shop's contacts as two quiet round icons. */}
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md }}>
        {service ? <SymbolView name="scissors" tintColor={colors.accent} size={16} /> : null}
        <ThemedText variant="subhead" numberOfLines={1} style={{ flex: 1, fontWeight: "600" }}>
          {service}
        </ThemedText>
        {onNavigate ? <StubIcon symbol="location.fill" label="ניווט למספרה" onPress={onNavigate} /> : null}
        {onCall ? <StubIcon symbol="phone.fill" label="חיוג למספרה" onPress={onCall} /> : null}
      </View>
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
  /** Absent when the shop has no phone number. */
  onCall?: () => void;
  onCancel: () => void;
  cancelling: boolean;
  /** A small "קביעת תור נוסף" under the buttons. Absent while online booking is closed. */
  onBookAnother?: () => void;
}

const STUB_ICON = 36;

/** A contact on the ticket's stub: a small round icon (44pt to the touch). */
function StubIcon({ symbol, label, onPress }: { symbol: "location.fill" | "phone.fill"; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={{
        width: STUB_ICON,
        height: STUB_ICON,
        borderRadius: radius.capsule,
        backgroundColor: colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SymbolView name={symbol} tintColor={colors.accent} size={15} />
    </PressableScale>
  );
}

/**
 * The screen's one signature element: the next booking on clear liquid glass
 * over the shop photo, as a ticket with the time set in the display style.
 */
export function NextBookingHero({
  greeting,
  time,
  date,
  service,
  countdown,
  moreCount,
  onNavigate,
  onCall,
  onCancel,
  cancelling,
  onBookAnother,
}: NextBookingHeroProps) {
  const { colors } = useTheme();
  return (
    <HeroGlass>
      <HeroHeader greeting={greeting} label="התור הבא שלך" />

      <BookingTicket time={time} date={date} service={service} countdown={countdown} onNavigate={onNavigate} onCall={onCall} />

      {/* One quiet line of type under the ticket, no boxes: the bookings on the
          right (with how many more, if any), booking another on the left. */}
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginVertical: -space.sm }}>
        {/* Tap opens the bookings; touch and hold opens the native menu (iOS). */}
        <Link href="/(app)/my-bookings" asChild>
          <Link.Trigger>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={moreCount > 0 ? `ניהול תורים, ועוד ${moreCount}` : "ניהול תורים"}
              accessibilityHint="לחיצה ארוכה פותחת אפשרויות"
              hitSlop={8}
              style={{ minHeight: touchTarget, flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}
            >
              <ThemedText variant="subhead" tone="accent" chrome style={{ fontWeight: "600" }}>
                {cancelling ? "מבטל..." : "ניהול תורים"}
              </ThemedText>
              {moreCount > 0 && !cancelling ? (
                <ThemedText variant="subhead" tone="muted" chrome>
                  {`· עוד ${moreCount}`}
                </ThemedText>
              ) : null}
              <SymbolView name="chevron.left" tintColor={colors.accent} size={12} weight="semibold" />
            </Pressable>
          </Link.Trigger>
          <Link.Menu>
            <Link.MenuAction icon="xmark.circle" destructive onPress={onCancel}>
              ביטול התור
            </Link.MenuAction>
          </Link.Menu>
        </Link>
        {onBookAnother ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="קביעת תור נוסף"
            hitSlop={8}
            onPress={onBookAnother}
            style={{ minHeight: touchTarget, flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}
          >
            <SymbolView name="plus" tintColor={colors.accent} size={13} weight="semibold" />
            <ThemedText variant="subhead" tone="accent" chrome style={{ fontWeight: "600" }}>
              תור נוסף
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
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
        <BrandTitle title="הכיסא מחכה לך" />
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
