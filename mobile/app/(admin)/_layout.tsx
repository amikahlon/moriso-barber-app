/**
 * Admin shell: the system tab bar, like the customer app. Four peers:
 * יומן (the bookings, a week and a day at a time; opens on today),
 * ימי עבודה (which days are open, their hours and blocks), לקוחות, and
 * הגדרות (booking switch, services, weekly hours, messages, business details,
 * sign-out; route `more`, a stack).
 */
import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";

import { LaunchScreen, UserPending } from "../../src/features/launch";
import { useCurrentUserQuery } from "../../src/features/auth/hooks";
import { useAuth } from "../../src/hooks";
import { useTheme } from "../../src/theme";

export const unstable_settings = { initialRouteName: "calendar" };

export default function AdminLayout() {
  const { isAuthReady, isAuthenticated } = useAuth();
  const currentUserQuery = useCurrentUserQuery();
  const { colors } = useTheme();

  if (!isAuthReady) return <LaunchScreen />;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  // The role decides which app to show: never guess it from a failed load.
  if (!currentUserQuery.data) return <UserPending query={currentUserQuery} />;
  if (currentUserQuery.data.role !== "admin") {
    return <Redirect href="/(app)/home" />;
  }

  // The tab bar lays out left to right (the app forces LTR), so the tabs are
  // listed in reverse to put "יומן" on the right, where Hebrew readers start.
  return (
    <NativeTabs minimizeBehavior="onScrollDown" tintColor={colors.accent}>
      <NativeTabs.Trigger name="more">
        <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
        <NativeTabs.Trigger.Label>הגדרות</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="users">
        <NativeTabs.Trigger.Icon sf={{ default: "person.2", selected: "person.2.fill" }} md="group" />
        <NativeTabs.Trigger.Label>לקוחות</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="work-days">
        <NativeTabs.Trigger.Icon sf={{ default: "calendar.badge.clock", selected: "calendar.badge.clock" }} md="event_available" />
        <NativeTabs.Trigger.Label>ימי עבודה</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="calendar">
        <NativeTabs.Trigger.Icon sf={{ default: "calendar", selected: "calendar" }} md="calendar_month" />
        <NativeTabs.Trigger.Label>יומן</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
