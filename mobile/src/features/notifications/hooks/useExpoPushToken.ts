import { useEffect } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

import { notificationsApi, type PushTokenDto, type PushTokenPlatform } from "../../../api";

const PUSH_TOKEN_STORAGE_KEY = "moriso:expoPushToken";

/** Diagnostics for development only; release builds stay quiet. */
const debug = (...args: unknown[]) => {
  if (__DEV__) console.log("[push]", ...args);
};

export const useExpoPushToken = (enabled: boolean, userId?: string) => {
  useEffect(() => {
    if (!enabled) return;
    void registerForPushNotifications();
  }, [enabled, userId]);
};

export const unregisterExpoPushToken = async () => {
  const storedToken = await getStoredPushToken();

  if (!storedToken) {
    return;
  }

  try {
    await notificationsApi.removePushToken(storedToken);
  } catch (error) {
    console.warn("Push token unregister failed:", error);
  } finally {
    await AsyncStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);
  }
};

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

    await notificationsApi.registerPushToken(nextToken);
    await storePushToken(nextToken);

    debug("Push token registered");
  } catch (error) {
    console.error("Push token registration failed:", error);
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
