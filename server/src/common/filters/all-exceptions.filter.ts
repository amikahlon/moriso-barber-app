import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

/** Prisma error codes that are the client's fault, not a server crash. */
const PRISMA_ERRORS: Record<string, { status: HttpStatus; message: string }> = {
  P2002: { status: HttpStatus.CONFLICT, message: 'הרשומה כבר קיימת' },
  P2003: {
    status: HttpStatus.CONFLICT,
    message: 'לא ניתן לבצע את הפעולה — הרשומה מקושרת לנתונים אחרים',
  },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'הרשומה לא נמצאה' },
};

/**
 * Catches every error and returns one consistent JSON shape:
 * `{ statusCode, timestamp, path, message }`.
 * Unexpected errors are logged with their stack and never leak details.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message } = this.toHttpError(exception);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} — ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
    });
  }

  private toHttpError(exception: unknown): {
    status: number;
    message: unknown;
  } {
    if (exception instanceof HttpException) {
      return {
        status: exception.getStatus(),
        message: exception.getResponse(),
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const known = PRISMA_ERRORS[exception.code];
      if (known) return known;
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'שגיאה פנימית בשרת',
    };
  }
}
