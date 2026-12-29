import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** setTimeout's longest delay (about 24.8 days); a farther moment is waited for in steps. */
const MAX_DELAY_MS = 2 ** 31 - 1;

const nextAfter = (moments: readonly number[], now: number) => {
  let next = Infinity;
  for (const moment of moments) if (moment > now && moment < next) next = moment;
  return next;
};

/**
 * The current time (ms), renewed only when it passes one of `moments` (for
 * example the instants a booking closes for cancelling, begins and ends), and
 * whenever the app comes back to the foreground. One timer at a time, aimed at
 * the nearest future moment, cleared on every change and on unmount; nothing
 * runs while no moment lies ahead. Pass a memoized array: a new one each render
 * restarts the timer.
 */
export function useClockAt(moments: readonly number[]) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const next = nextAfter(moments, Date.now());
    if (next === Infinity) return;
    // Wakes at the moment itself; a timer that fires a little early just aims again.
    const id = setTimeout(() => setNow(Date.now()), Math.min(next - Date.now(), MAX_DELAY_MS));
    return () => clearTimeout(id);
  }, [moments, now]);

  // Timers sleep with the app in the background: catch up on return.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      if (status === "active") setNow(Date.now());
    });
    return () => subscription.remove();
  }, []);

  return now;
}
