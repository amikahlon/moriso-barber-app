/**
 * The customer's profile on the Moriso design system, laid out like iOS
 * Settings: who you are, your details, then the account actions. Deleting
 * the account is a small quiet link at the very bottom, far from sign-out,
 * and it opens its own sheet with a typed confirmation (a tap alone, even
 * by mistake, can never delete an account).
 */
import { useState } from "react";
import { Linking, View } from "react-native";
import { SymbolView } from "../../src/ui/Symbol";

import { radius, space, touchTarget, useTheme } from "../../src/theme";
import { Group, GroupRow, GroupSeparator, Page, PageSection, PressableScale, Surface, ThemedText } from "../../src/ui";
import { DeleteAccountSheet } from "../../src/features/auth/components";
import { useCurrentUserQuery } from "../../src/features/auth/hooks";
import { useAuth } from "../../src/hooks";

const PRIVACY_POLICY_URL = "https://amikahlon.github.io/privacy-policy";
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
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);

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

      <Group>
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

      {/* A small quiet link: needed, but not something a customer looks for. */}
      <PressableScale
        accessibilityRole="link"
        accessibilityLabel="מדיניות פרטיות"
        onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
        hitSlop={8}
        style={{ alignSelf: "center", minHeight: touchTarget, justifyContent: "center", paddingHorizontal: space.lg }}
      >
        <ThemedText variant="caption" tone="muted" chrome align="center" style={{ textDecorationLine: "underline" }}>
          מדיניות פרטיות
        </ThemedText>
      </PressableScale>

      <PressableScale
        onPress={() => setDeleteSheetOpen(true)}
        accessibilityLabel="מחיקת החשבון"
        accessibilityHint="פותח מסך אישור. שום דבר לא נמחק בלחיצה הזו"
        style={{
          alignSelf: "center",
          minHeight: touchTarget,
          justifyContent: "center",
          paddingHorizontal: space.lg,
          // Pushed well below everything else, so it never sits near sign-out.
          marginTop: space.huge * 2,
        }}
      >
        <ThemedText variant="caption" tone="muted" chrome align="center" style={{ fontWeight: "400", opacity: 0.7 }}>
          מחיקת החשבון
        </ThemedText>
      </PressableScale>

      <DeleteAccountSheet visible={deleteSheetOpen} onClose={() => setDeleteSheetOpen(false)} />
    </Page>
  );
}
