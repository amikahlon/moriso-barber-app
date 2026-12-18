import type { Query, QueryClient } from "@tanstack/react-query";

import { bookingQueryKeys } from "../../booking/constants/queryKeys";
import { homeQueryKeys } from "../../home/constants/queryKeys";
import { settingsQueryKeys } from "../../settings/constants/queryKeys";

export const authQueryKeys = {
  currentUser: ["current-user"] as const,
};

/**
 * The shop's public data (services, business details, the barber's messages):
 * the same for everyone, so it survives signing out. Everything else belongs
 * to whoever was signed in.
 */
const PUBLIC_QUERY_ROOTS = new Set<unknown>([bookingQueryKeys.services[0], settingsQueryKeys.settings[0], homeQueryKeys.alerts[0]]);

const isPersonal = (query: Query) => !PUBLIC_QUERY_ROOTS.has(query.queryKey[0]);

/**
 * Forgets everything that belonged to the signed-in person (their user, bookings,
 * punch card, all admin data, and what their last actions sent, such as a
 * booking's note), so the next person on this phone never sees it, not even
 * for a moment.
 */
export const clearAuthQueries = (queryClient: QueryClient) => {
  void queryClient.cancelQueries({ predicate: isPersonal });
  queryClient.removeQueries({ predicate: isPersonal });
  queryClient.getMutationCache().clear();
};
