import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Picks the real visitor IP for rate limiting.
 *
 * The API sits behind Cloudflare and Render's proxy, so the socket address is a
 * proxy and would put every visitor into one shared bucket. Cloudflare sets
 * CF-Connecting-IP (overwriting any value the client sends); X-Forwarded-For's
 * first entry is the fallback, the socket address the last resort.
 */
export function resolveClientIp(req: {
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
}): string {
  const header = (name: string) => {
    const value = req.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  };
  const cf = header('cf-connecting-ip')?.trim();
  if (cf) return cf;
  const forwarded = header('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return req.ip ?? 'unknown';
}

@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): Promise<string> {
    return Promise.resolve(resolveClientIp(req));
  }
}
