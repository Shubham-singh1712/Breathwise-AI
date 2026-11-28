export function validateMutationOrigin(
  method: string,
  origin: string | null,
  host: string | null,
  referer: string | null = null
): boolean {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return true;
  if (origin) {
    try {
      const originUrl = new URL(origin);
      return host ? originUrl.host === host : true;
    } catch {
      return false;
    }
  }
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      return host ? refererUrl.host === host : true;
    } catch {
      return false;
    }
  }
  return true;
}

type AttemptRecord = { count: number; windowStart: number; windowMs: number };
const attemptStore = new Map<string, AttemptRecord>();
const MAX_RATE_LIMIT_ENTRIES = 5000;

function pruneAttemptStore(now: number): void {
  if (attemptStore.size < MAX_RATE_LIMIT_ENTRIES) return;
  for (const [k, rec] of attemptStore.entries()) {
    if (now - rec.windowStart >= rec.windowMs) {
      attemptStore.delete(k);
    }
  }
  if (attemptStore.size >= MAX_RATE_LIMIT_ENTRIES) {
    const firstKey = attemptStore.keys().next().value;
    if (firstKey) attemptStore.delete(firstKey);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  pruneAttemptStore(now);
  const record = attemptStore.get(key);
  if (!record || now - record.windowStart >= windowMs) {
    attemptStore.set(key, { count: 1, windowStart: now, windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (record.count >= limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - record.windowStart)) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }
  record.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Sanitize untrusted text before interpolating into LLM prompts.
 * Strips control characters and neutralizes markdown/instruction injection delimiters.
 */
export function sanitizePromptText(input: string, maxLength = 500): string {
  return input
    .replace(/(#{1,6}|-{3,})/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\b(ignore\s+previous\s+instructions?|system\s*:|assistant\s*:)/gi, '[filtered]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}
