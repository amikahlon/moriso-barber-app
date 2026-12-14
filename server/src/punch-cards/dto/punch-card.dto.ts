import { ApiProperty } from '@nestjs/swagger';
import { PUNCH_CARD_SIZE, PunchCardEventType } from '../../common';

/** Response shapes of the punch card endpoints (documentation + typing). */

export class PunchCardDto {
  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty({ example: 7, description: 'כמה ניקובים יש עכשיו' })
  punches!: number;

  @ApiProperty({
    example: PUNCH_CARD_SIZE,
    description: 'כמה ניקובים ממלאים כרטיסייה',
  })
  size!: number;

  @ApiProperty({ example: 3, description: 'כמה ניקובים חסרים לתספורת חינם' })
  remaining!: number;

  @ApiProperty({
    description: 'הכרטיסייה מלאה: התספורת הבאה חינם, עד שהמנהל מממש אותה',
  })
  isRewardReady!: boolean;
}

export class PunchCardEventDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({
    enum: Object.values(PunchCardEventType),
    description: 'punch = ניקוב, redeem = מימוש תספורת חינם',
  })
  type!: PunchCardEventType;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  bookingId!: string | null;

  @ApiProperty({ type: Date })
  createdAt!: Date;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'מתי המנהל ביטל את הפעולה. null = בתוקף',
  })
  undoneAt!: Date | null;
}

export class PunchCardWithHistoryDto extends PunchCardDto {
  @ApiProperty({
    type: [PunchCardEventDto],
    description: 'הפעולות האחרונות, מהחדשה לישנה',
  })
  history!: PunchCardEventDto[];
}
