import { useQuery } from "@tanstack/react-query";

import { punchCardsApi } from "../../../api";
import { useAuth, useRefetchOnRefocus } from "../../../hooks";
import { punchCardQueryKeys } from "../constants/queryKeys";

/**
 * The signed-in customer's punch card. The barber punches it in the shop, so
 * it is fetched again every time the screen comes back into focus.
 */
export function usePunchCard() {
  const { isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: punchCardQueryKeys.mine,
    queryFn: punchCardsApi.getMine,
    enabled: isAuthenticated,
  });

  useRefetchOnRefocus(query.refetch, isAuthenticated);

  return query;
}
