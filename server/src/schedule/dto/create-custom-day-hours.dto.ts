import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { IsTimeOfDay } from '../../common';

export class CreateCustomDayHoursDto {
  @ApiProperty({ example: 'uuid-of-open-day' })
  @IsUUID()
  openDayId!: string;

  @ApiProperty({ example: '08:00' })
  @IsTimeOfDay()
  startTime!: string;

  @ApiProperty({ example: '13:00' })
  @IsTimeOfDay()
  endTime!: string;
}
