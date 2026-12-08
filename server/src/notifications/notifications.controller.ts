import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  ParseUuidPipe,
  Role,
  Roles,
  RolesGuard,
} from '../common';
import type { users } from '../generated/prisma/client';
import { PushTokenDto } from './dto/push-token.dto';
import { SendBroadcastDto } from './dto/send-broadcast.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // ─── Device token (current user) ─────────────────────────

  @Post('push-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'שמור push token למשתמש המחובר' })
  registerToken(
    @CurrentUser() user: users,
    @Body() dto: PushTokenDto,
  ): Promise<void> {
    return this.notificationsService.registerToken(
      user.id,
      dto.token,
      dto.platform,
    );
  }

  @Delete('push-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'מחק push token בהתנתקות' })
  removeToken(
    @CurrentUser() user: users,
    @Body() dto: PushTokenDto,
  ): Promise<void> {
    return this.notificationsService.removeToken(user.id, dto.token);
  }

  // ─── Admin only ──────────────────────────────────────────

  @Get('tokens')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'כל המשתמשים עם הטוקנים — אדמין בלבד' })
  getUsersWithTokens() {
    return this.notificationsService.getUsersWithTokens();
  }

  @Post('broadcast')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'שלח הודעה לכל הלקוחות — אדמין בלבד' })
  sendBroadcast(@Body() dto: SendBroadcastDto): Promise<void> {
    return this.notificationsService.sendBroadcast(dto.title, dto.body);
  }

  @Post('send-to-admins')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'שלח הודעה לכל האדמינים — אדמין בלבד' })
  sendToAdmins(@Body() dto: SendBroadcastDto): Promise<void> {
    return this.notificationsService.sendToAdmins(dto.title, dto.body);
  }

  @Post('send/:userId')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'שלח הודעה ללקוח ספציפי — אדמין בלבד' })
  sendToUser(
    @Param('userId', ParseUuidPipe) userId: string,
    @Body() dto: SendBroadcastDto,
  ): Promise<void> {
    return this.notificationsService.sendToUser(userId, dto.title, dto.body);
  }
}
