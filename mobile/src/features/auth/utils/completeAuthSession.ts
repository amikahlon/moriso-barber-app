import type { QueryClient } from "@tanstack/react-query";

import { supabase } from "../../../lib/supabase";
import type { AuthResponse } from "../../../types";
import { authQueryKeys, clearAuthQueries } from "../constants/queryKeys";
import { waitForPendingSignOut } from "../lib/server-sign-out";

export const completeAuthSession = async (
  response: AuthResponse,
  queryClient: QueryClient,
) => {
  // The last person's sign-out may still be on its way; when it ends it clears
  // the session and the user data, so it must end before this sign-in begins.
  await waitForPendingSignOut();

  if (response.user) {
    queryClient.setQueryData(authQueryKeys.currentUser, response.user);
  }

  const { error } = await supabase.auth.setSession({
    access_token: response.accessToken,
    refresh_token: response.refreshToken,
  });

  if (error) {
    clearAuthQueries(queryClient);
    throw error;
  }
};
