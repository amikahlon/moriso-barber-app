import { supabase } from "../../../lib/supabase";

/**
 * The sign-out request to Supabase, while it is still on its way. Signing out
 * stops waiting for it after a few seconds, but the request itself goes on
 * (bounded by the Supabase request timeout), and when it ends Supabase clears
 * the session and announces SIGNED_OUT. A sign-in in the meantime must wait
 * for that, or it would land on the next person's fresh session.
 */
let pendingSignOut: Promise<unknown> | null = null;

export const startServerSignOut = () => {
  // "local": ends only this device's session (its refresh token is revoked on
  // the server too). The default, "global", would sign the person out of every
  // other phone and tablet they use.
  const request = supabase.auth.signOut({ scope: "local" });
  pendingSignOut = request;
  request
    .catch(() => undefined)
    .finally(() => {
      if (pendingSignOut === request) pendingSignOut = null;
    });
  return request;
};

/** Resolves once no sign-out is still on its way; never throws. */
export const waitForPendingSignOut = async () => {
  await pendingSignOut?.catch(() => undefined);
};
