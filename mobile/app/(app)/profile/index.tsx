/**
 * The customer's profile on the Moriso design system: who you are, your
 * details, then account management and sign-out. Deleting the account and the
 * privacy policy live one level down, in "ניהול החשבון" (./account), deletion
 * behind a typed confirmation, so nothing on this page can delete an account
 * by mistake.
 *
 * Kept light on purpose: the identity header is type on the cream background
 * (no box), the one signature is the initial on a solid coffee disc inside a
 * thin halo ring, and the details read like a contact card (a quiet glyph,
 * a small label over the value).
 */
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { SymbolView, type SFSymbol } from "../../../src/ui/Symbol";

import { radius, rowIconColumn, rowSeparatorInset, space, useTheme } from "../../../src/theme";
import { Group, GroupRow, Page, PageSection, Surface, ThemedText } from "../../../src/ui";
import { useCurrentUserQuery } from "../../../src/features/auth/hooks";
import { useAuth } from "../../../src/hooks";

const AVATAR_SIZE = 80;
const HALO_GAP = 4;
const birthDateFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });

const formatBirthDate = (value?: string | null) => (value ? birthDateFormat.format(new Date(value)) : null);

/** A hairline between contact-card rows, starting at the text (after the glyph column). */
function Hairline() {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginRight: rowSeparatorInset }} />;
}

/** Contact-card style: a quiet glyph, then a small muted label over the value. */
function DetailRow({ icon, label, value }: { icon: SFSymbol; label: string; value?: string | null }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value || "לא הוזן"}`}
      style={{
        flexDirection: "row-reverse",
        alignItems: "center",
        gap: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        minHeight: 60,
      }}
    >
      <View style={{ width: rowIconColumn, alignItems: "center" }}>
        <SymbolView name={icon} tintColor={colors.accent} size={18} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText variant="caption" tone="muted" chrome>
          {label}
        </ThemedText>
        <ThemedText variant="body" tone={value ? "primary" : "muted"} selectable numberOfLines={1}>
          {value || "לא הוזן"}
        </ThemedText>
      </View>
    </View>
  );
}

/** Who you are: the initial on a coffee disc with a thin halo ring, the name, then the email. */
function Identity({ name, email }: { name: string; email?: string | null }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={email ? `${name}, ${email}` : name}
      style={{ alignItems: "center", gap: space.md, paddingTop: space.sm }}
    >
      <View
        style={{
          padding: HALO_GAP,
          borderRadius: radius.capsule,
          borderWidth: 1,
          borderColor: colors.accent,
        }}
      >
        <View
          style={{
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            borderRadius: radius.capsule,
            backgroundColor: colors.accent,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ThemedText
            variant="title"
            tone="onAccent"
            align="center"
            maxFontSizeMultiplier={1}
            style={{ fontSize: 36, lineHeight: 42, fontWeight: "300" }}
          >
            {name[0]}
          </ThemedText>
        </View>
      </View>
      <View style={{ alignItems: "center", gap: 2, alignSelf: "stretch" }}>
        <ThemedText variant="title" align="center" numberOfLines={1}>
          {name}
        </ThemedText>
        {email ? (
          <ThemedText variant="subhead" tone="muted" align="center" numberOfLines={1}>
            {email}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { colors } = useTheme();
  const currentUserQuery = useCurrentUserQuery();
  const { signOut, isSigningOut } = useAuth();

  const user = currentUserQuery.data;
  const name = user?.full_name?.trim() || "משתמש";
  const birthDate = formatBirthDate(user?.birthDate ?? user?.birth_date);

  if (currentUserQuery.isLoading) {
    return (
      <Page title="פרופיל">
        <View accessible accessibilityLabel="טוען את הפרופיל" style={{ gap: space.xxl }}>
          <View style={{ alignItems: "center", gap: space.md, paddingTop: space.sm }}>
            <View
              style={{
                width: AVATAR_SIZE + (HALO_GAP + 1) * 2,
                height: AVATAR_SIZE + (HALO_GAP + 1) * 2,
                borderRadius: radius.capsule,
                backgroundColor: colors.surface,
              }}
            />
            <View style={{ width: 140, height: 22, borderRadius: radius.sm, backgroundColor: colors.surface }} />
          </View>
          <Surface style={{ height: 60 * 2 }} />
        </View>
      </Page>
    );
  }

  return (
    <Page title="פרופיל">
      <Identity name={name} email={user?.email} />

      <PageSection label="פרטים אישיים">
        <Group>
          <DetailRow icon="phone" label="טלפון" value={user?.phone} />
          <Hairline />
          <DetailRow icon="envelope" label="אימייל" value={user?.email} />
          {birthDate ? (
            <>
              <Hairline />
              <DetailRow icon="gift" label="תאריך לידה" value={birthDate} />
            </>
          ) : null}
        </Group>
      </PageSection>

      <PageSection label="חשבון">
        <Group>
          <GroupRow
            leading={<SymbolView name="person.text.rectangle" tintColor={colors.accent} size={20} />}
            title={<ThemedText variant="body">ניהול החשבון</ThemedText>}
            chevron
            onPress={() => router.push("/(app)/profile/account")}
          />
        </Group>
      </PageSection>

      {/* Sign-out stands alone, iOS Settings style: the logout glyph and one word, centered. */}
      <Group>
        <GroupRow
          title={
            <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: space.sm }}>
              <SymbolView name="rectangle.portrait.and.arrow.right" tintColor={colors.accent} size={18} />
              <ThemedText variant="body" tone="accent" style={{ fontWeight: "600" }}>
                {isSigningOut ? "מתנתק..." : "התנתקות"}
              </ThemedText>
            </View>
          }
          accessibilityLabel="התנתקות"
          accessibilityState={{ busy: isSigningOut, disabled: isSigningOut }}
          onPress={isSigningOut ? undefined : () => void signOut()}
        />
      </Group>
    </Page>
  );
}
