import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";

import { punchCardsApi } from "../../../api";
import { useAuth } from "../../../hooks";

export const punchCardQueryKey = ["punch-card", "me"] as const;

/**
 * The signed-in customer's punch card. The barber punches it in the shop, so
 * it is fetched again every time the screen comes into focus.
 */
export function usePunchCard() {
  const { isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: punchCardQueryKey,
    queryFn: punchCardsApi.getMine,
    enabled: isAuthenticated,
  });

  const { refetch } = query;
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) void refetch();
    }, [isAuthenticated, refetch]),
  );

  return query;
}
