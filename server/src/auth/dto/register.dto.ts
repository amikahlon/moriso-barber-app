import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { IsFullName, IsNormalizedEmail } from '../../common';

export class RegisterDto {
  @ApiProperty({ example: 'דניאל כהן', maxLength: 100 })
  @IsFullName()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty({ example: 'daniel@gmail.com' })
  @IsNormalizedEmail()
  email!: string;

  @ApiPropertyOptional({ example: '0501234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiPropertyOptional({ example: '1995-06-15' })
  @IsOptional()
  @IsDateString()
  birthDate?: string;
}
