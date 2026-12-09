import {
  IsString,
  IsOptional,
  IsInt,
  IsTimeZone,
  IsBoolean,
  Min,
  Validate,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsMultipleOf15 } from '../../common';

export class UpdateSettingsDto {
  @ApiPropertyOptional({ example: 'מספרת מוריסו' })
  @IsOptional()
  @IsString()
  businessName?: string;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(15)
  @Validate(IsMultipleOf15)
  slotIntervalMinutes?: number;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @IsInt()
  @Min(0)
  minCancelNoticeMinutes?: number;

  @ApiPropertyOptional({ example: 'Asia/Jerusalem' })
  @IsOptional()
  @IsTimeZone({ message: 'אזור זמן לא תקין' })
  timezone?: string;

  @ApiPropertyOptional({ example: 'רוטשילד 12, תל אביב' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'https://maps.google.com/...' })
  @IsOptional()
  @IsString()
  googleMapsUrl?: string;

  @ApiPropertyOptional({ example: '0501234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    example: true,
    description:
      'קביעת תורים אונליין. false — לקוחות לא יכולים לקבוע (ולא רואים שעות פנויות); ' +
      'המנהל עדיין יכול לקבוע, ותורים קיימים וביטולים לא מושפעים.',
  })
  @IsOptional()
  @IsBoolean()
  isBookingEnabled?: boolean;

  @ApiPropertyOptional({ example: 'https://instagram.com/...' })
  @IsOptional()
  @IsString()
  instagramUrl?: string;

  @ApiPropertyOptional({ example: 'https://facebook.com/...' })
  @IsOptional()
  @IsString()
  facebookUrl?: string;

  @ApiPropertyOptional({ example: 'https://example.com/logo.png' })
  @IsOptional()
  @IsString()
  logoUrl?: string;
}
