import { useEffect, useRef } from "react";
import { router, type Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";

import { useAuth } from "../../../hooks";
import type { User } from "../../../types";
import { adminKeys } from "../../admin/constants/queryKeys";
import { useCurrentUserQuery } from "../../auth/hooks";
import { homeQueryKeys } from "../../home/constants/queryKeys";
import { punchCardQueryKeys } from "../../punch-card/constants/queryKeys";
import { hasRegisteredPushToken } from "./useExpoPushToken";

/**
 * A notification that arrives while the app is open shows like any other
 * (the default is to drop it silently), as long as this device is registered
 * to a signed-in account: after signing out, a late one for the last account
 * stays hidden. Module scope, set once.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => {
    const show = await hasRegisteredPushToken();
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
  },
});

/** What the server puts in `data` (all string values). */
interface PushData {
  type?: string;
  bookingId?: string;
}

const dataOf = (notification: Notifications.Notification): PushData =>
  (notification.request.content.data ?? {}) as PushData;

/** The screen a tapped notification opens, by who is signed in; none for the rest. */
function targetFor(data: PushData, role: User["role"]): Href | null {
  if (data.type === "punch_card_full") return role === "customer" ? "/(app)/punch-card" : null;
  if (data.bookingId) return role === "admin" ? "/(admin)/calendar" : "/(app)/my-bookings";
  return null;
}

/**
 * Notifications in the running app:
 * - one that arrives refreshes the data it is about, so the open screen is current;
 * - a tapped one (also the one that launched the app) opens its screen, once
 *   we know who is signed in. Guests have nothing to open.
 */
export function useNotificationRouting() {
  const queryClient = useQueryClient();
  const { isAuthReady, isAuthenticated } = useAuth();
  const { data: user } = useCurrentUserQuery();
  const response = Notifications.useLastNotificationResponse();
  const handledId = useRef<string | null>(null);

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      const data = dataOf(notification);
      if (data.type === "punch_card_full") {
        void queryClient.invalidateQueries({ queryKey: punchCardQueryKeys.mine });
      }
      if (data.bookingId) {
        void queryClient.invalidateQueries({ queryKey: homeQueryKeys.myBooking });
        void queryClient.invalidateQueries({ queryKey: adminKeys.bookings });
        void queryClient.invalidateQueries({ queryKey: adminKeys.calendar });
      }
    });
    return () => subscription.remove();
  }, [queryClient]);

  useEffect(() => {
    if (!response || !isAuthReady) return;
    const id = response.notification.request.identifier;
    if (handledId.current === id) return;
    // Signed in: wait until we know the role, then route once.
    if (isAuthenticated && !user) return;

    handledId.current = id;
    Notifications.clearLastNotificationResponse();
    const target = user && isAuthenticated ? targetFor(dataOf(response.notification), user.role) : null;
    // A tick later, so it lands after the launch redirect of the same render.
    if (target) setTimeout(() => router.navigate(target), 0);
  }, [response, isAuthReady, isAuthenticated, user]);
}
