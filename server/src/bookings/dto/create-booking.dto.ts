import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';
import { IsTimeOfDay } from '../../common';

export class CreateBookingDto {
  @ApiProperty({ example: 'uuid-of-service' })
  @IsUUID()
  serviceId!: string;

  @ApiProperty({ example: '2026-05-01' })
  @IsDateString()
  date!: string;

  @ApiProperty({ example: '10:00' })
  @IsTimeOfDay()
  startTime!: string;

  @ApiPropertyOptional({ example: 'מעדיף תספורת קצרה בצדדים' })
  @IsOptional()
  @IsString()
  notes?: string;
}
