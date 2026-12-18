import { useEffect } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

import { notificationsApi, type PushTokenDto, type PushTokenPlatform } from "../../../api";

const PUSH_TOKEN_STORAGE_KEY = "moriso:expoPushToken";
/** How long signing out waits for the server to forget this device. */
const SERVER_UNREGISTER_TIMEOUT_MS = 4000;

/** A registration under way; unregistering waits for it, or it could re-link the device right after. */
let pendingRegistration: Promise<void> | null = null;

/** Diagnostics for development only; release builds stay quiet. */
const debug = (...args: unknown[]) => {
  if (__DEV__) console.log("[push]", ...args);
};

export const useExpoPushToken = (enabled: boolean, userId?: string) => {
  useEffect(() => {
    if (!enabled) return;
    const registration = registerForPushNotifications().finally(() => {
      if (pendingRegistration === registration) pendingRegistration = null;
    });
    pendingRegistration = registration;
  }, [enabled, userId]);
};

/**
 * Detaches this device from the signed-in account's notifications. Call it
 * while the session still exists: the server forgets the device only for its
 * owner. If the server cannot be told in time (no connection, or
 * `reachServer: false` once the session is already gone), the device
 * unregisters from push delivery itself, which works offline: nothing for the
 * old account reaches it any more, and the next sign-in registers it again
 * (the server then moves the token to that account).
 */
export const unregisterExpoPushToken = async ({ reachServer = true }: { reachServer?: boolean } = {}) => {
  let detached = false;

  try {
    detached = await Promise.race([
      removeFromServer(reachServer),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), SERVER_UNREGISTER_TIMEOUT_MS)),
    ]);
  } catch (error) {
    console.warn("Push token unregister failed:", error);
  }

  await AsyncStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);

  if (!detached) {
    try {
      await Notifications.unregisterForNotificationsAsync();
      debug("Device unregistered from push locally");
    } catch (error) {
      console.warn("Local push unregister failed:", error);
    }
  }
};

/** True once the server no longer sends this account's notifications here (or never did). */
const removeFromServer = async (reachServer: boolean) => {
  await pendingRegistration?.catch(() => undefined);
  const storedToken = await getStoredPushToken();

  if (!storedToken) {
    return true;
  }

  if (!reachServer) {
    return false;
  }

  await notificationsApi.removePushToken(storedToken);
  return true;
};

/**
 * Whether this device may be registered for a signed-in account's
 * notifications. The token is stored as it is sent to the server, and removed
 * on sign-out.
 */
export const hasRegisteredPushToken = async () => (await getStoredPushToken()) !== null;

const registerForPushNotifications = async () => {
  try {
    if (!Device.isDevice || !isNativePushPlatform(Platform.OS)) {
      debug("Push notifications require a physical device");
      return;
    }

    // Android 13+ shows the permission prompt only once a channel exists, so create it first.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        // Exported through `export *`, which eslint-plugin-import cannot follow; it is there at runtime.
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      debug("Push notification permission not granted");
      return;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      debug("Missing projectId");
      return;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    const nextToken: PushTokenDto = {
      token: tokenData.data,
      platform: Platform.OS,
    };

    const storedToken = await getStoredPushToken();

    if (storedToken && storedToken.token !== nextToken.token) {
      try {
        await notificationsApi.removePushToken(storedToken);
      } catch {
        // The old token may already be gone on the server; registering the new one is what matters.
      }
    }

    // Saved before the server is told: if the server links it but its answer
    // is lost, signing out still knows which token to remove (removing one the
    // server never linked does no harm).
    await storePushToken(nextToken);
    await notificationsApi.registerPushToken(nextToken);

    debug("Push token registered");
  } catch (error) {
    // Handled (tried again on the next launch); a warning, not a red error screen in development.
    console.warn("Push token registration failed:", error);
  }
};

const isNativePushPlatform = (
  platform: typeof Platform.OS,
): platform is PushTokenPlatform => platform === "ios" || platform === "android";

const getStoredPushToken = async (): Promise<PushTokenDto | null> => {
  const raw = await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as PushTokenDto;

    if (!parsed.token || !isNativePushPlatform(parsed.platform)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};

const storePushToken = (dto: PushTokenDto) =>
  AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, JSON.stringify(dto));
