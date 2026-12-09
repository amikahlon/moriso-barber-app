import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';
import { TimeRangeDto } from './time-range.dto';
import { IsWorkingHoursList, MAX_RANGES_PER_DAY } from './working-hours-list';

export class CreateOpenDayDto {
  @ApiProperty({ example: '2026-05-01' })
  @IsDateString()
  date!: string;

  @ApiPropertyOptional({
    type: [TimeRangeDto],
    maxItems: MAX_RANGES_PER_DAY,
    description:
      'שעות מיוחדות ליום. בלי השדה (או רשימה ריקה) — היום נפתח עם שעות ברירת המחדל. ' +
      'עם השדה — היום נפתח ישר עם השעות האלה, בפעולה אחת.',
    example: [{ startTime: '12:00', endTime: '16:00' }],
  })
  @IsOptional()
  @IsWorkingHoursList()
  hours?: TimeRangeDto[];
}
