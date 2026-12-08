import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI configuration (Prisma ORM 7).
 *
 * The CLI (migrate, db pull, studio) must talk to Postgres directly, not
 * through Supabase's transaction pooler, so it uses DIRECT_URL.
 * `prisma generate` does not need a database at all, so a missing URL must not
 * break the build. That's why this reads `process.env` instead of Prisma's
 * `env()` helper, which throws when the variable is missing.
 *
 * The running app uses DATABASE_URL (the pooler). See src/prisma/prisma.service.ts.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
