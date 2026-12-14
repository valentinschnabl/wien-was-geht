import { VERCEL_PREVIEW_ORIGIN } from './cors';
import { resolveClientIp } from './guards/client-ip-throttler.guard';

describe('CORS preview origin rule', () => {
  it('accepts this project and its preview deployments', () => {
    expect(VERCEL_PREVIEW_ORIGIN.test('https://wasgehtwien.vercel.app')).toBe(
      true,
    );
    expect(
      VERCEL_PREVIEW_ORIGIN.test(
        'https://wasgehtwien-git-main-profjellybean.vercel.app',
      ),
    ).toBe(true);
    expect(
      VERCEL_PREVIEW_ORIGIN.test(
        'https://wienwasgeht-abc123-profjellybean.vercel.app',
      ),
    ).toBe(true);
  });

  it('rejects other Vercel sites and look-alikes', () => {
    expect(VERCEL_PREVIEW_ORIGIN.test('https://anything.vercel.app')).toBe(
      false,
    );
    expect(
      VERCEL_PREVIEW_ORIGIN.test('https://evil-wasgehtwien.vercel.app'),
    ).toBe(false);
    expect(
      VERCEL_PREVIEW_ORIGIN.test('https://wasgehtwien.vercel.app.evil.com'),
    ).toBe(false);
    expect(VERCEL_PREVIEW_ORIGIN.test('http://wasgehtwien.vercel.app')).toBe(
      false,
    );
  });
});

describe('resolveClientIp (rate limit key)', () => {
  it("prefers Cloudflare's CF-Connecting-IP", () => {
    expect(
      resolveClientIp({
        headers: {
          'cf-connecting-ip': '203.0.113.7',
          'x-forwarded-for': '198.51.100.1, 10.0.0.1',
        },
        ip: '10.0.0.1',
      }),
    ).toBe('203.0.113.7');
  });

  it('falls back to the first X-Forwarded-For entry, then the socket address', () => {
    expect(
      resolveClientIp({
        headers: { 'x-forwarded-for': '198.51.100.1, 10.0.0.1' },
        ip: '10.0.0.1',
      }),
    ).toBe('198.51.100.1');
    expect(resolveClientIp({ headers: {}, ip: '10.0.0.1' })).toBe('10.0.0.1');
  });
});
