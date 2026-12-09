import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { TimeRangeDto } from './time-range.dto';

/** A day rarely has more than 2-3 ranges (morning / evening). */
export const MAX_RANGES_PER_DAY = 10;

/** Validates a list of `TimeRangeDto` (each item and the list size). */
export const IsWorkingHoursList = () =>
  applyDecorators(
    IsArray(),
    ArrayMaxSize(MAX_RANGES_PER_DAY, {
      message: `ניתן להגדיר עד ${MAX_RANGES_PER_DAY} טווחי שעות ביום`,
    }),
    ValidateNested({ each: true }),
    Type(() => TimeRangeDto),
  );
