import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** For the hosting platform / uptime monitor. 200 = healthy, 503 = database down. */
  @Get()
  @ApiOperation({ summary: 'בדיקת תקינות השרת ומסד הנתונים' })
  async check(): Promise<{ status: 'ok'; database: 'up'; uptime: number }> {
    if (!(await this.prisma.isHealthy())) {
      throw new ServiceUnavailableException('database unavailable');
    }
    return {
      status: 'ok',
      database: 'up',
      uptime: Math.round(process.uptime()),
    };
  }
}
