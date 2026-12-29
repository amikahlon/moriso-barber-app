import { View } from "react-native";
import type { UseQueryResult } from "@tanstack/react-query";

import { useIsOnline } from "../hooks/useIsOnline";
import { space, useTheme } from "../theme";
import { Button } from "./Button";
import { SymbolView } from "./Symbol";
import { ThemedText } from "./ThemedText";

/** What StaleNotice needs from a query (any query result fits). */
export type StaleQuery = Pick<UseQueryResult<unknown>, "isRefetchError" | "dataUpdatedAt" | "isFetching" | "refetch">;

const timeFormat = new Intl.DateTimeFormat("he-IL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dayFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long" });

/** "מ-14:32" today, "מ-27 בדצמבר, 14:32" on another day, "מהביקור הקודם" for details saved on the device. */
export function staleSinceLabel(updatedAt: number, now = new Date()) {
  if (!updatedAt) return "מהביקור הקודם";
  const date = new Date(updatedAt);
  const time = timeFormat.format(date);
  return date.toDateString() === now.toDateString() ? `מ-${time}` : `מ-${dayFormat.format(date)}, ${time}`;
}

/**
 * Says so when what the screen shows may be out of date: the data is from an
 * earlier load and the latest refresh failed (no connection, server down).
 * Without it, old bookings or an old punch count would read as current.
 * Shows nothing otherwise; stays up (its button spinning) while retrying, so
 * it does not flicker, and goes once a refresh succeeds.
 */
export function StaleNotice({ query }: { query: StaleQuery }) {
  const { colors } = useTheme();
  const online = useIsOnline();
  if (!query.isRefetchError) return null;
  const since = staleSinceLabel(query.dataUpdatedAt);
  // Offline, the reason is known and the fix is automatic (refetch on reconnect).
  const text = online
    ? `לא הצלחנו לרענן. המידע כאן ${since}, וייתכן שאינו עדכני.`
    : `אין חיבור לאינטרנט. המידע כאן ${since}, ויתעדכן כשהחיבור יחזור.`;

  return (
    <View
      accessibilityRole="alert"
      style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm, minHeight: 44 }}
    >
      <SymbolView name={online ? "exclamationmark.circle.fill" : "wifi.slash"} tintColor={colors.textMuted} size={15} />
      <ThemedText variant="footnote" tone="muted" style={{ flex: 1 }}>
        {text}
      </ThemedText>
      <Button variant="plain" label="נסה שוב" loading={query.isFetching} onPress={() => void query.refetch()} />
    </View>
  );
}
