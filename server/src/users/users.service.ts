import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { users } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  SUPABASE_ADMIN,
  type SupabaseAdmin,
} from '../supabase/supabase.module';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(SUPABASE_ADMIN) private readonly supabase: SupabaseAdmin,
  ) {}

  findAll(): Promise<users[]> {
    return this.prisma.users.findMany({ orderBy: { created_at: 'desc' } });
  }

  async findOne(id: string): Promise<users> {
    const user = await this.prisma.users.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('משתמש לא נמצא');
    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<users> {
    await this.findOne(id);
    return this.prisma.users.update({
      where: { id },
      data: {
        full_name: dto.fullName,
        phone: dto.phone,
        notes: dto.notes,
        birth_date: dto.birthDate ? new Date(dto.birthDate) : undefined,
        updated_at: new Date(),
      },
    });
  }

  /**
   * Deletes the user with everything linked to them, then their login.
   * The database part is one transaction: all or nothing.
   */
  async remove(id: string): Promise<void> {
    await this.findOne(id);

    await this.prisma.$transaction([
      this.prisma.push_tokens.deleteMany({ where: { user_id: id } }),
      this.prisma.punch_card_events.deleteMany({ where: { user_id: id } }),
      this.prisma.bookings.deleteMany({ where: { customer_id: id } }),
      this.prisma.users.delete({ where: { id } }),
    ]);

    const { error } = await this.supabase.auth.admin.deleteUser(id);
    if (error) {
      throw new Error(`שגיאה במחיקת משתמש מ-Supabase Auth: ${error.message}`);
    }
  }
}
