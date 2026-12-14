import { useEffect } from "react";
import * as SplashScreen from "expo-splash-screen";

// Keep the native splash up until the app knows who is signed in (module scope, per the docs).
void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 350, fade: true });

/** Never hold the splash longer than this; LaunchScreen takes over, identical to it. */
const MAX_HOLD_MS = 2500;

/**
 * Hides the native splash once `ready` turns true (or after MAX_HOLD_MS),
 * with a short fade on iOS. Anything still loading after that shows
 * LaunchScreen, which looks exactly like the splash.
 */
export function useSplashHandoff(ready: boolean) {
  useEffect(() => {
    if (ready) {
      SplashScreen.hide();
      return;
    }
    const timer = setTimeout(() => SplashScreen.hide(), MAX_HOLD_MS);
    return () => clearTimeout(timer);
  }, [ready]);
}
