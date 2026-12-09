import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { BlockedTimesService } from './blocked-times.service';
import { BookingConflictsService } from './booking-conflicts.service';
import { CalendarService } from './calendar.service';
import { CustomDayHoursService } from './custom-day-hours.service';
import { DefaultHoursService } from './default-hours.service';
import { OpenDaysService } from './open-days.service';
import { ScheduleController } from './schedule.controller';
import { SlotsService } from './slots.service';
import { WorkingHoursService } from './working-hours.service';

/**
 * The shop's calendar: open days, working hours, blocked times and free slots.
 * (Named "Business" so it isn't confused with @nestjs/schedule, used for cron jobs.)
 */
@Module({
  imports: [SettingsModule],
  controllers: [ScheduleController],
  providers: [
    OpenDaysService,
    DefaultHoursService,
    CustomDayHoursService,
    BlockedTimesService,
    WorkingHoursService,
    BookingConflictsService,
    CalendarService,
    SlotsService,
  ],
  exports: [SlotsService],
})
export class BusinessScheduleModule {}
