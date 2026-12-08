import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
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

/**
 * Takes a Postgres advisory lock that is held until the surrounding
 * transaction ends. Concurrent requests using the same key wait their turn.
 * Must be called with a transaction client.
 */
export async function lockForTransaction(tx: Db, key: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ADVISORY_LOCK_NAMESPACE}::int, hashtext(${key}))`;
}
