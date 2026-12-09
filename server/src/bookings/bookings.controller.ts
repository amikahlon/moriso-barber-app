import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
  CurrentUser,
  JwtAuthGuard,
  ParseDateOnlyPipe,
  ParseUuidPipe,
  Role,
  MAX_DATE_RANGE_DAYS,
  Roles,
  RolesGuard,
  toDateRange,
} from '../common';
import type { users } from '../generated/prisma/client';
import { BookingsService } from './bookings.service';
import { AdminCreateBookingDto } from './dto/admin-create-booking.dto';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({
    summary: 'כל התורים — אדמין בלבד',
    description: `בלי from/to — כל התורים. עם from ו-to — רק התורים בטווח (כל הסטטוסים, עד ${MAX_DATE_RANGE_DAYS} ימים).`,
  })
  @ApiQuery({ name: 'from', required: false, example: '2026-05-01' })
  @ApiQuery({ name: 'to', required: false, example: '2026-05-07' })
  findAll(
    @Query('from', new ParseDateOnlyPipe({ optional: true })) from?: Date,
    @Query('to', new ParseDateOnlyPipe({ optional: true })) to?: Date,
  ) {
    return this.bookingsService.findAll(toDateRange(from, to));
  }

  @Get('by-date')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'תורים לפי תאריך — אדמין בלבד' })
  @ApiQuery({ name: 'date', required: true, example: '2026-05-01' })
  findByDate(@Query('date', ParseDateOnlyPipe) date: Date) {
    return this.bookingsService.findByDate(date);
  }

  @Get('my')
  @ApiOperation({ summary: 'כל התורים הפעילים שלי' })
  findMine(@CurrentUser() user: users) {
    return this.bookingsService.findActiveByCustomer(user.id);
  }

  @Post()
  @ApiOperation({
    summary: 'קביעת תור',
    description:
      '403 כשקביעת התורים באפליקציה כבויה בהגדרות העסק (isBookingEnabled=false).',
  })
  create(@CurrentUser() user: users, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(user.id, dto);
  }

  /** Book for a registered customer (customerId) or a walk-in guest (guestName). */
  @Post('admin')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({
    summary: 'קביעת תור על ידי אדמין — ללקוח רשום או ללקוח מזדמן',
    description:
      'המנהל יכול להתחיל בכל שעה בקפיצות של 5 דקות (לא רק שעות הרשת), ולקבוע משך מותאם לתור (durationMinutes). ' +
      'התור חייב להיות בתוך שעות העבודה, לא על חסימה ולא חופף לתור אחר (אחרת 409). המחיר נשאר מחיר השירות.',
  })
  createByAdmin(@Body() dto: AdminCreateBookingDto) {
    return this.bookingsService.createByAdmin(dto);
  }

  /** A customer may cancel only their own booking (admins may cancel any). */
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'ביטול תור על ידי לקוח' })
  cancelByCustomer(
    @CurrentUser() user: users,
    @Param('id', ParseUuidPipe) id: string,
  ) {
    return this.bookingsService.cancelByCustomer(id, user);
  }

  @Patch(':id/cancel-by-admin')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'ביטול תור על ידי אדמין' })
  cancelByAdmin(@Param('id', ParseUuidPipe) id: string) {
    return this.bookingsService.cancelByAdmin(id);
  }
}
