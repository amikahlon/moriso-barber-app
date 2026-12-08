import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { isDateString } from 'class-validator';
import { toDateOnly } from '../time/time.utils';

/** Query/path parameter "2026-05-01" -> date-only value. Responds 400 if invalid. */
@Injectable()
export class ParseDateOnlyPipe implements PipeTransform<unknown, Date> {
  transform(value: unknown): Date {
    if (typeof value !== 'string' || !isDateString(value)) {
      throw new BadRequestException('תאריך לא תקין — YYYY-MM-DD');
    }
    return toDateOnly(value);
  }
}
