import {
  BadRequestException,
  Injectable,
  Optional,
  PipeTransform,
} from '@nestjs/common';
import { isDateString } from 'class-validator';
import { toDateOnly } from '../time/time.utils';

/**
 * Query/path parameter "2026-05-01" -> date-only value. Responds 400 if invalid.
 * With `{ optional: true }` a missing value passes through as `undefined`.
 */
@Injectable()
export class ParseDateOnlyPipe implements PipeTransform<
  unknown,
  Date | undefined
> {
  constructor(
    @Optional() private readonly options: { optional?: boolean } = {},
  ) {}

  transform(value: unknown): Date | undefined {
    if (value === undefined && this.options.optional) return undefined;
    if (typeof value !== 'string' || !isDateString(value)) {
      throw new BadRequestException('תאריך לא תקין — YYYY-MM-DD');
    }
    return toDateOnly(value);
  }
}
