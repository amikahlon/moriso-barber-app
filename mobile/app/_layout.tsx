import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "../src/features/auth/providers/AuthProvider";
import { useSplashHandoff } from "../src/features/launch";
import { OfflineBanner } from "../src/features/network/OfflineBanner";
import { UpdateBanner } from "../src/features/updates/UpdateBanner";
import { useRefreshOnResume } from "../src/features/network/useRefreshOnResume";
import { useNotificationRouting } from "../src/features/notifications/hooks";
import { queryClient } from "../src/lib/queryClient";
import { useAuth } from "../src/hooks";

/** A screen that crashes while rendering shows a "try again" page, not a blank screen. */
export { AppErrorBoundary as ErrorBoundary } from "../src/features/launch";

/** Releases the native splash once the session is known. */
function SplashHandoff() {
  const { isAuthReady } = useAuth();
  useSplashHandoff(isAuthReady);
  return null;
}

/** Opens the screen a tapped notification is about, and refreshes data when one arrives. */
function NotificationRouting() {
  useNotificationRouting();
  return null;
}

/** Back after 30 seconds or more away: the customer's data refreshes in the background. */
function RefreshOnResume() {
  useRefreshOnResume();
  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SplashHandoff />
          <NotificationRouting />
          <RefreshOnResume />
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }} />
          <OfflineBanner />
          <UpdateBanner />
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
