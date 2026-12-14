import { Redirect } from "expo-router";

import { LaunchScreen } from "../src/features/launch";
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

  if (currentUserQuery.isLoading) {
    return <LaunchScreen />;
  }

  return <Redirect href={getHomeRouteForRole(currentUserQuery.data?.role)} />;
}
