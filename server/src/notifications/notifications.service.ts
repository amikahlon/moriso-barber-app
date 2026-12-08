import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '../common';
import type { EnvironmentVariables } from '../config/env.validation';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type PushPlatform = 'ios' | 'android';
export type PushData = Record<string, string>;

interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data?: PushData;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

/** Expo accepts at most 100 messages per request. */
const EXPO_BATCH_SIZE = 100;
const EXPO_TIMEOUT_MS = 10_000;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly expoUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.expoUrl = config.get('EXPO_PUSH_URL', { infer: true });
  }

  // ─── Device tokens ───────────────────────────────────────

  /**
   * Links a device token to the user. If the device was used by another
   * account before, it moves to this user (one token = one device).
   */
  async registerToken(
    userId: string,
    token: string,
    platform: PushPlatform,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.push_tokens.upsert({
      where: { device_token: token },
      update: { user_id: userId, platform, last_used_at: now, updated_at: now },
      create: { user_id: userId, device_token: token, platform },
    });
  }

  /** Removes the token on logout (only if it belongs to this user). */
  async removeToken(userId: string, token: string): Promise<void> {
    await this.prisma.push_tokens.deleteMany({
      where: { user_id: userId, device_token: token },
    });
  }

  async getUsersWithTokens() {
    const tokens = await this.prisma.push_tokens.findMany({
      include: {
        users: {
          select: { id: true, full_name: true, email: true, role: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return tokens.map((token) => ({
      tokenId: token.id,
      token: token.device_token,
      userId: token.user_id,
      fullName: token.users.full_name,
      email: token.users.email,
      role: token.users.role,
      createdAt: token.created_at,
    }));
  }

  // ─── Sending ─────────────────────────────────────────────
  // Sending never throws: a push failure must not fail the request that
  // triggered it (e.g. a booking). Failures are logged.

  sendToUser(
    userId: string,
    title: string,
    body: string,
    data?: PushData,
  ): Promise<void> {
    return this.send({ user_id: userId }, { title, body, data });
  }

  sendToAdmins(title: string, body: string, data?: PushData): Promise<void> {
    return this.send({ users: { role: Role.Admin } }, { title, body, data });
  }

  sendBroadcast(title: string, body: string): Promise<void> {
    return this.send({ users: { role: Role.Customer } }, { title, body });
  }

  private async send(
    recipients: Prisma.push_tokensWhereInput,
    message: Omit<ExpoMessage, 'to'>,
  ): Promise<void> {
    try {
      const tokens = await this.prisma.push_tokens.findMany({
        where: recipients,
        select: { device_token: true },
      });
      if (tokens.length === 0) return;

      const messages = tokens.map((token) => ({
        ...message,
        to: token.device_token,
      }));
      for (let i = 0; i < messages.length; i += EXPO_BATCH_SIZE) {
        await this.sendBatch(messages.slice(i, i + EXPO_BATCH_SIZE));
      }

      this.logger.log(
        `Push "${message.title}" sent to ${tokens.length} device(s)`,
      );
    } catch (error) {
      this.logger.error(
        'Failed to send push notifications',
        (error as Error).stack,
      );
    }
  }

  private async sendBatch(messages: ExpoMessage[]): Promise<void> {
    const response = await fetch(this.expoUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(EXPO_TIMEOUT_MS),
    });

    if (!response.ok) {
      this.logger.warn(`Expo push request failed: HTTP ${response.status}`);
      return;
    }

    const { data: tickets = [] } = (await response.json()) as {
      data?: ExpoTicket[];
    };

    const deadTokens: string[] = [];
    tickets.forEach((ticket, index) => {
      if (ticket.status !== 'error') return;
      if (ticket.details?.error === 'DeviceNotRegistered') {
        deadTokens.push(messages[index].to);
      } else {
        this.logger.warn(`Push failed: ${ticket.message ?? 'unknown error'}`);
      }
    });

    // The app was uninstalled or notifications were turned off: stop sending.
    if (deadTokens.length > 0) {
      await this.prisma.push_tokens.deleteMany({
        where: { device_token: { in: deadTokens } },
      });
      this.logger.log(
        `Removed ${deadTokens.length} unregistered device token(s)`,
      );
    }
  }
}
