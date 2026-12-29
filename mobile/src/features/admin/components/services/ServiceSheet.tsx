import { useRef, useState } from "react";
import { View } from "react-native";

import { haptics, space } from "../../../../theme";
import type { Service } from "../../../../types";
import { Button, Notice, Sheet, TextField } from "../../../../ui";

export interface ServiceDraft {
  name: string;
  price: number;
  durationMinutes: number;
  description?: string;
  sortOrder: number;
}

type Errors = Partial<Record<"name" | "price" | "duration", string>>;

interface ServiceSheetProps {
  visible: boolean;
  /** The service being edited; null adds a new one. */
  service: Service | null;
  onClose: () => void;
  onSave: (draft: ServiceDraft) => Promise<unknown>;
  onDelete: (service: Service) => void;
  saving: boolean;
}

const positive = (value: string) => {
  const number = Number(value);
  return value.trim() !== "" && Number.isFinite(number) && number > 0 ? number : undefined;
};

/** Add or edit a service: name, price, length, an optional description and order. */
export function ServiceSheet({ visible, service, onClose, onSave, onDelete, saving }: ServiceSheetProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saveFailed, setSaveFailed] = useState(false);

  // A fresh form each time the sheet opens (or opens on another service).
  // Adjusted during render, React's pattern for state that follows a prop.
  const [shownFor, setShownFor] = useState<{ visible: boolean; service: typeof service }>({ visible: false, service: null });
  if (shownFor.visible !== visible || shownFor.service !== service) {
    setShownFor({ visible, service });
    if (visible) {
      setName(service?.name ?? "");
      setPrice(service ? String(service.price) : "");
      setDuration(service ? String(service.durationMinutes) : "");
      setDescription(service?.description ?? "");
      setSortOrder(service ? String(service.sortOrder) : "");
      setErrors({});
      setSaveFailed(false);
    }
  }

  /** Set the moment a save is sent: a fast double tap must not save twice. */
  const inFlight = useRef(false);

  const submit = async () => {
    if (inFlight.current) return;
    const next: Errors = {};
    const priceValue = positive(price);
    const durationValue = positive(duration);
    if (!name.trim()) next.name = "צריך שם לשירות.";
    if (priceValue === undefined) next.price = "מחיר גדול מאפס.";
    if (durationValue === undefined) next.duration = "אורך בדקות.";
    setErrors(next);
    if (Object.keys(next).length > 0 || priceValue === undefined || durationValue === undefined) {
      haptics.error();
      return;
    }

    setSaveFailed(false);
    inFlight.current = true;
    try {
      await onSave({
        name: name.trim(),
        price: priceValue,
        durationMinutes: durationValue,
        description: description.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
      });
      haptics.success();
    } catch {
      haptics.error();
      setSaveFailed(true);
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <Sheet visible={visible} title={service ? "עריכת שירות" : "שירות חדש"} onClose={onClose}>
      <TextField
        label="שם השירות"
        value={name}
        onChangeText={setName}
        placeholder="תספורת קלאסית"
        error={errors.name}
        autoCapitalize="none"
        autoComplete="off"
        returnKeyType="next"
      />

      <View style={{ flexDirection: "row-reverse", gap: space.md, alignItems: "flex-start" }}>
        <TextField
          label="מחיר (₪)"
          value={price}
          onChangeText={setPrice}
          placeholder="80"
          error={errors.price}
          keyboardType="number-pad"
          maxLength={5}
          align="center"
          style={{ flex: 1 }}
        />
        <TextField
          label="אורך (דקות)"
          value={duration}
          onChangeText={setDuration}
          placeholder="30"
          error={errors.duration}
          keyboardType="number-pad"
          maxLength={3}
          align="center"
          style={{ flex: 1 }}
        />
      </View>

      <TextField
        label="תיאור"
        optional
        value={description}
        onChangeText={setDescription}
        placeholder="שורה קצרה שהלקוחות יראו"
        multiline
        maxLength={160}
      />

      <TextField
        label="מיקום ברשימה"
        optional
        value={sortOrder}
        onChangeText={setSortOrder}
        placeholder="0"
        helper="מספר נמוך מופיע ראשון אצל הלקוחות."
        keyboardType="number-pad"
        maxLength={2}
      />

      {saveFailed ? <Notice title="השמירה לא עברה" message="בדוק את החיבור ונסה שוב." /> : null}

      <View style={{ gap: space.md }}>
        <Button variant="primary" label={service ? "שמירת השינויים" : "הוספת השירות"} loading={saving} onPress={submit} />
        {service ? (
          <Button variant="plain" tone="destructive" label="מחיקת השירות" onPress={() => onDelete(service)} />
        ) : null}
      </View>
    </Sheet>
  );
}
