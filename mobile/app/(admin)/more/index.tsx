/**
 * Admin "הגדרות" (route more): who is signed in, the online-booking switch (the one setting
 * that changes what customers can do right now), the less frequent pages,
 * and sign-out.
 */
import { Alert, View } from "react-native";
import { router, type Href } from "expo-router";
import { Image } from "expo-image";
import { SymbolView, type SFSymbol } from "../../../src/ui/Symbol";

import { AppCredit } from "../../../src/features/brand";
import { AdminPage } from "../../../src/features/admin/components/AdminPage";
import { useUpdateSettings } from "../../../src/features/admin/hooks";
import { useCurrentUserQuery } from "../../../src/features/auth/hooks";
import { useSettingsQuery } from "../../../src/features/settings/hooks/useSettingsQuery";
import { useAuth } from "../../../src/hooks";
import { haptics, radius, space, useTheme } from "../../../src/theme";
import { Group, GroupRow, GroupSeparator, PageSection, StaleNotice, ThemedText, Toggle } from "../../../src/ui";

const LOGO = require("../../../assets/new/new-logo-app.png");

const PAGES: { href: Href; label: string; subtitle: string; symbol: SFSymbol }[] = [
  { href: "/(admin)/more/services", label: "שירותים", subtitle: "מחירים, אורך וסדר", symbol: "scissors" },
  { href: "/(admin)/more/alerts", label: "הודעות ללקוחות", subtitle: "מה שמופיע בבית של הלקוחות", symbol: "megaphone" },
  { href: "/(admin)/more/hours", label: "שעות קבועות", subtitle: "השעות הרגילות של כל יום בשבוע", symbol: "clock" },
  { href: "/(admin)/more/settings", label: "פרטי העסק", subtitle: "פרטים, קישורים ומרווח בין תורים", symbol: "gearshape" },
];

export default function AdminMoreScreen() {
  const { colors } = useTheme();
  const { data: user } = useCurrentUserQuery();
  const { signOut, isSigningOut } = useAuth();
  const settings = useSettingsQuery();
  const update = useUpdateSettings();

  // Until the settings arrive the real state is unknown: show that, and keep
  // the switch locked, rather than a guessed "open".
  const known = settings.data !== undefined;
  const bookingOpen = settings.data?.isBookingEnabled ?? false;
  const bookingSubtitle = !known
    ? settings.isError
      ? "לא נטען. בדוק את החיבור ונסה שוב"
      : "טוען…"
    : bookingOpen
      ? "פתוח: לקוחות קובעים תור בעצמם"
      : "סגור: רק אתה קובע תורים";

  const setBookingOpen = (open: boolean) => {
    const save = () =>
      update.mutate(
        { isBookingEnabled: open },
        { onSuccess: () => haptics.success(), onError: () => haptics.error() },
      );
    if (open) return save();
    Alert.alert("לסגור את קביעת התורים באפליקציה?", "לקוחות לא יוכלו לקבוע תור בעצמם עד שתפתח שוב. אתה עדיין יכול לקבוע להם תורים.", [
      { text: "השאר פתוח", style: "cancel" },
      { text: "סגירה", style: "destructive", onPress: save },
    ]);
  };

  return (
    <AdminPage title="הגדרות">
      {/* The booking switch below shows the shop's state: say so if it may be out of date. */}
      <StaleNotice query={settings} />
      <View style={{ alignItems: "center", gap: space.lg, paddingVertical: space.sm }}>
        <Image
          source={LOGO}
          tintColor={colors.accent}
          contentFit="contain"
          accessibilityLabel="Moriso Barber Shop"
          style={{ width: 176, height: 48 }}
        />
        <View style={{ alignItems: "center", gap: space.sm }}>
          <ThemedText variant="title" align="center" numberOfLines={1}>
            {user?.full_name ?? ""}
          </ThemedText>
          <View
            style={{
              flexDirection: "row-reverse",
              alignItems: "center",
              gap: space.xs,
              paddingHorizontal: space.md,
              paddingVertical: space.xs,
              borderRadius: radius.capsule,
              backgroundColor: colors.surfaceMuted,
            }}
          >
            <SymbolView name="checkmark.seal.fill" size={13} tintColor={colors.accent} />
            <ThemedText variant="caption" tone="accent" chrome style={{ fontWeight: "600" }}>
              מנהל המספרה
            </ThemedText>
          </View>
        </View>
      </View>

      <PageSection label="קביעת תורים">
        <Group>
          <GroupRow
            leading={
              known ? (
                <SymbolView name={bookingOpen ? "calendar.badge.checkmark" : "calendar.badge.minus"} size={18} tintColor={bookingOpen ? colors.accent : colors.destructive} />
              ) : (
                <SymbolView name="calendar" size={18} tintColor={colors.textMuted} />
              )
            }
            title="קביעה באפליקציה"
            subtitle={bookingSubtitle}
            trailing={
              <Toggle
                value={bookingOpen}
                onChange={setBookingOpen}
                disabled={!known || update.isPending}
                accessibilityLabel="קביעת תורים באפליקציה"
              />
            }
          />
        </Group>
        {update.isError ? (
          <ThemedText variant="footnote" tone="destructive" style={{ paddingHorizontal: space.lg }}>
            השינוי לא נשמר. נסה שוב.
          </ThemedText>
        ) : null}
      </PageSection>

      <PageSection label="ניהול">
        <Group>
          {PAGES.map((page, index) => (
            <View key={page.label}>
              {index > 0 ? <GroupSeparator /> : null}
              <GroupRow
                leading={<SymbolView name={page.symbol} size={18} tintColor={colors.accent} />}
                title={page.label}
                subtitle={page.subtitle}
                chevron
                onPress={() => router.push(page.href)}
              />
            </View>
          ))}
        </Group>
      </PageSection>

      <Group>
        <GroupRow
          leading={<SymbolView name="rectangle.portrait.and.arrow.right" tintColor={colors.destructive} size={18} />}
          title={
            <ThemedText variant="body" tone="destructive">
              {isSigningOut ? "מתנתק..." : "התנתקות"}
            </ThemedText>
          }
          accessibilityLabel="התנתקות"
          onPress={isSigningOut ? undefined : () => void signOut()}
        />
      </Group>

      <AppCredit />
    </AdminPage>
  );
}
