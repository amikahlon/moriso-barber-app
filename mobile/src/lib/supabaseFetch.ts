/** Longest an ordinary Supabase request may take; React Native's fetch has no limit of its own. */
export const SUPABASE_REQUEST_TIMEOUT_MS = 10000;

/**
 * Longer for the token refresh. Supabase replaces the refresh token as it
 * answers, so giving up on a slow answer leaves the app holding the old one,
 * which Supabase accepts again only for a short while. A refresh that does
 * arrive, however slowly, is worth waiting for: losing it can sign the person out.
 */
export const TOKEN_REFRESH_TIMEOUT_MS = 25000;

const urlOf = (input: RequestInfo | URL) =>
  typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

const isTokenRefresh = (input: RequestInfo | URL) => {
  try {
    const url = new URL(urlOf(input));
    return url.pathname.endsWith("/token") && url.searchParams.get("grant_type") === "refresh_token";
  } catch {
    return false;
  }
};

export const timeoutFor = (input: RequestInfo | URL) =>
  isTokenRefresh(input) ? TOKEN_REFRESH_TIMEOUT_MS : SUPABASE_REQUEST_TIMEOUT_MS;

/**
 * Supabase's requests with a time limit. Without one, a token refresh against
 * a server that never answers would hold up every API request behind it (they
 * wait for the token before their own timeout starts). A request cut off here
 * fails like a dropped connection: Supabase keeps the session and tries again
 * later, exactly as it does offline.
 */
export const createFetchWithTimeout =
  (baseFetch: typeof fetch, timeoutOf: (input: RequestInfo | URL) => number = timeoutFor): typeof fetch =>
  (input, init) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutOf(input));
    const callerSignal = init?.signal;
    if (callerSignal?.aborted) controller.abort();
    else callerSignal?.addEventListener("abort", () => controller.abort(), { once: true });

    return baseFetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timeoutId));
  };
