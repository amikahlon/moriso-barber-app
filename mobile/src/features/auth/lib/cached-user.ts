import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QueryClient } from "@tanstack/react-query";

import type { User } from "../../../types";
import { authQueryKeys } from "../constants/queryKeys";

/**
 * The signed-in person's details as last loaded, kept on the device. The
 * layouts need the role before they can show anything (customer or barber
 * app), so without this a phone that opens the app offline, or while the
 * server is slow, would stop at "לא הצלחנו לטעון את החשבון" though the
 * session is fine. With it the app opens straight away from what it knew,
 * and the details refresh in the background (the seed is marked stale).
 */
const CACHED_USER_KEY = "auth:current-user";

const isUser = (value: unknown): value is User =>
  !!value &&
  typeof value === "object" &&
  typeof (value as User).id === "string" &&
  ((value as User).role === "customer" || (value as User).role === "admin");

export const writeCachedUser = (user: User) =>
  AsyncStorage.setItem(CACHED_USER_KEY, JSON.stringify(user)).catch(() => undefined);

export const clearCachedUser = () => AsyncStorage.removeItem(CACHED_USER_KEY).catch(() => undefined);

/**
 * Puts the saved details into the query cache for `userId`, unless fresher
 * data is already there. Saved details of another account are ignored.
 */
export const seedCachedUser = async (queryClient: QueryClient, userId: string) => {
  if (queryClient.getQueryData(authQueryKeys.currentUser)) return;
  try {
    const raw = await AsyncStorage.getItem(CACHED_USER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!isUser(parsed) || parsed.id !== userId) return;
    if (queryClient.getQueryData(authQueryKeys.currentUser)) return;
    // updatedAt 0: stale at once, so the screens still load the real details.
    queryClient.setQueryData(authQueryKeys.currentUser, parsed, { updatedAt: 0 });
  } catch {
    // No saved details: the app loads them as before.
  }
};
