import { useQuery } from "@tanstack/react-query";

import { authApi } from "../../../api";
import { useAuth } from "../../../hooks";
import { authQueryKeys } from "../constants/queryKeys";
import { writeCachedUser } from "../lib/cached-user";

/** Loads the details and keeps a copy on the device for the next launch (see cached-user). */
const loadCurrentUser = async () => {
  const user = await authApi.getMe();
  void writeCachedUser(user);
  return user;
};

export const useCurrentUserQuery = () => {
  const { session } = useAuth();

  return useQuery({
    queryKey: authQueryKeys.currentUser,
    queryFn: loadCurrentUser,
    enabled: !!session?.user?.id,
    staleTime: 5 * 60 * 1000,
    // The app's default retry: a dropped connection is retried, a 4xx
    // (signed out, account gone) is not. Layouts show UserPending meanwhile.
  });
};
