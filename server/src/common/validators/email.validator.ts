import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty } from 'class-validator';

/** " Dana@Mail.com " -> "dana@mail.com". Use for every email the API receives. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Validates an email after normalizing it (trimmed, lowercase), so
 * "Dana@Mail.com" and "dana@mail.com" are the same account.
 */
export const IsNormalizedEmail = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? normalizeEmail(value) : value,
    ),
    IsEmail(),
    IsNotEmpty(),
  );
