import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class PunchDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'התור שעליו הניקוב (לא חובה). תור של הלקוח הזה, לא מבוטל, ומנוקב פעם אחת בלבד',
  })
  @IsOptional()
  @IsUUID('all', { message: 'מזהה התור אינו תקין' })
  bookingId?: string;
}
