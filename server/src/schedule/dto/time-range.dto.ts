import { ApiProperty } from '@nestjs/swagger';
import { IsTimeOfDay } from '../../common';

/** One working-hours range of a day. */
export class TimeRangeDto {
  @ApiProperty({ example: '09:00' })
  @IsTimeOfDay()
  startTime!: string;

  @ApiProperty({ example: '13:00' })
  @IsTimeOfDay()
  endTime!: string;
}
