/**
 * "ניהול החשבון", one level below the profile, where apps keep the rare and
 * final account actions (iOS Settings, WhatsApp, Instagram). Deleting the
 * account is a red row in its own group with what it means spelled out
 * under it, and it opens a sheet with a typed confirmation: two steps and a
 * typed word, so it is easy to find on purpose and hard to hit by mistake.
 * The privacy policy is a small quiet link at the bottom.
 */
import { useState } from "react";
import { Linking } from "react-native";

import { SymbolView } from "../../../src/ui/Symbol";
import { space, touchTarget, useTheme } from "../../../src/theme";
import { BackButton, Group, GroupRow, Page, PageSection, PressableScale, ThemedText } from "../../../src/ui";
import { DeleteAccountSheet } from "../../../src/features/auth/components";

const PRIVACY_POLICY_URL = "https://amikahlon.github.io/privacy-policy";

export default function AccountScreen() {
  const { colors } = useTheme();
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);

  return (
    <Page title="ניהול החשבון" header={<BackButton label="פרופיל" href="/(app)/profile" />}>
      <PageSection label="מחיקת החשבון">
        <Group>
          <GroupRow
            leading={<SymbolView name="trash" tintColor={colors.destructive} size={20} />}
            title={
              <ThemedText variant="body" tone="destructive">
                מחיקת החשבון
              </ThemedText>
            }
            accessibilityLabel="מחיקת החשבון"
            accessibilityHint="פותח מסך אישור. שום דבר לא נמחק בלחיצה הזו"
            onPress={() => setDeleteSheetOpen(true)}
          />
        </Group>
        <ThemedText variant="footnote" tone="muted" style={{ paddingHorizontal: space.lg }}>
          המחיקה מסירה את הפרטים שלך, את כל התורים שלך ואת כרטיסיית הניקובים. אי אפשר לשחזר אותם אחר כך.
        </ThemedText>
      </PageSection>

      <PressableScale
        accessibilityRole="link"
        accessibilityLabel="מדיניות פרטיות"
        accessibilityHint="נפתח בדפדפן"
        onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
        hitSlop={8}
        style={{ alignSelf: "center", minHeight: touchTarget, justifyContent: "center", paddingHorizontal: space.lg }}
      >
        <ThemedText variant="caption" tone="muted" chrome align="center" style={{ textDecorationLine: "underline" }}>
          מדיניות פרטיות
        </ThemedText>
      </PressableScale>

      <DeleteAccountSheet visible={deleteSheetOpen} onClose={() => setDeleteSheetOpen(false)} />
    </Page>
  );
}
