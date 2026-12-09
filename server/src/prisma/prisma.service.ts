import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { formatDateOnly } from '../common/time/time.utils';
import type { EnvironmentVariables } from '../config/env.validation';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { buildPoolConfig } from './pool-config';

/** A Prisma client or a transaction client. Lets helpers run inside `$transaction`. */
export type Db = Prisma.TransactionClient;

/** Namespace for this app's advisory locks, so they never collide with others. */
const ADVISORY_LOCK_NAMESPACE = 7_301;

const logger = new Logger('PrismaService');

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const poolConfig = buildPoolConfig(
      config.get('DATABASE_URL', { infer: true }),
      config.get('DATABASE_POOL_MAX', { infer: true }),
    );

    super({
      adapter: new PrismaPg(poolConfig, {
        onPoolError: (error) =>
          logger.error('Database pool error', error.stack),
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /** True when the database answers a trivial query. */
  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      logger.warn(`Health check failed: ${(error as Error).message}`);
      return false;
    }
  }
}

/** Options for the app's write transactions (they may wait on advisory locks). */
export const TRANSACTION_OPTIONS = { maxWait: 5_000, timeout: 15_000 } as const;

/**
 * Takes a Postgres advisory lock that is held until the surrounding
 * transaction ends. Concurrent requests using the same key wait their turn.
 * A `shared` lock only waits for exclusive holders of the same key.
 * Must be called with a transaction client.
 */
export async function lockForTransaction(
  tx: Db,
  key: string,
  { shared = false }: { shared?: boolean } = {},
): Promise<void> {
  if (shared) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(${ADVISORY_LOCK_NAMESPACE}::int, hashtext(${key}))`;
  } else {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ADVISORY_LOCK_NAMESPACE}::int, hashtext(${key}))`;
  }
}

/**
 * The default weekly hours apply to many days at once. Day work takes this
 * lock shared (days don't block each other); changing the default hours
 * takes it exclusively, so it waits for in-flight day work and holds off new.
 */
export function lockDefaultHours(
  tx: Db,
  { shared }: { shared: boolean },
): Promise<void> {
  return lockForTransaction(tx, 'schedule:default-hours', { shared });
}

/**
 * Serializes everything that reads or changes one calendar day: creating a
 * booking, opening/closing the day, and changing its hours or blocks.
 *
 * Lock order, everywhere: customer -> default hours -> day. A fixed order
 * means two transactions can never wait on each other (no deadlock).
 */
export async function lockDay(tx: Db, date: Date): Promise<void> {
  await lockDefaultHours(tx, { shared: true });
  await lockForTransaction(tx, `booking:date:${formatDateOnly(date)}`);
}
