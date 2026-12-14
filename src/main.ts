import * as dns from 'dns';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { VERCEL_PREVIEW_ORIGIN } from './common/cors';

// Force IPv4 first to eliminate IPv6 ENETUNREACH timeouts on Render Linux containers
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Don't advertise the framework
  app.disable('x-powered-by');

  const defaultOrigins = [
    'https://wienwasgeht.at',
    'https://www.wienwasgeht.at',
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
  ];

  const envOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : [];

  const allowedOrigins = [...defaultOrigins, ...envOrigins];

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin) return callback(null, true);

      // Exact match, or a preview deployment of this project only. The old
      // /\.vercel\.app$/ check accepted every Vercel-hosted site.
      if (
        allowedOrigins.includes(origin) ||
        VERCEL_PREVIEW_ORIGIN.test(origin)
      ) {
        return callback(null, true);
      }

      // Answer without CORS headers (the browser blocks it) instead of an HTTP 500
      return callback(null, false);
    },
    credentials: false,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key'],
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on port ${port}`);
}

void bootstrap();
