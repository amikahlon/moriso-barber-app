import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDivisibleBy,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsFullName } from '../../common';
import { CreateBookingDto } from './create-booking.dto';

/** Trims a string; an empty string becomes "not sent". */
const trimToUndefined = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

/** Admin bookings move in 5-minute steps (start time and length). */
export const ADMIN_BOOKING_STEP_MINUTES = 5;
export const ADMIN_BOOKING_MAX_MINUTES = 8 * 60;

export const STEP_MESSAGE = `בקפיצות של ${ADMIN_BOOKING_STEP_MINUTES} דקות`;

/**
 * A booking made by the admin. Same fields as a customer booking, plus who
 * it is for, exactly one of:
 *  - `customerId`: a registered customer, or
 *  - `guestName` (+ optional `guestPhone`): a walk-in / phone customer.
 *
 * Unlike a customer, the admin may start at any 5-minute mark (not only on
 * the slot grid) and may set a custom length for this one booking.
 */
export class AdminCreateBookingDto extends CreateBookingDto {
  @ApiPropertyOptional({
    example: 10,
    minimum: ADMIN_BOOKING_STEP_MINUTES,
    maximum: ADMIN_BOOKING_MAX_MINUTES,
    description:
      `משך התור בדקות, ${STEP_MESSAGE}. בלי השדה — משך השירות. ` +
      'משנה רק את התור הזה (המחיר נשאר מחיר השירות).',
  })
  @IsOptional()
  @IsInt({ message: 'משך התור חייב להיות מספר שלם של דקות' })
  @Min(ADMIN_BOOKING_STEP_MINUTES, {
    message: `משך התור חייב להיות לפחות ${ADMIN_BOOKING_STEP_MINUTES} דקות`,
  })
  @Max(ADMIN_BOOKING_MAX_MINUTES, {
    message: `משך התור יכול להיות עד ${ADMIN_BOOKING_MAX_MINUTES / 60} שעות`,
  })
  @IsDivisibleBy(ADMIN_BOOKING_STEP_MINUTES, {
    message: `משך התור חייב להיות ${STEP_MESSAGE}`,
  })
  durationMinutes?: number;

  @ApiPropertyOptional({ example: 'uuid-of-customer' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ example: 'יוסי לוי', maxLength: 100 })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsFullName()
  @IsNotEmpty()
  guestName?: string;

  @ApiPropertyOptional({ example: '050-1234567', maxLength: 20 })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  @MaxLength(20)
  @Matches(/^[0-9+\-\s()]+$/, { message: 'מספר טלפון לא תקין' })
  guestPhone?: string;
}
