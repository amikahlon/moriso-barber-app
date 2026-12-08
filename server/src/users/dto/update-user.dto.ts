import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';
import { IsFullName } from '../../common';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'דניאל כהן', maxLength: 100 })
  @IsOptional()
  @IsFullName()
  fullName?: string;

  @ApiPropertyOptional({ example: '0501234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'מעדיף תספורת קצרה' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: '1995-06-15' })
  @IsOptional()
  @IsDateString()
  birthDate?: string;
}
