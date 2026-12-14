import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "../src/features/auth/providers/AuthProvider";
import { useSplashHandoff } from "../src/features/launch";
import { queryClient } from "../src/lib/queryClient";
import { useAuth } from "../src/hooks";

/** Releases the native splash once the session is known. */
function SplashHandoff() {
  const { isAuthReady } = useAuth();
  useSplashHandoff(isAuthReady);
  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SplashHandoff />
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }} />
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
