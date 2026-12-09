import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { TimeRangeDto } from './time-range.dto';
import { IsWorkingHoursList, MAX_RANGES_PER_DAY } from './working-hours-list';

export class ReplaceDayHoursDto {
  @ApiProperty({
    type: [TimeRangeDto],
    maxItems: MAX_RANGES_PER_DAY,
    description:
      'כל השעות החדשות של היום (מחליפות את הקיימות). רשימה ריקה — חזרה לשעות ברירת המחדל.',
    example: [
      { startTime: '09:00', endTime: '13:00' },
      { startTime: '16:00', endTime: '20:00' },
    ],
  })
  @IsWorkingHoursList()
  hours!: TimeRangeDto[];

  @ApiPropertyOptional({
    default: false,
    description:
      'אם יש תורים שיישארו מחוץ לשעות החדשות, השרת מחזיר 409 עם הרשימה ולא משנה כלום. ' +
      'שלח true (אחרי שהמנהל אישר) כדי לבצע בכל זאת. תורים לא מבוטלים אוטומטית.',
  })
  @IsOptional()
  @IsBoolean()
  confirmConflicts?: boolean;
}
