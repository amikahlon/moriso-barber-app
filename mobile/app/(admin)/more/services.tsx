import { Fragment, useState } from "react";
import { Alert } from "react-native";
import { SymbolView } from "../../../src/ui/Symbol";

import { AdminPage } from "../../../src/features/admin/components/AdminPage";
import { ServiceSheet, type ServiceDraft } from "../../../src/features/admin/components/services";
import { useServicesManager } from "../../../src/features/admin/hooks";
import { haptics, useTheme } from "../../../src/theme";
import type { Service } from "../../../src/types";
import { Button, Group, GroupRow, GroupSeparator, LoadFailed, LogoLoader, Notice, PageSection, StaleNotice, Surface, ThemedText } from "../../../src/ui";

/** "₪80 · 30 דק׳", plus "מוסתר" for a service customers don't see. */
const serviceLine = (service: Service) =>
  [`₪${service.price}`, `${service.durationMinutes} דק׳`, service.isActive ? undefined : "מוסתר"].filter(Boolean).join(" · ");

export default function AdminServicesScreen() {
  const { colors } = useTheme();
  const { services, isLoading, isLoadingError, refetch, createService, updateService, deleteService, query } = useServicesManager();
  const [editing, setEditing] = useState<Service | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const sorted = services.slice().sort((a, b) => a.sortOrder - b.sortOrder);

  const open = (service: Service | null) => {
    setEditing(service);
    setSheetOpen(true);
  };

  const save = async (draft: ServiceDraft) => {
    if (editing) await updateService.mutateAsync({ id: editing.id, dto: draft });
    else await createService.mutateAsync(draft);
    setSheetOpen(false);
  };

  const confirmDelete = (service: Service) => {
    Alert.alert(`למחוק את "${service.name}"?`, "השירות ייעלם מהרשימה של הלקוחות. אי אפשר לבטל את זה.", [
      { text: "השאר", style: "cancel" },
      {
        text: "מחיקה",
        style: "destructive",
        onPress: () => {
          setSheetOpen(false);
          setDeleteFailed(false);
          deleteService.mutate(service.id, {
            onSuccess: () => haptics.success(),
            onError: () => {
              haptics.error();
              setDeleteFailed(true);
            },
          });
        },
      },
    ]);
  };

  return (
    <AdminPage title="שירותים" back="more">
      <StaleNotice query={query} />
      {deleteFailed ? <Notice title="המחיקה לא עברה" message="ייתכן שיש לשירות תורים עתידיים. נסה שוב מאוחר יותר." /> : null}

      <PageSection label="מה שהלקוחות רואים, לפי הסדר">
        {isLoading ? (
          <LogoLoader label="טוען שירותים" style={{ minHeight: 200 }} />
        ) : isLoadingError ? (
          <LoadFailed what="את השירותים" onRetry={() => void refetch()} />
        ) : sorted.length === 0 ? (
          <Surface style={{ minHeight: 72, justifyContent: "center" }}>
            <ThemedText tone="muted">עוד אין שירותים. הוסף את הראשון כדי שאפשר יהיה לקבוע תורים.</ThemedText>
          </Surface>
        ) : (
          <Group>
            {sorted.map((service, index) => (
              <Fragment key={service.id}>
                {index > 0 ? <GroupSeparator /> : null}
                <GroupRow
                  leading={
                    <SymbolView
                      name={service.isActive ? "scissors" : "eye.slash"}
                      size={18}
                      tintColor={service.isActive ? colors.accent : colors.textMuted}
                    />
                  }
                  title={service.name}
                  subtitle={serviceLine(service)}
                  chevron
                  onPress={() => open(service)}
                  accessibilityHint="פותח עריכה"
                />
              </Fragment>
            ))}
          </Group>
        )}
      </PageSection>

      <Button variant="secondary" icon="plus" label="שירות חדש" onPress={() => open(null)} />

      <ServiceSheet
        visible={sheetOpen}
        service={editing}
        onClose={() => setSheetOpen(false)}
        onSave={save}
        onDelete={confirmDelete}
        saving={createService.isPending || updateService.isPending}
      />
    </AdminPage>
  );
}
