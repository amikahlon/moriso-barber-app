import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { users } from '../../generated/prisma/client';

/** Injects the authenticated user (set by `JwtStrategy`) into a handler. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): users =>
    ctx.switchToHttp().getRequest<{ user: users }>().user,
);
