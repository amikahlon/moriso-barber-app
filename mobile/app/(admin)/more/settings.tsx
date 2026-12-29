import { useState } from "react";
import { View, type KeyboardTypeOptions, type TextInputProps } from "react-native";

import { AdminPage } from "../../../src/features/admin/components/AdminPage";
import { useUpdateSettings } from "../../../src/features/admin/hooks";
import { useSettingsQuery } from "../../../src/features/settings/hooks/useSettingsQuery";
import { haptics, space } from "../../../src/theme";
import type { BusinessSettings } from "../../../src/types";
import { Button, IconButton, LoadFailed, LogoLoader, Notice, PageSection, StaleNotice, Surface, TextField, ThemedText } from "../../../src/ui";

type TextKey = "businessName" | "phone" | "address" | "googleMapsUrl" | "instagramUrl" | "facebookUrl" | "logoUrl";

interface Field {
  key: TextKey;
  label: string;
  placeholder: string;
  keyboardType?: KeyboardTypeOptions;
  textContentType?: TextInputProps["textContentType"];
  autoComplete?: TextInputProps["autoComplete"];
}

const url = { keyboardType: "url", textContentType: "URL", autoComplete: "url" } as const;

const sections: { label: string; fields: Field[] }[] = [
  {
    label: "פרטי העסק",
    fields: [
      { key: "businessName", label: "שם העסק", placeholder: "מספרת מוריסו", textContentType: "organizationName", autoComplete: "off" },
      { key: "phone", label: "טלפון", placeholder: "050-000-0000", keyboardType: "phone-pad", textContentType: "telephoneNumber", autoComplete: "tel" },
      { key: "address", label: "כתובת", placeholder: "רחוב ומספר, עיר", textContentType: "fullStreetAddress", autoComplete: "street-address" },
      { key: "googleMapsUrl", label: "קישור לניווט", placeholder: "https://maps.google.com", ...url },
    ],
  },
  {
    label: "רשתות ולוגו",
    fields: [
      { key: "instagramUrl", label: "אינסטגרם", placeholder: "https://instagram.com/moriso", ...url },
      { key: "facebookUrl", label: "פייסבוק", placeholder: "https://facebook.com", ...url },
      { key: "logoUrl", label: "קישור ללוגו", placeholder: "https://", ...url },
    ],
  },
];

const INTERVAL_STEP = 15;

export default function AdminSettingsScreen() {
  const settingsQuery = useSettingsQuery();
  const { data: settings, isLoading, isLoadingError, refetch } = settingsQuery;
  const update = useUpdateSettings();
  const [form, setForm] = useState<Partial<BusinessSettings>>({});
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  // The form follows the saved settings whenever they load or change.
  // Adjusted during render, React's pattern for state that follows a prop.
  const [syncedWith, setSyncedWith] = useState<BusinessSettings | undefined>(undefined);
  if (settings && settings !== syncedWith) {
    setSyncedWith(settings);
    setForm(settings);
    setDirty(false);
  }

  const change = <K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaved(false);
  };

  const interval = Number(form.slotIntervalMinutes ?? 30);
  const stepInterval = (direction: 1 | -1) => {
    const rounded = Math.max(INTERVAL_STEP, Math.round(interval / INTERVAL_STEP) * INTERVAL_STEP);
    const next = Math.min(120, Math.max(INTERVAL_STEP, rounded + direction * INTERVAL_STEP));
    if (next === interval) return;
    haptics.select();
    change("slotIntervalMinutes", next);
  };

  const save = () => {
    update.mutate(
      {
        businessName: form.businessName,
        phone: form.phone,
        address: form.address,
        googleMapsUrl: form.googleMapsUrl,
        instagramUrl: form.instagramUrl,
        facebookUrl: form.facebookUrl,
        logoUrl: form.logoUrl,
        slotIntervalMinutes: form.slotIntervalMinutes,
      },
      {
        onSuccess: () => {
          haptics.success();
          setDirty(false);
          setSaved(true);
        },
        onError: () => haptics.error(),
      },
    );
  };

  if (isLoading) {
    return (
      <AdminPage title="פרטי העסק" back="more">
        <LogoLoader label="טוען הגדרות" style={{ minHeight: 320 }} />
      </AdminPage>
    );
  }

  // An empty form is not the saved details: no editing until they load.
  if (isLoadingError) {
    return (
      <AdminPage title="פרטי העסק" back="more">
        <LoadFailed what="את פרטי העסק" onRetry={() => void refetch()} />
      </AdminPage>
    );
  }

  return (
    <AdminPage title="פרטי העסק" back="more">
      <StaleNotice query={settingsQuery} />
      {sections.map((section) => (
        <PageSection key={section.label} label={section.label}>
          <View style={{ gap: space.lg }}>
            {section.fields.map(({ key, ...field }) => (
              <TextField
                key={key}
                {...field}
                value={String(form[key] ?? "")}
                onChangeText={(value) => change(key, value)}
                autoCapitalize="none"
                autoCorrect={false}
              />
            ))}
          </View>
        </PageSection>
      ))}

      <PageSection label="זמני תורים">
        <Surface style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText variant="headline">מרווח בין תורים</ThemedText>
            <ThemedText variant="footnote" tone="muted">
              כל כמה דקות מתחילה שעה פנויה ללקוחות.
            </ThemedText>
          </View>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm }}>
            <IconButton symbol="plus" label="הגדלת המרווח" onPress={() => stepInterval(1)} />
            <ThemedText
              variant="headline"
              align="center"
              accessibilityLabel={`${interval} דקות`}
              style={{ minWidth: 56, fontVariant: ["tabular-nums"] }}
            >
              {interval} דק׳
            </ThemedText>
            <IconButton symbol="minus" label="הקטנת המרווח" onPress={() => stepInterval(-1)} />
          </View>
        </Surface>
      </PageSection>

      <View style={{ gap: space.md }}>
        {update.isError ? <Notice title="השמירה לא עברה" message="בדוק את החיבור ונסה שוב." /> : null}
        <Button
          variant="primary"
          label={dirty ? "שמירת השינויים" : saved ? "נשמר" : "אין שינויים"}
          icon={saved && !dirty ? "checkmark" : undefined}
          disabled={!dirty}
          loading={update.isPending}
          onPress={save}
        />
      </View>
    </AdminPage>
  );
}
