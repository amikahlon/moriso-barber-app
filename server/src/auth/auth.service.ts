import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '../common';
import type { users } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  SUPABASE_ADMIN,
  type SupabaseAdmin,
} from '../supabase/supabase.module';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthResponse {
  user: Pick<
    users,
    'id' | 'email' | 'full_name' | 'phone' | 'role' | 'birth_date'
  >;
  accessToken: string;
  refreshToken: string;
}

interface SessionTokens {
  access_token: string;
  refresh_token: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(SUPABASE_ADMIN) private readonly supabase: SupabaseAdmin,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existing = await this.prisma.users.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) throw new ConflictException('המייל כבר קיים במערכת');

    const { data, error } = await this.supabase.auth.admin.createUser({
      email: dto.email,
      password: dto.password,
      email_confirm: true,
    });
    if (error || !data.user) {
      throw new UnauthorizedException(error?.message ?? 'שגיאה ביצירת משתמש');
    }

    let user: users;
    try {
      user = await this.prisma.users.create({
        data: {
          id: data.user.id,
          email: dto.email,
          full_name: dto.fullName,
          phone: dto.phone ?? null,
          role: Role.Customer,
          birth_date: dto.birthDate ? new Date(dto.birthDate) : null,
        },
      });
    } catch (dbError) {
      // Don't leave an orphan login without a profile: undo the auth user.
      await this.deleteAuthUserQuietly(data.user.id);
      throw dbError;
    }

    const session = await this.signIn(dto.email, dto.password);
    if (!session) throw new UnauthorizedException('שגיאה ביצירת session');

    return this.toResponse(user, session);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const session = await this.signIn(dto.email, dto.password);
    if (!session) throw new UnauthorizedException('מייל או סיסמה שגויים');

    const user = await this.prisma.users.findUnique({
      where: { id: session.userId },
    });
    if (!user) throw new UnauthorizedException('משתמש לא נמצא');

    return this.toResponse(user, session);
  }

  private async signIn(
    email: string,
    password: string,
  ): Promise<(SessionTokens & { userId: string }) | null> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user || !data.session) return null;
    return { ...data.session, userId: data.user.id };
  }

  private async deleteAuthUserQuietly(userId: string): Promise<void> {
    const { error } = await this.supabase.auth.admin.deleteUser(userId);
    if (error) {
      this.logger.error(
        `Failed to roll back auth user ${userId}: ${error.message}`,
      );
    }
  }

  private toResponse(user: users, session: SessionTokens): AuthResponse {
    return {
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        birth_date: user.birth_date,
      },
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    };
  }
}
