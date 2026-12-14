import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { PunchCardsController } from './punch-cards.controller';
import { PunchCardsService } from './punch-cards.service';

@Module({
  imports: [NotificationsModule],
  controllers: [PunchCardsController],
  providers: [PunchCardsService],
})
export class PunchCardsModule {}
