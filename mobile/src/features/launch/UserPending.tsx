import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import type { UseQueryResult } from "@tanstack/react-query";

import { useAuth } from "../../hooks";
import { screenPadding, space, useTheme } from "../../theme";
import type { User } from "../../types";
import { Button, ThemedText } from "../../ui";
import { LaunchScreen } from "./LaunchScreen";

/**
 * What a signed-in person sees until we know who they are: the launch screen
 * while their details load, and a way forward if loading failed (a weak
 * connection, the server down). Without it the app would guess the role, and
 * a barber could land in the customer app.
 */
export function UserPending({ query }: { query: Pick<UseQueryResult<User>, "isError" | "isFetching" | "refetch"> }) {
  if (query.isError && !query.isFetching) return <UserLoadError onRetry={() => void query.refetch()} />;
  return <LaunchScreen />;
}

function UserLoadError({ onRetry }: { onRetry: () => void }) {
  const { colors } = useTheme();
  const { signOut, isSigningOut } = useAuth();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: "center",
        justifyContent: "center",
        padding: screenPadding,
        gap: space.xxl,
      }}
    >
      <StatusBar style="dark" />
      <View style={{ gap: space.sm }}>
        <ThemedText variant="title" align="center" accessibilityRole="header">
          לא הצלחנו לטעון את החשבון
        </ThemedText>
        <ThemedText variant="body" tone="muted" align="center">
          בדוק את החיבור לאינטרנט ונסה שוב.
        </ThemedText>
      </View>
      <View style={{ alignSelf: "stretch", gap: space.sm }}>
        <Button variant="primary" label="נסה שוב" icon="arrow.uturn.backward" onPress={onRetry} />
        <Button
          variant="plain"
          tone="muted"
          label={isSigningOut ? "מתנתק..." : "התנתקות"}
          onPress={isSigningOut ? undefined : () => void signOut()}
        />
      </View>
    </View>
  );
}
