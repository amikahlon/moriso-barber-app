import { Injectable, NotFoundException } from '@nestjs/common';
import type { alerts } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

/** Announcements shown in the app (e.g. "closed tomorrow"). */
@Injectable()
export class AlertsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Active and not expired. Public. */
  findActive(): Promise<alerts[]> {
    return this.prisma.alerts.findMany({
      where: {
        is_active: true,
        OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }],
      },
      orderBy: { created_at: 'desc' },
    });
  }

  findAll(): Promise<alerts[]> {
    return this.prisma.alerts.findMany({ orderBy: { created_at: 'desc' } });
  }

  create(dto: CreateAlertDto): Promise<alerts> {
    return this.prisma.alerts.create({
      data: {
        title: dto.title,
        body: dto.body,
        is_active: dto.isActive ?? true,
        expires_at: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async update(id: string, dto: UpdateAlertDto): Promise<alerts> {
    await this.findOneOrThrow(id);
    return this.prisma.alerts.update({
      where: { id },
      data: {
        title: dto.title,
        body: dto.body,
        is_active: dto.isActive,
        expires_at: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
    });
  }

  async remove(id: string): Promise<void> {
    await this.findOneOrThrow(id);
    await this.prisma.alerts.delete({ where: { id } });
  }

  private async findOneOrThrow(id: string): Promise<void> {
    const existing = await this.prisma.alerts.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('התראה לא נמצאה');
  }
}
