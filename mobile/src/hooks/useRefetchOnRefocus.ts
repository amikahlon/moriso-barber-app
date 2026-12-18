import { useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";

/**
 * Refetches when the screen comes back into view (not on its first focus,
 * where the query fetches on mount anyway). For queries that pause their
 * polling while the screen is hidden but must be current the moment it shows.
 */
export function useRefetchOnRefocus(refetch: () => unknown, enabled = true) {
  const isFirstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      if (enabled) void refetch();
    }, [enabled, refetch]),
  );
}
