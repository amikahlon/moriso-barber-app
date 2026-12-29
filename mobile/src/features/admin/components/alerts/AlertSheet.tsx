import { useRef, useState } from "react";
import { View } from "react-native";

import { haptics, space } from "../../../../theme";
import type { Alert } from "../../../../types";
import { Button, Notice, PageSection, Sheet, Surface, TextField, ThemedText, Toggle } from "../../../../ui";
import { BarberUpdates } from "../../../home/components/BarberUpdates";

export interface AlertDraft {
  title: string;
  body: string;
  isActive: boolean;
}

/**
 * Write or edit a message for the customers' home screen, with a live preview
 * drawn by the same card the customers see.
 */
export function AlertSheet({
  visible,
  alert,
  onClose,
  onSave,
  onDelete,
  saving,
}: {
  visible: boolean;
  alert: Alert | null;
  onClose: () => void;
  onSave: (draft: AlertDraft) => Promise<unknown>;
  onDelete: (alert: Alert) => void;
  saving: boolean;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<{ title?: string; body?: string }>({});
  const [failed, setFailed] = useState(false);

  // A fresh form each time the sheet opens (or opens on another message).
  // Adjusted during render, React's pattern for state that follows a prop.
  const [shownFor, setShownFor] = useState<{ visible: boolean; alert: Alert | null }>({ visible: false, alert: null });
  if (shownFor.visible !== visible || shownFor.alert !== alert) {
    setShownFor({ visible, alert });
    if (visible) {
      setTitle(alert?.title ?? "");
      setBody(alert?.body ?? "");
      setIsActive(alert?.isActive ?? true);
      setErrors({});
      setFailed(false);
    }
  }

  /** Set the moment a save is sent: a fast double tap must not save twice. */
  const inFlight = useRef(false);

  const submit = async () => {
    if (inFlight.current) return;
    const next = {
      title: title.trim() ? undefined : "צריך כותרת.",
      body: body.trim() ? undefined : "מה רוצים לספר ללקוחות?",
    };
    setErrors(next);
    if (next.title || next.body) {
      haptics.error();
      return;
    }
    setFailed(false);
    inFlight.current = true;
    try {
      await onSave({ title: title.trim(), body: body.trim(), isActive });
      haptics.success();
    } catch {
      haptics.error();
      setFailed(true);
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <Sheet visible={visible} title={alert ? "עריכת הודעה" : "הודעה חדשה"} onClose={onClose}>
      <TextField
        label="כותרת"
        value={title}
        onChangeText={setTitle}
        placeholder="סגור ביום שישי"
        error={errors.title}
        maxLength={60}
        autoComplete="off"
        returnKeyType="next"
      />
      <TextField
        label="ההודעה"
        value={body}
        onChangeText={setBody}
        placeholder="מה חשוב שהלקוחות יידעו"
        error={errors.body}
        multiline
        maxLength={280}
        autoComplete="off"
      />

      <Surface style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="headline">להציג ללקוחות</ThemedText>
          <ThemedText variant="footnote" tone="muted">
            {isActive ? "תופיע בעמוד הבית אחרי השמירה." : "תישמר בלי להופיע ללקוחות."}
          </ThemedText>
        </View>
        <Toggle accessibilityLabel="להציג ללקוחות" value={isActive} onChange={setIsActive} />
      </Surface>

      {title.trim() || body.trim() ? (
        <PageSection label="כך הלקוחות יראו אותה">
          <BarberUpdates
            messages={[{ id: "preview", title: title.trim() || "כותרת", body: body.trim() || " ", age: "עכשיו", fresh: true }]}
          />
        </PageSection>
      ) : null}

      {failed ? <Notice title="השמירה לא עברה" message="בדוק את החיבור ונסה שוב." /> : null}

      <View style={{ gap: space.md }}>
        <Button variant="primary" label={alert ? "שמירת השינויים" : isActive ? "פרסום ההודעה" : "שמירה"} loading={saving} onPress={submit} />
        {alert ? <Button variant="plain" tone="destructive" label="מחיקת ההודעה" onPress={() => onDelete(alert)} /> : null}
      </View>
    </Sheet>
  );
}
