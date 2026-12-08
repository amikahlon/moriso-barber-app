import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const SILENT_PATHS = new Set(['/health']);

/**
 * One log line per request: method, path, status and duration.
 * Never logs bodies or headers (passwords, tokens, personal data).
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
      const path = req.originalUrl.split('?')[0];
      if (SILENT_PATHS.has(path)) return;

      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      const line = `${req.method} ${path} ${res.statusCode} ${durationMs.toFixed(0)}ms`;

      if (res.statusCode >= 500) this.logger.error(line);
      else if (res.statusCode >= 400) this.logger.warn(line);
      else this.logger.log(line);
    });

    next();
  }
}
