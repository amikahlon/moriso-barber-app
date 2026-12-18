import { Redirect } from "expo-router";

import { LaunchScreen, UserPending } from "../src/features/launch";
import { useCurrentUserQuery } from "../src/features/auth/hooks";
import { getHomeRouteForRole } from "../src/features/auth/utils/getHomeRouteForRole";
import { useAuth } from "../src/hooks";

export default function Index() {
  const { isAuthReady, isAuthenticated } = useAuth();
  const currentUserQuery = useCurrentUserQuery();

  if (!isAuthReady) {
    return <LaunchScreen />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(app)/home" />;
  }

  // The role decides where to go: never guess it from a failed load.
  if (!currentUserQuery.data) {
    return <UserPending query={currentUserQuery} />;
  }

  return <Redirect href={getHomeRouteForRole(currentUserQuery.data.role)} />;
}
