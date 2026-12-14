import {
  Controller,
  Post,
  Headers,
  UnauthorizedException,
  ServiceUnavailableException,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { IngestionResult, IngestionService } from './ingestion.service';

/** Constant-time comparison; hashing first gives both sides the same length. */
export function isValidAdminKey(
  provided: string | undefined,
  expected: string,
): boolean {
  if (!provided) return false;
  const a = createHash('sha256').update(provided).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

@Controller('ingestion')
export class IngestionController {
  private readonly logger = new Logger(IngestionController.name);

  constructor(private readonly ingestionService: IngestionService) {}

  @Post('run')
  @HttpCode(HttpStatus.OK)
  async run(
    @Headers('x-admin-key') adminKey?: string,
  ): Promise<IngestionResult> {
    const requiredSecret = process.env.INGESTION_ADMIN_SECRET;

    // Fail closed: without a configured secret nobody may trigger a manual run
    // (the daily cron and the startup run do not use this endpoint).
    if (!requiredSecret) {
      this.logger.warn(
        'Rejected manual ingestion run: INGESTION_ADMIN_SECRET is not set.',
      );
      throw new ServiceUnavailableException('Manual ingestion is disabled');
    }

    if (!isValidAdminKey(adminKey, requiredSecret)) {
      throw new UnauthorizedException('Invalid or missing x-admin-key header');
    }

    return this.ingestionService.run();
  }
}
