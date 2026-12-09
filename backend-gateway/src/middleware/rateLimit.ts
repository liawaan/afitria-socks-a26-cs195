import type { NextFunction, Request, Response } from 'express';

type Bucket = {
  count: number;
  resetAt: number;
};

export type RateLimitOptions = {
  windowMs: number;
  max: number;
  now?: () => Date;
};

/**
 * In-memory per-IP fixed-window rate limiter for public assistant endpoints.
 * Scoped per middleware instance so each createApp() in tests starts clean.
 */
export function createRateLimiter({ windowMs, max, now = () => new Date() }: RateLimitOptions) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const currentMs = now().getTime();
    const key = req.ip || req.socket.remoteAddress || 'unknown';

    // Opportunistic cleanup to keep memory bounded under high unique-IP traffic.
    if (buckets.size > 1_000) {
      for (const [ip, entry] of buckets) {
        if (entry.resetAt <= currentMs) buckets.delete(ip);
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= currentMs) {
      buckets.set(key, { count: 1, resetAt: currentMs + windowMs });
      return next();
    }

    if (existing.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - currentMs) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak permintaan dalam waktu singkat. Coba lagi sebentar.',
        },
      });
    }

    existing.count += 1;
    return next();
  };
}
