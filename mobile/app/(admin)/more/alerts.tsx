import { Fragment, useState } from "react";
import { Alert as NativeAlert } from "react-native";

import { AdminPage } from "../../../src/features/admin/components/AdminPage";
import { AlertSheet, type AlertDraft } from "../../../src/features/admin/components/alerts";
import { useAlertsManager } from "../../../src/features/admin/hooks";
import { relativeAge } from "../../../src/features/home/model";
import { haptics } from "../../../src/theme";
import type { Alert } from "../../../src/types";
import { Button, Group, GroupRow, GroupSeparator, LoadFailed, LogoLoader, Notice, PageSection, StaleNotice, Surface, ThemedText, Toggle } from "../../../src/ui";

const newestFirst = (a: Alert, b: Alert) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

export default function AdminAlertsScreen() {
  const { alerts, isLoading, isLoadingError, refetch, createAlert, updateAlert, deleteAlert, query } = useAlertsManager();
  const [editing, setEditing] = useState<Alert | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [failed, setFailed] = useState<string>();

  const live = alerts.filter((alert) => alert.isActive).sort(newestFirst);
  const hidden = alerts.filter((alert) => !alert.isActive).sort(newestFirst);

  const open = (alert: Alert | null) => {
    setEditing(alert);
    setSheetOpen(true);
  };

  const save = async (draft: AlertDraft) => {
    if (editing) await updateAlert.mutateAsync({ id: editing.id, dto: draft });
    else await createAlert.mutateAsync(draft);
    setSheetOpen(false);
  };

  const toggle = (alert: Alert, isActive: boolean) => {
    setFailed(undefined);
    updateAlert.mutate(
      { id: alert.id, dto: { isActive } },
      {
        onError: () => {
          haptics.error();
          setFailed("השינוי לא נשמר. נסה שוב.");
        },
      },
    );
  };

  const confirmDelete = (alert: Alert) =>
    NativeAlert.alert(`למחוק את "${alert.title}"?`, "אי אפשר לשחזר הודעה שנמחקה. אפשר גם רק לכבות אותה.", [
      { text: "השאר", style: "cancel" },
      {
        text: "מחיקה",
        style: "destructive",
        onPress: () => {
          setSheetOpen(false);
          deleteAlert.mutate(alert.id, {
            onSuccess: () => haptics.success(),
            onError: () => {
              haptics.error();
              setFailed("המחיקה לא עברה. נסה שוב.");
            },
          });
        },
      },
    ]);

  const renderGroup = (items: Alert[]) => (
    <Group>
      {items.map((alert, index) => (
        <Fragment key={alert.id}>
          {index > 0 ? <GroupSeparator full /> : null}
          <GroupRow
            title={alert.title}
            subtitle={`${relativeAge(alert.createdAt)} · ${alert.body}`}
            onPress={() => open(alert)}
            accessibilityHint="פותח עריכה"
            trailingAction={
              <Toggle
                accessibilityLabel={`להציג את "${alert.title}" ללקוחות`}
                value={alert.isActive}
                onChange={(value) => toggle(alert, value)}
              />
            }
          />
        </Fragment>
      ))}
    </Group>
  );

  return (
    <AdminPage title="הודעות ללקוחות" back="more">
      <StaleNotice query={query} />
      {failed ? <Notice title="משהו לא עבר" message={failed} /> : null}

      {isLoading ? (
        <LogoLoader label="טוען הודעות" style={{ minHeight: 160 }} />
      ) : isLoadingError ? (
        <LoadFailed what="את ההודעות" onRetry={() => void refetch()} />
      ) : alerts.length === 0 ? (
        <Surface style={{ minHeight: 72, justifyContent: "center" }}>
          <ThemedText tone="muted">עוד אין הודעות. הודעה מופיעה ללקוחות בעמוד הבית, למשל על חופשה או שינוי שעות.</ThemedText>
        </Surface>
      ) : (
        <>
          <PageSection label={live.length ? "מוצגות עכשיו בעמוד הבית" : "אין הודעה שמוצגת עכשיו"}>
            {live.length ? renderGroup(live) : null}
          </PageSection>
          {hidden.length ? <PageSection label="כבויות">{renderGroup(hidden)}</PageSection> : null}
        </>
      )}

      <Button variant="secondary" icon="plus" label="הודעה חדשה" onPress={() => open(null)} />

      <AlertSheet
        visible={sheetOpen}
        alert={editing}
        onClose={() => setSheetOpen(false)}
        onSave={save}
        onDelete={confirmDelete}
        saving={createAlert.isPending || updateAlert.isPending}
      />
    </AdminPage>
  );
}
