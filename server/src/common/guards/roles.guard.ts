import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { users } from '../../generated/prisma/client';
import type { Role } from '../constants';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Runs after `JwtAuthGuard` and checks the user's role against `@Roles()`.
 * Responds 403 when the role is not allowed.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest<{ user?: users }>();
    if (!user || !requiredRoles.includes(user.role as Role)) {
      throw new ForbiddenException('אין לך הרשאה לבצע פעולה זו');
    }
    return true;
  }
}
