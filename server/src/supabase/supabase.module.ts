import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { EnvironmentVariables } from '../config/env.validation';

/** Injection token for the server-side Supabase client (service role). */
export const SUPABASE_ADMIN = Symbol('SUPABASE_ADMIN');
export type SupabaseAdmin = SupabaseClient;

/**
 * One shared Supabase client for the whole app.
 * Session storage and auto-refresh are off: this is a stateless server, and
 * signing a user in must not leave that user's session (and refresh timers)
 * attached to the shared client.
 */
@Global()
@Module({
  providers: [
    {
      provide: SUPABASE_ADMIN,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService<EnvironmentVariables, true>,
      ): SupabaseAdmin =>
        createClient(
          config.get('SUPABASE_URL', { infer: true }),
          config.get('SUPABASE_SERVICE_ROLE_KEY', { infer: true }),
          {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
          },
        ),
    },
  ],
  exports: [SUPABASE_ADMIN],
})
export class SupabaseModule {}
