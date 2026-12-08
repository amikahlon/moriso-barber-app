import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Parses a positive integer parameter (lenient, like `parseInt`).
 * Accepts a string or a number (the global ValidationPipe may already have
 * converted it).
 */
@Injectable()
export class ParsePositiveIntPipe implements PipeTransform<unknown, number> {
  constructor(private readonly max = Number.MAX_SAFE_INTEGER) {}

  transform(value: unknown): number {
    const parsed =
      typeof value === 'string' || typeof value === 'number'
        ? parseInt(String(value), 10)
        : NaN;
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > this.max) {
      throw new BadRequestException(`ערך לא תקין: ${String(value)}`);
    }
    return parsed;
  }
}
