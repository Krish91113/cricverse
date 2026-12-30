import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { APP_ENV, loadLocalEnv } from './common/env';
import { SafeHttpExceptionFilter } from './common/http-exception.filter';

async function bootstrap() {
  loadLocalEnv();

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  app.enableCors({
    origin: APP_ENV.frontendOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalFilters(new SafeHttpExceptionFilter());

  const port = APP_ENV.port;
  await app.listen(port);
  console.log(`CricVerse API & Socket.IO Gateway listening on http://localhost:${port}`);
}

bootstrap().catch((err) => {
  console.error('Failed to start CricVerse API:', err);
  process.exit(1);
});
