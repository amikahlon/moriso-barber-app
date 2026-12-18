import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type Session } from "@supabase/supabase-js";
import { AppState } from "react-native";
import "react-native-url-polyfill/auto";

import { createFetchWithTimeout } from "./supabaseFetch";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseProjectRef = new URL(supabaseUrl).hostname.split(".")[0];
const supabaseAuthStorageKey = `sb-${supabaseProjectRef}-auth-token`;

export const clearStoredSupabaseSession = async () => {
  await Promise.all([
    AsyncStorage.removeItem(supabaseAuthStorageKey),
    AsyncStorage.removeItem(`${supabaseAuthStorageKey}-code-verifier`),
    AsyncStorage.removeItem(`${supabaseAuthStorageKey}-user`),
  ]);
};

/**
 * The session as saved on this device, without touching the network. Supabase
 * keeps it when a refresh fails for a passing reason (no connection) and
 * removes it when the refresh token is really dead, so a saved session means
 * "still signed in, just offline".
 */
export const readStoredSupabaseSession = async (): Promise<Session | null> => {
  try {
    const raw = await AsyncStorage.getItem(supabaseAuthStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session> | null;
    return parsed?.access_token && parsed.refresh_token && parsed.user ? (parsed as Session) : null;
  } catch {
    return null;
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  // Bounded requests; the token refresh gets longer (see supabaseFetch).
  global: { fetch: createFetchWithTimeout((input, init) => fetch(input, init)) },
  auth: {
    storage: AsyncStorage,
    storageKey: supabaseAuthStorageKey,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

if (AppState.currentState === "active") {
  supabase.auth.startAutoRefresh();
}

AppState.addEventListener("change", (state) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
    return;
  }

  supabase.auth.stopAutoRefresh();
});
