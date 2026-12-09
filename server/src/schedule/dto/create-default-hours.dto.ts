import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { IsTimeOfDay } from '../../common';

const DAY_OF_WEEK_MESSAGE = 'יש לבחור יום בשבוע (1=ראשון ... 7=שבת)';

export class CreateDefaultHoursDto {
  /**
   * Required: default hours always belong to one weekday. (Rows without a
   * weekday never applied to any day, so they are no longer accepted.)
   */
  @ApiProperty({
    example: 6,
    minimum: 1,
    maximum: 7,
    description: '1=ראשון ... 7=שבת',
  })
  @IsInt({ message: DAY_OF_WEEK_MESSAGE })
  @Min(1, { message: DAY_OF_WEEK_MESSAGE })
  @Max(7, { message: DAY_OF_WEEK_MESSAGE })
  dayOfWeek!: number;

  @ApiProperty({ example: '08:00' })
  @IsTimeOfDay()
  startTime!: string;

  @ApiProperty({ example: '18:00' })
  @IsTimeOfDay()
  endTime!: string;
}
