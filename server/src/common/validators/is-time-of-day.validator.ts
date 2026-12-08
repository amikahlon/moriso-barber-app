import { applyDecorators } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';
import { TIME_OF_DAY_PATTERN } from '../time/time.utils';

/** Validates an "HH:MM" (24h) string. */
export const IsTimeOfDay = () =>
  applyDecorators(
    IsString(),
    Matches(TIME_OF_DAY_PATTERN, { message: 'פורמט שגוי — HH:MM' }),
  );
