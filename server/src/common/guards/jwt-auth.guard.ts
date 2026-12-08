import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Requires a valid Supabase access token. Responds 401 otherwise. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
