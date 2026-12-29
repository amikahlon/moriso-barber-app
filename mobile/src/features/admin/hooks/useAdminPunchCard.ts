import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { punchCardsApi, serverErrorMessage } from "../../../api";
import { haptics } from "../../../theme";
import type { PunchCard, PunchCardWithHistory } from "../../../types";
import { adminKeys } from "../constants/queryKeys";

export type PunchCardAction = "punch" | "redeem" | "undo";

const FALLBACK: Record<PunchCardAction, string> = {
  punch: "הניקוב לא נשמר. נסה שוב.",
  redeem: "המימוש לא נשמר. נסה שוב.",
  undo: "הביטול לא עבר. נסה שוב.",
};

/**
 * One customer's punch card for the admin: the card with its history, and
 * the three actions. Each action shows its result on the card at once (the
 * server answers with the new count), then reloads the history; the
 * customers list is refreshed too, since it shows the count.
 */
export function useAdminPunchCard(userId: string | null) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  /**
   * Set the moment an action starts. isPending alone would let a fast double
   * tap through (both taps land before React re-renders), and a punch with no
   * booking would then count twice.
   */
  const inFlight = useRef(false);

  const query = useQuery({
    queryKey: adminKeys.punchCard(userId ?? ""),
    queryFn: () => punchCardsApi.getForUser(userId!),
    enabled: !!userId,
  });

  const mutation = useMutation({
    mutationFn: ({ action, bookingId }: { action: PunchCardAction; bookingId?: string }): Promise<PunchCard> => {
      if (action === "punch") return punchCardsApi.punch(userId!, bookingId);
      if (action === "redeem") return punchCardsApi.redeem(userId!);
      return punchCardsApi.undo(userId!);
    },
    onMutate: () => setError(null),
    onSuccess: (card, { action }) => {
      if (action === "undo") haptics.confirm();
      else haptics.success();
      queryClient.setQueryData<PunchCardWithHistory>(adminKeys.punchCard(userId!), (old) => (old ? { ...old, ...card } : old));
      void queryClient.invalidateQueries({ queryKey: adminKeys.punchCard(userId!) });
      void queryClient.invalidateQueries({ queryKey: adminKeys.users });
    },
    onError: (caught, { action }) => {
      haptics.error();
      setError(serverErrorMessage(caught, FALLBACK[action]));
      // The card may have changed on another phone: show the real state.
      void queryClient.invalidateQueries({ queryKey: adminKeys.punchCard(userId!) });
    },
  });

  return {
    card: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    run: (action: PunchCardAction, bookingId?: string) => {
      if (inFlight.current) return;
      inFlight.current = true;
      mutation.mutate(
        { action, bookingId },
        {
          onSettled: () => {
            inFlight.current = false;
          },
        },
      );
    },
    pendingAction: mutation.isPending ? mutation.variables?.action : undefined,
    error,
    clearError: () => setError(null),
  };
}
