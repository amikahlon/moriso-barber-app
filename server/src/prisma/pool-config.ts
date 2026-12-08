import type { PoolConfig } from 'pg';

const DEFAULT_POOL_MAX = 10;
const DEFAULT_ACQUIRE_TIMEOUT_SECONDS = 10;

/**
 * Turns DATABASE_URL into `pg` pool settings.
 *
 * Prisma 6 read some URL parameters itself (connection_limit, pool_timeout,
 * pgbouncer, sslmode=require...). Prisma 7 hands the connection to the `pg`
 * driver, which ignores the first ones and treats `sslmode=require` as
 * "verify the certificate", which fails against Supabase. We translate the
 * parameters here so an existing URL keeps working unchanged.
 */
export function buildPoolConfig(
  databaseUrl: string,
  poolMaxOverride?: number,
): PoolConfig {
  const url = new URL(databaseUrl);
  const params = url.searchParams;

  const connectionLimit = Number(params.get('connection_limit')) || undefined;
  const poolTimeout = Number(params.get('pool_timeout')) || undefined;
  const connectTimeout = Number(params.get('connect_timeout')) || undefined;

  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')) || undefined,
    application_name: params.get('application_name') ?? 'moriso-server',
    ssl: resolveSsl(url.hostname, params.get('sslmode')),
    max: poolMaxOverride ?? connectionLimit ?? DEFAULT_POOL_MAX,
    connectionTimeoutMillis:
      (connectTimeout ?? poolTimeout ?? DEFAULT_ACQUIRE_TIMEOUT_SECONDS) * 1000,
    idleTimeoutMillis: 30_000,
  };
}

/**
 * Matches what Prisma 6 did: encrypt the connection, but don't reject the
 * certificate unless verification was explicitly requested.
 */
function resolveSsl(
  hostname: string,
  sslmode: string | null,
): PoolConfig['ssl'] {
  switch (sslmode) {
    case 'disable':
      return false;
    case 'verify-ca':
    case 'verify-full':
      return { rejectUnauthorized: true };
    case 'require':
    case 'prefer':
    case 'no-verify':
      return { rejectUnauthorized: false };
    default:
      return isSupabaseHost(hostname) ? { rejectUnauthorized: false } : false;
  }
}

function isSupabaseHost(hostname: string): boolean {
  return (
    hostname.endsWith('.supabase.com') || hostname.endsWith('.supabase.co')
  );
}
