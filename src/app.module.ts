import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { IngestionModule } from './ingestion/ingestion.module';
import { PrismaService } from './prisma/prisma.service';
import { ClientIpThrottlerGuard } from './common/guards/client-ip-throttler.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    // Generous per-IP limit: a normal visit makes 1–2 API calls, the website's
    // server fetches are cached. Stops scripted hammering of the database.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    IngestionModule,
  ],
  controllers: [AppController, EventsController],
  providers: [
    PrismaService,
    EventsService,
    { provide: APP_GUARD, useClass: ClientIpThrottlerGuard },
  ],
})
export class AppModule {}
