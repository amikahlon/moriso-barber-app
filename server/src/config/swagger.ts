import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const TITLE = 'Moriso Barber API';

/** API docs at /api. */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle(TITLE)
    .setDescription('מערכת תורים לספר')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config), {
    customSiteTitle: TITLE,
    customCss: `
      .swagger-ui .topbar { background-color: #111111; }
      .swagger-ui .topbar-wrapper img { display: none; }
      .swagger-ui .topbar-wrapper::after {
        content: '${TITLE}';
        color: white;
        font-size: 20px;
        font-weight: bold;
      }
      .swagger-ui .info .title { color: #111111; }
      .swagger-ui .btn.execute { background-color: #111111; border-color: #111111; }
    `,
  });
}
