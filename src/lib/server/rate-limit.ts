import database from './database.ts';
import { checkRateLimit as checkRateLimitCore } from './security-core.ts';

const checkPersistentRateLimitTx = database.transaction(
  (key: string, limit: number, windowMs: number, now: number) => {
    const existing = database
      .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
      .get(key) as { count: number; reset_at: number } | undefined;

    if (!existing || now >= existing.reset_at) {
      database
        .prepare(
          'INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at'
        )
        .run(key, now + windowMs);
      return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000) };
    }

    if (existing.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.reset_at - now) / 1000)),
      };
    }

    database.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').run(key);
    return {
      allowed: true,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.reset_at - now) / 1000)),
    };
  }
);

export function checkPersistentRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  try {
    return checkPersistentRateLimitTx(key, limit, windowMs, now);
  } catch {
    return checkRateLimitCore(key, limit, windowMs, now);
  }
}
