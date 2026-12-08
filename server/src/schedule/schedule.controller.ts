import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  JwtAuthGuard,
  ParseDateOnlyPipe,
  ParsePositiveIntPipe,
  ParseUuidPipe,
  Role,
  Roles,
  RolesGuard,
} from '../common';
import { BlockedTimesService } from './blocked-times.service';
import { CustomDayHoursService } from './custom-day-hours.service';
import { DefaultHoursService } from './default-hours.service';
import { CreateBlockedTimeDto } from './dto/create-blocked-time.dto';
import { CreateCustomDayHoursDto } from './dto/create-custom-day-hours.dto';
import { CreateDefaultHoursDto } from './dto/create-default-hours.dto';
import { CreateOpenDayDto } from './dto/create-open-day.dto';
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
  ) {}

  // ─── Open days ───────────────────────────────────────────

  @Get('open-days')
  @ApiOperation({ summary: 'כל הימים הפתוחים' })
  findAllOpenDays() {
    return this.openDays.findUpcoming();
  }

  @Post('open-days')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'פתיחת יום — אדמין בלבד' })
  createOpenDay(@Body() dto: CreateOpenDayDto) {
    return this.openDays.create(dto.date);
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
  @ApiOperation({ summary: 'slots פנויים לתאריך ושירות' })
  @ApiQuery({ name: 'date', required: true, example: '2026-05-01' })
  @ApiQuery({ name: 'serviceDuration', required: true, example: 30 })
  getAvailableSlots(
    @Query('date', ParseDateOnlyPipe) date: Date,
    @Query('serviceDuration', new ParsePositiveIntPipe(MINUTES_PER_DAY))
    serviceDuration: number,
  ) {
    return this.slots.getSlots(date, serviceDuration);
  }
}
