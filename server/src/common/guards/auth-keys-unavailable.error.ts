/**
 * The server could not get Supabase's public signing keys (JWKS) to check a
 * token: Supabase unreachable or answering with an error, a timeout, or our
 * own limit on key requests. It says nothing about the token itself, so the
 * request is refused as "try again later" (503), not "signed out" (401).
 */
export class AuthKeysUnavailableError extends Error {
  constructor(readonly reason: unknown) {
    super('Auth signing keys unavailable');
    this.name = 'AuthKeysUnavailableError';
  }
}
