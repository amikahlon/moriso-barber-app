import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { IsNormalizedEmail } from '../../common';

export class LoginDto {
  @ApiProperty({ example: 'daniel@gmail.com' })
  @IsNormalizedEmail()
  email!: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(6)
  password!: string;
}
