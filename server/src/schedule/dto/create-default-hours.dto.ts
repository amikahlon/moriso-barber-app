import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { IsTimeOfDay } from '../../common';

export class CreateDefaultHoursDto {
  @ApiPropertyOptional({
    example: 6,
    description: '1=ראשון, 7=שבת, null=כל יום',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek?: number;

  @ApiProperty({ example: '08:00' })
  @IsTimeOfDay()
  startTime!: string;

  @ApiProperty({ example: '18:00' })
  @IsTimeOfDay()
  endTime!: string;
}
