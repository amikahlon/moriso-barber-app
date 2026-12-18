import { useEffect } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import type { ErrorBoundaryProps } from "expo-router";

import { screenPadding, space, useTheme } from "../../theme";
import { Button, ThemedText } from "../../ui";

/**
 * Shown by Expo Router in place of a screen that crashed while rendering,
 * instead of a blank screen: a calm message and a way to try again. It stands
 * in for the root layout too, so it uses nothing that layout provides (no
 * queries, no session). The error goes to the device log; a crash-reporting
 * service, when one is added, plugs in here.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();

  useEffect(() => {
    console.error("Screen crashed:", error);
  }, [error]);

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
          משהו השתבש
        </ThemedText>
        <ThemedText variant="body" tone="muted" align="center">
          המסך לא נטען כמו שצריך. נסה שוב, ואם זה חוזר, סגור ופתח את האפליקציה.
        </ThemedText>
      </View>
      <Button variant="primary" label="נסה שוב" icon="arrow.uturn.backward" onPress={() => void retry()} style={{ alignSelf: "stretch" }} />
    </View>
  );
}
