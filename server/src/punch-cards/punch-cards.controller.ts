import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  ParseUuidPipe,
  Role,
  Roles,
  RolesGuard,
} from '../common';
import type { users } from '../generated/prisma/client';
import { PunchCardDto, PunchCardWithHistoryDto } from './dto/punch-card.dto';
import { PunchDto } from './dto/punch.dto';
import { PunchCardsService } from './punch-cards.service';

@ApiTags('punch-cards')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('punch-cards')
export class PunchCardsController {
  constructor(private readonly punchCards: PunchCardsService) {}

  // ─── Current user ────────────────────────────────────────

  @Get('me')
  @ApiOperation({ summary: 'כרטיסיית הניקובים שלי' })
  @ApiOkResponse({ type: PunchCardDto })
  getMine(@CurrentUser() user: users): PunchCardDto {
    return this.punchCards.toCard(user);
  }

  // ─── Admin only ──────────────────────────────────────────

  @Get(':userId')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @ApiOperation({ summary: 'כרטיסיית ניקובים של לקוח + היסטוריה — אדמין בלבד' })
  @ApiOkResponse({ type: PunchCardWithHistoryDto })
  findOne(
    @Param('userId', ParseUuidPipe) userId: string,
  ): Promise<PunchCardWithHistoryDto> {
    return this.punchCards.findWithHistory(userId);
  }

  @Post(':userId/punch')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'ניקוב — אדמין בלבד',
    description:
      'מוסיף ניקוב אחד. הניקוב שממלא את הכרטיסייה שולח ללקוח התראה. ' +
      'כרטיסייה מלאה לא מקבלת ניקוב נוסף (409) עד שהמנהל מממש אותה.',
  })
  @ApiOkResponse({ type: PunchCardDto })
  punch(
    @Param('userId', ParseUuidPipe) userId: string,
    @CurrentUser() admin: users,
    @Body() dto: PunchDto,
  ): Promise<PunchCardDto> {
    return this.punchCards.punch(userId, admin.id, dto);
  }

  @Post(':userId/redeem')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'מימוש תספורת חינם — אדמין בלבד',
    description: 'רק כרטיסייה מלאה. הכרטיסייה מתאפסת ל-0.',
  })
  @ApiOkResponse({ type: PunchCardDto })
  redeem(
    @Param('userId', ParseUuidPipe) userId: string,
    @CurrentUser() admin: users,
  ): Promise<PunchCardDto> {
    return this.punchCards.redeem(userId, admin.id);
  }

  @Post(':userId/undo')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'ביטול הפעולה האחרונה — אדמין בלבד',
    description:
      'מבטל את הניקוב או המימוש האחרון שעדיין בתוקף. הפעולה נשארת בהיסטוריה כמבוטלת.',
  })
  @ApiOkResponse({ type: PunchCardDto })
  undo(@Param('userId', ParseUuidPipe) userId: string): Promise<PunchCardDto> {
    return this.punchCards.undoLast(userId);
  }
}
