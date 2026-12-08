import { SetMetadata } from '@nestjs/common';
import type { Role } from '../constants';

export const ROLES_KEY = 'roles';

/** Restricts an endpoint to the given roles. Use together with `RolesGuard`. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
