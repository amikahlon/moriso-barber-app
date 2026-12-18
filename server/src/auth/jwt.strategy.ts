import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthKeysUnavailableError } from '../common/guards/auth-keys-unavailable.error';
import type { EnvironmentVariables } from '../config/env.validation';
import type { users } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

interface SupabaseJwtPayload {
  sub: string;
  email: string;
}

/**
 * Verifies Supabase access tokens against the project's public signing keys
 * (JWKS) and loads the matching user. Its return value becomes `request.user`.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService<EnvironmentVariables, true>,
    private readonly prisma: PrismaService,
  ) {
    const supabaseUrl = config.get('SUPABASE_URL', { infer: true });

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Only asymmetric keys from JWKS; signed-in users only.
      algorithms: ['ES256', 'RS256'],
      audience: 'authenticated',
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${supabaseUrl}/auth/v1/.well-known/jwks.json`,
        handleSigningKeyError: (err, cb) => {
          // No key for the token's key id: the token is not one of ours, so
          // it stays a 401, as before.
          if (err?.name === 'SigningKeyNotFoundError') return cb(null);
          // The keys could not be fetched at all: the token was never checked.
          // JwtAuthGuard turns this into a 503 instead of a 401.
          return cb(new AuthKeysUnavailableError(err));
        },
      }),
    });
  }

  async validate(payload: SupabaseJwtPayload): Promise<users> {
    const user = await this.prisma.users.findUnique({
      where: { id: payload.sub },
    });
    if (!user) throw new UnauthorizedException('משתמש לא נמצא');
    return user;
  }
}
