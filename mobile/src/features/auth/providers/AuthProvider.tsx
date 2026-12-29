import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";

import { abortSessionRequests } from "../../../api/client";
import {
  clearStoredSupabaseSession,
  readStoredSupabaseSession,
  supabase,
} from "../../../lib/supabase";
import {
  unregisterExpoPushToken,
  useExpoPushToken,
} from "../../notifications/hooks/useExpoPushToken";
import { clearAuthQueries } from "../constants/queryKeys";
import { clearCachedUser, seedCachedUser } from "../lib/cached-user";
import { startServerSignOut } from "../lib/server-sign-out";
import { setUnauthorizedHandler } from "../lib/unauthorized-handler";
import {
  getAuthErrorMessageForLog,
  isInvalidRefreshTokenError,
} from "../utils/sessionErrors";

const AUTH_BOOTSTRAP_TIMEOUT_MS = 6000;
/** Telling Supabase about the sign-out never holds the button up for long; the request may finish later. */
const SERVER_SIGN_OUT_TIMEOUT_MS = 6000;
const SESSION_REFRESH_GRACE_SECONDS = 60;

interface AuthContextValue {
  session: Session | null;
  isAuthReady: boolean;
  isSigningOut: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, label: string) =>
  new Promise<T>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out`));
    }, timeoutMs);

    promise
      .then(resolve)
      .catch(reject)
      .finally(() => clearTimeout(timeoutId));
  });

const shouldRefreshSession = (session: Session | null) => {
  if (!session?.expires_at) {
    return false;
  }

  const expiresInSeconds = session.expires_at - Date.now() / 1000;
  return expiresInSeconds <= SESSION_REFRESH_GRACE_SECONDS;
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  /** Stops the last person's requests and forgets their data. */
  const clearUserState = useCallback(() => {
    abortSessionRequests();
    clearAuthQueries(queryClient);
    void clearCachedUser();
  }, [queryClient]);

  useExpoPushToken(isAuthReady && !!session?.user?.id, session?.user?.id);

  /**
   * The session ended without our sign-out (a dead refresh token, Supabase
   * signing out by itself): it can no longer ask the server to forget this
   * device, so the device stops receiving that account's notifications itself.
   * A no-op when nothing is registered; our own sign-out handles its own.
   */
  const detachPushAfterSessionLoss = useCallback(() => {
    if (!signingOutRef.current) void unregisterExpoPushToken({ reachServer: false });
  }, []);

  /**
   * Always ends the session on this device. The server is told when it can be
   * reached; with no connection, the saved session is removed here anyway, so
   * the button never leaves someone signed in.
   */
  const signOut = useCallback(async () => {
    if (signingOutRef.current) {
      return;
    }

    signingOutRef.current = true;
    setIsSigningOut(true);

    try {
      // Needs the session, so it goes first. Bounded, with an offline fallback.
      await unregisterExpoPushToken();

      let signedOut = false;
      try {
        const { error } = await withTimeout(startServerSignOut(), SERVER_SIGN_OUT_TIMEOUT_MS, "Sign-out");
        signedOut = !error;
        if (error && !isInvalidRefreshTokenError(error)) {
          console.warn("Sign-out reached no server, ending it on this device:", getAuthErrorMessageForLog(error));
        }
      } catch (error) {
        console.warn("Sign-out failed, ending it on this device:", getAuthErrorMessageForLog(error));
      }

      if (!signedOut) {
        await clearStoredSupabaseSession();
        setSession(null);
      }
    } finally {
      clearUserState();
      signingOutRef.current = false;
      setIsSigningOut(false);
    }
  }, [clearUserState]);

  useEffect(() => {
    let isMounted = true;

    /**
     * A refresh that failed for want of a connection leaves Supabase reporting
     * no session, though it is still saved: keep the person signed in (requests
     * refresh it once the connection returns) instead of showing a guest.
     */
    const keepStoredSession = async () => {
      const stored = await readStoredSupabaseSession();

      if (!stored) {
        // Really signed out (e.g. Supabase dropped a dead session at launch).
        detachPushAfterSessionLoss();
        return;
      }

      await seedCachedUser(queryClient, stored.user.id);
      if (isMounted) {
        setSession(stored);
      }
    };

    const bootstrap = async () => {
      // Whose saved details to put in the cache before the app shows anything.
      let resolvedUserId: string | undefined;
      try {
        const {
          error,
          data: { session: currentSession },
        } = await withTimeout(
          supabase.auth.getSession(),
          AUTH_BOOTSTRAP_TIMEOUT_MS,
          "Auth bootstrap",
        );

        if (error) {
          throw error;
        }

        if (!isMounted) {
          return;
        }

        if (shouldRefreshSession(currentSession)) {
          const {
            data: { session: refreshedSession },
            error: refreshError,
          } = await withTimeout(
            supabase.auth.refreshSession(),
            AUTH_BOOTSTRAP_TIMEOUT_MS,
            "Auth bootstrap",
          );

          if (refreshError) {
            if (isInvalidRefreshTokenError(refreshError)) {
              await clearStoredSupabaseSession();
              clearUserState();
              detachPushAfterSessionLoss();

              if (isMounted) {
                setSession(null);
              }

              return;
            }

            console.warn(
              "Auth session refresh failed:",
              getAuthErrorMessageForLog(refreshError),
            );
          } else if (refreshedSession) {
            resolvedUserId = refreshedSession.user.id;
            setSession(refreshedSession);
            return;
          }
        }

        resolvedUserId = currentSession?.user.id;
        setSession(currentSession);
      } catch (error) {
        if (isInvalidRefreshTokenError(error)) {
          await clearStoredSupabaseSession();
          clearUserState();
          detachPushAfterSessionLoss();

          if (isMounted) {
            setSession(null);
          }

          return;
        }

        console.warn(
          "Auth bootstrap failed:",
          getAuthErrorMessageForLog(error),
        );
        await keepStoredSession();
      } finally {
        if (resolvedUserId) await seedCachedUser(queryClient, resolvedUserId);
        if (isMounted) {
          setIsAuthReady(true);
        }
      }
    };

    void bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) {
        return;
      }

      // Not a sign-out: the first check came back empty, possibly for want of
      // a connection. Supabase calls must not be awaited in here, storage may.
      if (event === "INITIAL_SESSION" && !nextSession) {
        void keepStoredSession();
        return;
      }

      setSession(nextSession);
      setIsAuthReady(true);

      if (!nextSession) {
        clearUserState();
        detachPushAfterSessionLoss();
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [clearUserState, detachPushAfterSessionLoss, queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(signOut);

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [signOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthReady,
      isSigningOut,
      signOut,
    }),
    [isAuthReady, isSigningOut, session, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext must be used within AuthProvider");
  }

  return context;
};
