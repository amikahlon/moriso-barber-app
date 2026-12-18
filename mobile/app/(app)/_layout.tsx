/**
 * Customer shell: the system tab bar (liquid glass on iOS 26, minimizes while
 * scrolling down; Material bottom navigation on Android). Five peers, labels
 * always visible. Guests see home only, with no tab bar: the tabs appear
 * once they sign in (a signed-out tab bar only led to sign-in redirects).
 */
import { Redirect, Slot, usePathname, useSegments } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";

import { LaunchScreen, UserPending } from "../../src/features/launch";
import { useCurrentUserQuery } from "../../src/features/auth/hooks";
import { useAuth } from "../../src/hooks";
import { useTheme } from "../../src/theme";

export const unstable_settings = { initialRouteName: "home" };

export default function AppLayout() {
  const { isAuthReady, isAuthenticated } = useAuth();
  const currentUserQuery = useCurrentUserQuery();
  const { colors } = useTheme();
  const pathname = usePathname();
  const segments = useSegments();
  const isHomeRoute = segments[segments.length - 1] === "home" || pathname === "/home";

  if (!isAuthReady) return <LaunchScreen />;
  if (!isAuthenticated && !isHomeRoute) {
    return <Redirect href="/(auth)/login" />;
  }
  // The role decides which app to show: never guess it from a failed load.
  if (isAuthenticated && !currentUserQuery.data) {
    return <UserPending query={currentUserQuery} />;
  }
  if (currentUserQuery.data?.role === "admin") {
    return <Redirect href="/(admin)/calendar" />;
  }
  if (!isAuthenticated) {
    return <Slot />;
  }

  // The tab bar lays out left to right (the app forces LTR), so the tabs are
  // listed in reverse to put "בית" on the right, where Hebrew readers start.
  return (
    <NativeTabs minimizeBehavior="onScrollDown" tintColor={colors.accent}>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }} md="person" />
        <NativeTabs.Trigger.Label>פרופיל</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="punch-card">
        <NativeTabs.Trigger.Icon sf={{ default: "ticket", selected: "ticket.fill" }} md="loyalty" />
        <NativeTabs.Trigger.Label>כרטיסייה</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="my-bookings">
        <NativeTabs.Trigger.Icon sf={{ default: "calendar", selected: "calendar" }} md="event" />
        <NativeTabs.Trigger.Label>התורים שלי</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="booking">
        <NativeTabs.Trigger.Icon sf={{ default: "plus.circle", selected: "plus.circle.fill" }} md="add_circle" />
        <NativeTabs.Trigger.Label>קביעת תור</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        <NativeTabs.Trigger.Label>בית</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
