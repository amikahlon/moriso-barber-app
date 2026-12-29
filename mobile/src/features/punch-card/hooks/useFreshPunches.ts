import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { endFreshPunches, NO_FRESH_PUNCHES, seeFreshPunches, type FreshPunches } from "../model";

const seenKey = (userId: string) => `punch-card:seen:${userId}`;

/**
 * Which punches are new since the customer last looked at the card: the barber
 * punches in the shop, so the next time the customer opens "הכרטיסייה שלי" those
 * stamps land with a little ceremony. The count last seen is kept on the device,
 * per user. `freshFrom` is the first new slot's index (null when nothing is new,
 * on the very first visit, and after a redemption resets the card); `ceremony`
 * changes once per celebration (the screen keys the card on it).
 * `ready` turns true once the stored count was read, so the card renders once.
 *
 * Punches count as seen only while `active` (the tab in view, the app in the
 * foreground): the card refetches in the background too, and punches that
 * arrive there wait for the customer to come back. Leaving ends a celebration.
 */
export function useFreshPunches(punches: number | undefined, userId: string | undefined, active: boolean) {
  const [state, setState] = useState<FreshPunches>(NO_FRESH_PUNCHES);
  const seen = useRef<number | null>(null);
  const loaded = useRef(false);

  // Leaving ends the celebration, in the same render (React's "adjust state when
  // a prop changes"), so a late haptic or ripple never plays behind another tab.
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setState(endFreshPunches);
  }

  useEffect(() => {
    if (!active || punches === undefined || !userId) return;
    let cancelled = false;
    const key = seenKey(userId);

    const run = async () => {
      let previous = seen.current;
      if (!loaded.current) {
        const raw = await AsyncStorage.getItem(key).catch(() => null);
        const parsed = raw === null ? NaN : Number(raw);
        previous = Number.isFinite(parsed) ? parsed : null;
      }
      if (cancelled) return;
      loaded.current = true;
      seen.current = punches;
      setState((current) => seeFreshPunches(current, previous, punches));
      if (previous !== punches) void AsyncStorage.setItem(key, String(punches)).catch(() => undefined);
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [punches, userId, active]);

  return state;
}
