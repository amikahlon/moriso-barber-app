import { ConsoleLogger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common';
import type { EnvironmentVariables } from './config/env.validation';
import { setupSwagger } from './config/swagger';

async function bootstrap(): Promise<void> {
  const isProduction = process.env.NODE_ENV === 'production';

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // JSON logs in production (easy to search in the hosting dashboard).
    logger: new ConsoleLogger({ json: isProduction, colors: !isProduction }),
  });
  const config = app.get(ConfigService<EnvironmentVariables, true>);

  // Behind the hosting proxy: use the real client IP (needed for rate limiting).
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }));

  // Security headers. CSP is off: this is a JSON API (plus the Swagger page).
  app.use(helmet({ contentSecurityPolicy: false }));
  app.enableCors({ origin: parseCorsOrigins(config.get('CORS_ORIGINS')) });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  // Finish in-flight requests and close DB connections on deploy/restart.
  app.enableShutdownHooks();

  setupSwagger(app);

  await app.listen(config.get('PORT', { infer: true }));
}

/** Empty -> allow every origin (the mobile app does not send one anyway). */
function parseCorsOrigins(value: string | undefined): string[] | true {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length > 0 ? origins : true;
}

void bootstrap();
