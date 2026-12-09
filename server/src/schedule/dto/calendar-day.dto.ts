import { ApiProperty } from '@nestjs/swagger';
import type { ConflictingBooking } from '../booking-conflicts.service';
import type { HoursSource } from '../working-hours.service';

/** Response shapes of the calendar endpoints (documentation + typing). */

export class TimeRangeView {
  @ApiProperty({ example: '09:00' })
  startTime!: string;

  @ApiProperty({ example: '13:00' })
  endTime!: string;
}

export class StoredTimeRangeView extends TimeRangeView {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}

export class CalendarDayDto {
  @ApiProperty({ example: '2026-05-01' })
  date!: string;

  @ApiProperty({ example: 6, description: '1=ראשון ... 7=שבת' })
  dayOfWeek!: number;

  @ApiProperty({ description: 'התאריך כבר עבר (לפי שעון העסק)' })
  isPast!: boolean;

  @ApiProperty({ description: 'היום פתוח לקביעת תורים' })
  isOpen!: boolean;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  openDayId!: string | null;

  @ApiProperty({
    enum: ['custom', 'default'],
    nullable: true,
    description:
      'מאיפה מגיעות שעות העבודה: custom = שעות מיוחדות ליום, default = שעות ברירת המחדל. null ביום סגור',
  })
  hoursSource!: HoursSource | null;

  @ApiProperty({
    type: [TimeRangeView],
    description: 'השעות שבהן אפשר לקבוע תור ביום הזה. ריק ביום סגור',
  })
  workingHours!: TimeRangeView[];

  @ApiProperty({
    type: [TimeRangeView],
    description:
      'שעות ברירת המחדל של היום בשבוע — גם ביום סגור (ההצעה בעת פתיחת יום)',
  })
  defaultHours!: TimeRangeView[];

  @ApiProperty({
    type: [StoredTimeRangeView],
    description: 'השעות המיוחדות שהוגדרו ליום (אם יש)',
  })
  customHours!: StoredTimeRangeView[];

  @ApiProperty({ type: [StoredTimeRangeView] })
  blockedTimes!: StoredTimeRangeView[];

  @ApiProperty({ description: 'מספר התורים הפעילים ביום' })
  activeBookingsCount!: number;
}

export class ConflictingBookingView implements ConflictingBooking {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '2026-05-01' })
  date!: string;

  @ApiProperty({ example: '17:30' })
  startTime!: string;

  @ApiProperty({ example: 'יוסי לוי' })
  customerName!: string;
}

export class CalendarDayWithConflictsDto extends CalendarDayDto {
  @ApiProperty({
    type: [ConflictingBookingView],
    description: 'תורים שנשארו מחוץ לשעות העבודה (רק כשאושר confirmConflicts)',
  })
  conflictingBookings!: ConflictingBookingView[];
}
