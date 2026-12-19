/**
 * The customer's profile on the Moriso design system, laid out like iOS
 * Settings: who you are, your details, then account management and
 * sign-out. Deleting the account and the privacy policy live one level down,
 * in "ניהול החשבון" (./account), deletion behind a typed confirmation, so
 * nothing on this page can delete an account by mistake.
 */
import { View } from "react-native";
import { router } from "expo-router";
import { SymbolView } from "../../../src/ui/Symbol";

import { radius, space, useTheme } from "../../../src/theme";
import { Group, GroupRow, GroupSeparator, Page, PageSection, Surface, ThemedText } from "../../../src/ui";
import { useCurrentUserQuery } from "../../../src/features/auth/hooks";
import { useAuth } from "../../../src/hooks";

const AVATAR_SIZE = 56;

const formatBirthDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" }) : null;

/** A label and its value, iOS Settings style (label right, value trailing). */
function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <GroupRow
      title={<ThemedText variant="body">{label}</ThemedText>}
      trailing={
        <ThemedText variant="body" tone="muted" selectable numberOfLines={1} style={{ flexShrink: 1, maxWidth: "60%" }}>
          {value || "לא הוזן"}
        </ThemedText>
      }
      accessibilityLabel={`${label}: ${value || "לא הוזן"}`}
    />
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
        <View accessible accessibilityLabel="טוען את הפרופיל">
          <Surface style={{ height: AVATAR_SIZE + space.xxl * 2 }} />
        </View>
      </Page>
    );
  }

  return (
    <Page title="פרופיל">
      {/* Who you are: the avatar is wider than a row's icon column, so this is its own row. */}
      <Surface
        accessible
        accessibilityLabel={`${name}, ${user?.email ?? ""}`}
        style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.lg }}
      >
        <View
          style={{
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            borderRadius: radius.capsule,
            backgroundColor: colors.surfaceMuted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ThemedText variant="title" tone="accent" chrome align="center">
            {name[0]}
          </ThemedText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="title" numberOfLines={1}>
            {name}
          </ThemedText>
          {user?.email ? (
            <ThemedText variant="subhead" tone="muted" numberOfLines={1}>
              {user.email}
            </ThemedText>
          ) : null}
        </View>
      </Surface>

      <PageSection label="פרטים אישיים">
        <Group>
          <DetailRow label="טלפון" value={user?.phone} />
          <GroupSeparator />
          <DetailRow label="אימייל" value={user?.email} />
          {birthDate ? (
            <>
              <GroupSeparator />
              <DetailRow label="תאריך לידה" value={birthDate} />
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
          <GroupSeparator />
          <GroupRow
            leading={<SymbolView name="rectangle.portrait.and.arrow.right" tintColor={colors.accent} size={20} />}
            title={
              <ThemedText variant="body" tone="accent">
                {isSigningOut ? "מתנתק..." : "התנתקות"}
              </ThemedText>
            }
            onPress={isSigningOut ? undefined : () => void signOut()}
          />
        </Group>
      </PageSection>
    </Page>
  );
}
