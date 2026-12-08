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
  Roles,
  RolesGuard,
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
  @ApiOperation({ summary: 'כל התורים — אדמין בלבד' })
  findAll() {
    return this.bookingsService.findAll();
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
  @ApiOperation({ summary: 'קביעת תור' })
  create(@CurrentUser() user: users, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(user.id, dto);
  }

  /** Book for a registered customer (customerId) or a walk-in guest (guestName). */
  @Post('admin')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({
    summary: 'קביעת תור על ידי אדמין — ללקוח רשום או ללקוח מזדמן',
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
