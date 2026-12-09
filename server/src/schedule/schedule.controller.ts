import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  MAX_DATE_RANGE_DAYS,
  ParseDateOnlyPipe,
  ParsePositiveIntPipe,
  ParseUuidPipe,
  Role,
  Roles,
  RolesGuard,
  toDateRange,
} from '../common';
import type { users } from '../generated/prisma/client';
import { BlockedTimesService } from './blocked-times.service';
import { CalendarService } from './calendar.service';
import { CustomDayHoursService } from './custom-day-hours.service';
import { DefaultHoursService } from './default-hours.service';
import {
  CalendarDayDto,
  CalendarDayWithConflictsDto,
} from './dto/calendar-day.dto';
import { CreateBlockedTimeDto } from './dto/create-blocked-time.dto';
import { CreateCustomDayHoursDto } from './dto/create-custom-day-hours.dto';
import { CreateDefaultHoursDto } from './dto/create-default-hours.dto';
import { CreateOpenDayDto } from './dto/create-open-day.dto';
import { ReplaceDayHoursDto } from './dto/replace-day-hours.dto';
import { OpenDaysService } from './open-days.service';
import { SlotsService } from './slots.service';

const MINUTES_PER_DAY = 24 * 60;

@ApiTags('schedule')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('schedule')
export class ScheduleController {
  constructor(
    private readonly openDays: OpenDaysService,
    private readonly defaultHours: DefaultHoursService,
    private readonly customDayHours: CustomDayHoursService,
    private readonly blockedTimes: BlockedTimesService,
    private readonly slots: SlotsService,
    private readonly calendar: CalendarService,
  ) {}

  // ─── Calendar ────────────────────────────────────────────

  @Get('calendar')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({
    summary: 'יומן לטווח תאריכים — אדמין בלבד',
    description:
      'לכל יום בטווח (כולל ימים סגורים): פתוח/סגור, שעות העבודה ומקורן, ' +
      `שעות ברירת המחדל, חסימות ומספר התורים. עד ${MAX_DATE_RANGE_DAYS} ימים.`,
  })
  @ApiQuery({ name: 'from', required: true, example: '2026-05-01' })
  @ApiQuery({ name: 'to', required: true, example: '2026-05-31' })
  @ApiOkResponse({ type: [CalendarDayDto] })
  @ApiBadRequestResponse({ description: 'תאריך לא תקין או טווח ארוך מדי' })
  getCalendar(
    @Query('from', ParseDateOnlyPipe) from: Date,
    @Query('to', ParseDateOnlyPipe) to: Date,
  ) {
    return this.calendar.getRange(toDateRange(from, to)!);
  }

  // ─── Open days ───────────────────────────────────────────

  @Get('open-days')
  @ApiOperation({ summary: 'כל הימים הפתוחים' })
  findAllOpenDays() {
    return this.openDays.findUpcoming();
  }

  @Post('open-days')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({
    summary: 'פתיחת יום — אדמין בלבד',
    description:
      'בלי hours — היום נפתח עם שעות ברירת המחדל. עם hours — נפתח ישר עם השעות המיוחדות, בפעולה אחת.',
  })
  @ApiCreatedResponse({ description: 'היום שנפתח, כולל custom_day_hours' })
  @ApiConflictResponse({ description: 'היום כבר פתוח' })
  createOpenDay(@Body() dto: CreateOpenDayDto) {
    return this.openDays.create(dto);
  }

  @Put('open-days/:id/hours')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({
    summary: 'החלפת כל שעות העבודה של יום פתוח — אדמין בלבד',
    description:
      'מחליף את כל השעות בפעולה אחת. רשימה ריקה — חזרה לשעות ברירת המחדל. ' +
      'אם תורים יישארו מחוץ לשעות: 409 עם message.conflictingBookings ושום דבר לא משתנה; ' +
      'שליחה חוזרת עם confirmConflicts: true מבצעת את השינוי (התורים לא מבוטלים).',
  })
  @ApiOkResponse({ type: CalendarDayWithConflictsDto })
  @ApiNotFoundResponse({ description: 'יום לא נמצא' })
  @ApiConflictResponse({
    description:
      'יש תורים מחוץ לשעות החדשות — message.conflictingBookings, נדרש confirmConflicts: true',
  })
  @ApiBadRequestResponse({
    description: 'שעות לא תקינות, חופפות, או יום שכבר עבר',
  })
  replaceDayHours(
    @Param('id', ParseUuidPipe) id: string,
    @Body() dto: ReplaceDayHoursDto,
  ) {
    return this.openDays.replaceHours(id, dto);
  }

  @Delete('open-days/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'סגירת יום — אדמין בלבד' })
  removeOpenDay(@Param('id', ParseUuidPipe) id: string) {
    return this.openDays.remove(id);
  }

  // ─── Default hours ───────────────────────────────────────

  @Get('default-hours')
  @ApiOperation({ summary: 'שעות ברירת מחדל' })
  findAllDefaultHours() {
    return this.defaultHours.findAll();
  }

  @Post('default-hours')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'הוספת שעות ברירת מחדל — אדמין בלבד' })
  createDefaultHours(@Body() dto: CreateDefaultHoursDto) {
    return this.defaultHours.create(dto);
  }

  @Delete('default-hours/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'מחיקת שעות ברירת מחדל — אדמין בלבד' })
  removeDefaultHours(@Param('id', ParseUuidPipe) id: string) {
    return this.defaultHours.remove(id);
  }

  // ─── Custom day hours ────────────────────────────────────

  @Post('custom-day-hours')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'שעות מותאמות ליום ספציפי — אדמין בלבד' })
  createCustomDayHours(@Body() dto: CreateCustomDayHoursDto) {
    return this.customDayHours.create(dto);
  }

  @Delete('custom-day-hours/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'מחיקת שעות מותאמות — אדמין בלבד' })
  removeCustomDayHours(@Param('id', ParseUuidPipe) id: string) {
    return this.customDayHours.remove(id);
  }

  // ─── Blocked times ───────────────────────────────────────

  @Post('blocked-times')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'חסימת שעה — אדמין בלבד' })
  createBlockedTime(@Body() dto: CreateBlockedTimeDto) {
    return this.blockedTimes.create(dto);
  }

  @Delete('blocked-times/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'ביטול חסימה — אדמין בלבד' })
  removeBlockedTime(@Param('id', ParseUuidPipe) id: string) {
    return this.blockedTimes.remove(id);
  }

  // ─── Slots ───────────────────────────────────────────────

  @Get('slots')
  @ApiOperation({
    summary: 'slots פנויים לתאריך ושירות',
    description:
      'כשקביעת התורים באפליקציה כבויה (isBookingEnabled=false), לקוח מקבל רשימה ריקה; המנהל רואה את ה-slots כרגיל.',
  })
  @ApiQuery({ name: 'date', required: true, example: '2026-05-01' })
  @ApiQuery({ name: 'serviceDuration', required: true, example: 30 })
  getAvailableSlots(
    @CurrentUser() user: users,
    @Query('date', ParseDateOnlyPipe) date: Date,
    @Query('serviceDuration', new ParsePositiveIntPipe(MINUTES_PER_DAY))
    serviceDuration: number,
  ) {
    return this.slots.getSlotsFor(user, date, serviceDuration);
  }
}
