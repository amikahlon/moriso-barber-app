import { Fragment, useMemo, useState } from "react";
import { View } from "react-native";
import { SymbolView } from "../../../../ui/Symbol";

import type { AdminUser } from "../../../../api/users.api";
import { space, useTheme } from "../../../../theme";
import { Button, Group, GroupRow, GroupSeparator, SegmentedControl, Surface, TextField, ThemedText } from "../../../../ui";
import { useUsers } from "../../hooks";

const MAX_MATCHES = 5;

export type BookingFor =
  | { kind: "customer"; customer: AdminUser | null }
  | { kind: "guest"; name: string; phone: string };

/**
 * Who the booking is for: a registered customer, found by name or phone, or
 * a walk-in / phone customer typed by name (phone optional). Controlled.
 */
export function CustomerPicker({
  value,
  onChange,
  nameError,
}: {
  value: BookingFor;
  onChange: (next: BookingFor) => void;
  nameError?: string;
}) {
  const { colors } = useTheme();
  const users = useUsers();
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const digits = term.replace(/\D/g, "");
    return (users.data ?? [])
      .filter((user) => user.role === "customer")
      .filter(
        (user) =>
          user.fullName.toLowerCase().includes(term) || (digits.length >= 3 && user.phone.replace(/\D/g, "").includes(digits)),
      )
      .slice(0, MAX_MATCHES);
  }, [users.data, query]);

  return (
    <View style={{ gap: space.lg }}>
      <SegmentedControl
        options={[
          { key: "customer", label: "לקוח רשום" },
          { key: "guest", label: "לקוח מזדמן" },
        ]}
        value={value.kind}
        onChange={(kind) => onChange(kind === "customer" ? { kind, customer: null } : { kind, name: "", phone: "" })}
      />

      {value.kind === "customer" ? (
        value.customer ? (
          <Surface style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
            <SymbolView name="person.crop.circle.fill" size={28} tintColor={colors.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText variant="headline" numberOfLines={1}>
                {value.customer.fullName}
              </ThemedText>
              <ThemedText variant="footnote" tone="muted" numberOfLines={1}>
                {value.customer.phone}
              </ThemedText>
            </View>
            <Button variant="plain" label="החלפה" onPress={() => onChange({ kind: "customer", customer: null })} />
          </Surface>
        ) : (
          <View style={{ gap: space.sm }}>
            <TextField
              label="חיפוש לקוח"
              placeholder="שם או טלפון"
              value={query}
              onChangeText={setQuery}
              autoComplete="off"
              textContentType="none"
              autoCorrect={false}
              returnKeyType="search"
              error={nameError}
            />
            {matches.length > 0 ? (
              <Group>
                {matches.map((user, index) => (
                  <Fragment key={user.id}>
                    {index > 0 ? <GroupSeparator /> : null}
                    <GroupRow
                      leading={<SymbolView name="person" size={18} tintColor={colors.textMuted} />}
                      title={user.fullName}
                      subtitle={user.phone}
                      onPress={() => {
                        setQuery("");
                        onChange({ kind: "customer", customer: user });
                      }}
                    />
                  </Fragment>
                ))}
              </Group>
            ) : query.trim() ? (
              <ThemedText variant="footnote" tone="muted">
                לא נמצא לקוח רשום. אפשר לקבוע לו כלקוח מזדמן.
              </ThemedText>
            ) : null}
          </View>
        )
      ) : (
        <View style={{ gap: space.lg }}>
          <TextField
            label="שם"
            placeholder="שם הלקוח"
            value={value.name}
            onChangeText={(name) => onChange({ ...value, name })}
            textContentType="name"
            autoComplete="name"
            autoCapitalize="words"
            error={nameError}
          />
          <TextField
            label="טלפון"
            optional
            placeholder="050-0000000"
            value={value.phone}
            onChangeText={(phone) => onChange({ ...value, phone })}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            maxLength={20}
          />
        </View>
      )}
    </View>
  );
}
