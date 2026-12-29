import { Fragment, useDeferredValue, useMemo, useState } from "react";
import { View } from "react-native";

import type { AdminUser } from "../../src/api/users.api";
import { AdminPage } from "../../src/features/admin/components/AdminPage";
import { PunchCardSheet, type PunchTarget } from "../../src/features/admin/components/punch-cards";
import { useUsers } from "../../src/features/admin/hooks";
import { formatDate } from "../../src/utils/calendar";
import { radius, space, useTheme } from "../../src/theme";
import { Badge, Group, GroupRow, GroupSeparator, IconButton, LoadFailed, LogoLoader, PageSection, StaleNotice, Surface, TextField, ThemedText } from "../../src/ui";
import { callPhone } from "../../src/utils/phone";

/** Without a search the list shows the newest customers only; search reaches everyone. */
const VISIBLE_LIMIT = 40;
/** A short search ("א") can match hundreds: the list draws at most this many rows. */
const SEARCH_LIMIT = 60;

const joinedFormat = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" });

const matches = (user: AdminUser, query: string) =>
  [user.fullName, user.phone, user.email].some((value) => value?.toLowerCase().includes(query));

export default function AdminUsersScreen() {
  const usersQuery = useUsers();
  const { data: users = [], isLoading, isLoadingError, refetch } = usersQuery;
  const [search, setSearch] = useState("");
  const [punchTarget, setPunchTarget] = useState<PunchTarget | null>(null);
  const query = useDeferredValue(search.trim().toLowerCase());

  const sorted = useMemo(
    () =>
      users
        .slice()
        .sort(
          (a, b) =>
            Number(b.role === "admin") - Number(a.role === "admin") ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [users],
  );
  const found = useMemo(() => (query ? sorted.filter((user) => matches(user, query)) : sorted), [sorted, query]);
  const shown = found.slice(0, query ? SEARCH_LIMIT : VISIBLE_LIMIT);
  const customers = useMemo(() => users.filter((user) => user.role === "customer").length, [users]);

  const label = query
    ? found.length === 0
      ? undefined
      : shown.length < found.length
        ? `${found.length} תוצאות · מוצגות ${shown.length} הראשונות, אפשר לחדד את החיפוש`
        : `${found.length} תוצאות`
    : shown.length < found.length
      ? `${customers} לקוחות · מוצגים ${shown.length} האחרונים`
      : `${customers} לקוחות`;

  return (
    <AdminPage title="לקוחות">
      <TextField
        value={search}
        onChangeText={setSearch}
        placeholder="חיפוש לפי שם, טלפון או מייל"
        accessibilityLabel="חיפוש לקוחות"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <StaleNotice query={usersQuery} />

      {isLoading ? (
        <LogoLoader label="טוען לקוחות" style={{ minHeight: 240 }} />
      ) : isLoadingError ? (
        <LoadFailed what="את הלקוחות" onRetry={() => void refetch()} />
      ) : shown.length === 0 ? (
        <Surface style={{ minHeight: 72, justifyContent: "center" }}>
          <ThemedText tone="muted">{query ? "אין לקוח שמתאים לחיפוש." : "עוד אין לקוחות רשומים."}</ThemedText>
        </Surface>
      ) : (
        <PageSection label={label}>
          <Group>
            {shown.map((user, index) => (
              <Fragment key={user.id}>
                {index > 0 ? <GroupSeparator /> : null}
                <CustomerRow
                  user={user}
                  onOpenCard={() => setPunchTarget({ userId: user.id, name: user.fullName })}
                />
              </Fragment>
            ))}
          </Group>
        </PageSection>
      )}

      <PunchCardSheet target={punchTarget} onClose={() => setPunchTarget(null)} />
    </AdminPage>
  );
}

/** "7 ניקובים" / "כרטיסייה מלאה"; nothing for an empty card. */
function punchLabel(count?: number) {
  if (!count) return undefined;
  return count >= 10 ? "כרטיסייה מלאה" : `${count} ניקובים`;
}

/** A customer row opens their punch card; admins have no card. */
function CustomerRow({ user, onOpenCard }: { user: AdminUser; onOpenCard: () => void }) {
  const admin = user.role === "admin";
  return (
    <GroupRow
      leading={<Initial name={user.fullName} />}
      title={
        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm }}>
          <ThemedText variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
            {user.fullName}
          </ThemedText>
          {admin ? <Badge label="מנהל" /> : null}
        </View>
      }
      subtitle={[user.phone, punchLabel(user.punchCount), user.createdAt ? `הצטרף ב${formatDate(joinedFormat, user.createdAt)}` : ""]
        .filter(Boolean)
        .join(" · ")}
      onPress={admin ? undefined : onOpenCard}
      accessibilityHint={admin ? undefined : "פותח את כרטיסיית הניקובים"}
      trailingAction={
        user.phone ? (
          <IconButton
            symbol="phone.fill"
            label={`התקשר אל ${user.fullName}`}
            onPress={() => callPhone(user.phone)}
          />
        ) : undefined
      }
    />
  );
}

function Initial({ name }: { name: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: radius.capsule,
        backgroundColor: colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <ThemedText variant="footnote" tone="accent" align="center" style={{ fontWeight: "600" }}>
        {name.trim().charAt(0) || "?"}
      </ThemedText>
    </View>
  );
}
