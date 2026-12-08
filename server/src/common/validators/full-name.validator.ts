import { applyDecorators } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { FULL_NAME_MAX_LENGTH } from '../constants';

/** A person's display name, capped so nobody can store huge strings. */
export const IsFullName = () =>
  applyDecorators(
    IsString(),
    MaxLength(FULL_NAME_MAX_LENGTH, {
      message: `השם ארוך מדי (עד ${FULL_NAME_MAX_LENGTH} תווים)`,
    }),
  );
