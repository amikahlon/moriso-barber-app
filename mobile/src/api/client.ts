import axios from "axios";

import { triggerUnauthorizedHandler } from "../features/auth/lib/unauthorized-handler";
import { isInvalidRefreshTokenError } from "../features/auth/utils/sessionErrors";
import { clearStoredSupabaseSession, supabase } from "../lib/supabase";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    skipUnauthorizedHandler?: boolean;
    /** Set on the one retry after a session refresh, so a second 401 never loops. */
    retriedAfterRefresh?: boolean;
  }
}

const BASE_URL = process.env.EXPO_PUBLIC_API_URL;
const API_TIMEOUT_MS = 12000;

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Every signed-in request belongs to the session it started in. Signing out
 * aborts them all, so no answer for the last person lands after they left,
 * and no request still waiting for a token goes out with the next person's.
 */
let sessionRequests = new AbortController();

/**
 * After a refresh that worked, the server still said 401: the session is
 * fine (Supabase just renewed it), so the server cannot check tokens right
 * now. For a short while, other 401s fail as they are, without refreshing
 * again: one refresh per request would hammer Supabase, and its rate limit
 * would end the session for real.
 */
const REFUSED_AFTER_REFRESH_COOLDOWN_MS = 60 * 1000;
let refusedAfterRefreshAt: number | null = null;

const inRefreshCooldown = () =>
  refusedAfterRefreshAt !== null && Date.now() - refusedAfterRefreshAt < REFUSED_AFTER_REFRESH_COOLDOWN_MS;

export const abortSessionRequests = () => {
  sessionRequests.abort();
  sessionRequests = new AbortController();
  refusedAfterRefreshAt = null;
};

const getCurrentSessionSafely = async () => {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      if (isInvalidRefreshTokenError(error)) {
        await clearStoredSupabaseSession();
      }

      return { session: null };
    }

    return { session: data.session };
  } catch (error) {
    if (isInvalidRefreshTokenError(error)) {
      await clearStoredSupabaseSession();
      return { session: null };
    }

    throw error;
  }
};

apiClient.interceptors.request.use(async (config) => {
  if (config.skipAuth) {
    return config;
  }

  // Taken before waiting for the token: an abort meanwhile still stops it.
  config.signal ??= sessionRequests.signal;
  const { session } = await getCurrentSessionSafely();

  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      if (error.config?.skipUnauthorizedHandler) {
        return Promise.reject(error);
      }

      // Refreshed just now and still refused: the session is valid (Supabase
      // renewed it), so this is the server's trouble, not a reason to sign the
      // person out. The request fails like any error, with no data and no
      // further retry; the screen offers "נסה שוב". A really dead session is
      // caught by the refresh itself, which then signs out below.
      if (error.config?.retriedAfterRefresh) {
        refusedAfterRefreshAt = Date.now();
        return Promise.reject(error);
      }

      // The server is refusing fresh tokens: refreshing again would not help.
      if (inRefreshCooldown()) {
        return Promise.reject(error);
      }

      try {
        const {
          data: { session },
          error: refreshError,
        } = await supabase.auth.refreshSession();

        if (!refreshError && session && error.config) {
          error.config.headers = error.config.headers ?? {};
          error.config.headers.Authorization = `Bearer ${session.access_token}`;
          error.config.retriedAfterRefresh = true;
          return apiClient.request(error.config);
        }

        if (refreshError) {
          if (isInvalidRefreshTokenError(refreshError)) {
            await clearStoredSupabaseSession();
            await triggerUnauthorizedHandler();
          }

          return Promise.reject(error);
        }

        await clearStoredSupabaseSession();
        await triggerUnauthorizedHandler();
        return Promise.reject(error);
      } catch (refreshError) {
        if (isInvalidRefreshTokenError(refreshError)) {
          await clearStoredSupabaseSession();
          await triggerUnauthorizedHandler();
        }

        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);
