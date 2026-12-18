import {
  ExecutionContext,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthKeysUnavailableError } from './auth-keys-unavailable.error';

/**
 * Requires a valid Supabase access token. Responds 401 otherwise, and 503
 * when the token could not be checked at all (Supabase's signing keys were
 * unavailable): a client must not treat that as a bad token and sign out.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  override handleRequest<TUser>(
    err: unknown,
    user: TUser,
    info: unknown,
    context: ExecutionContext,
    status?: unknown,
  ): TUser {
    if (!err && !user && info instanceof AuthKeysUnavailableError) {
      this.logger.warn(
        `Token not checked, signing keys unavailable: ${describe(info.reason)}`,
      );
      throw new ServiceUnavailableException(
        'לא ניתן לאמת את ההתחברות כרגע. נסה שוב בעוד רגע.',
      );
    }
    // Everything else exactly as before: AuthGuard's own handling (401).
    return super.handleRequest(err, user, info, context, status);
  }
}

const describe = (reason: unknown) =>
  reason instanceof Error
    ? `${reason.name}: ${reason.message}`
    : String(reason);
