import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsFullName } from '../../common';
import { CreateBookingDto } from './create-booking.dto';

/** Trims a string; an empty string becomes "not sent". */
const trimToUndefined = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

/**
 * A booking made by the admin. Same fields as a customer booking, plus who
 * it is for, exactly one of:
 *  - `customerId`: a registered customer, or
 *  - `guestName` (+ optional `guestPhone`): a walk-in / phone customer.
 */
export class AdminCreateBookingDto extends CreateBookingDto {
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
