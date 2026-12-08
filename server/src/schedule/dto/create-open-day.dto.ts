import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class CreateOpenDayDto {
  @ApiProperty({ example: '2026-05-01' })
  @IsDateString()
  date!: string;
}
