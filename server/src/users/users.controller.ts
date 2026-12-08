import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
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
import { NotificationsService } from '../notifications/notifications.service';
import { RegisterPushTokenDto } from './dto/register-push-token.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // ─── Current user ────────────────────────────────────────

  @Get('me')
  @ApiOperation({ summary: 'פרופיל המשתמש המחובר' })
  getMe(@CurrentUser() user: users): users {
    return user;
  }

  @Patch('me')
  @ApiOperation({ summary: 'עדכון פרופיל' })
  updateMe(
    @CurrentUser() user: users,
    @Body() dto: UpdateUserDto,
  ): Promise<users> {
    return this.usersService.update(user.id, dto);
  }

  /** Same as POST /notifications/push-token, kept for older app versions. */
  @Post('push-token')
  @ApiOperation({ summary: 'רישום push token למכשיר' })
  registerPushToken(
    @CurrentUser() user: users,
    @Body() dto: RegisterPushTokenDto,
  ): Promise<void> {
    return this.notificationsService.registerToken(
      user.id,
      dto.deviceToken,
      dto.platform,
    );
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'מחיקת החשבון של המשתמש המחובר' })
  removeMe(@CurrentUser() user: users): Promise<void> {
    return this.usersService.remove(user.id);
  }

  // ─── Admin only ──────────────────────────────────────────

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'כל המשתמשים — אדמין בלבד' })
  findAll(): Promise<users[]> {
    return this.usersService.findAll();
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'משתמש לפי ID — אדמין בלבד' })
  findOne(@Param('id', ParseUuidPipe) id: string): Promise<users> {
    return this.usersService.findOne(id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'מחיקת משתמש — אדמין בלבד' })
  remove(@Param('id', ParseUuidPipe) id: string): Promise<void> {
    return this.usersService.remove(id);
  }
}
