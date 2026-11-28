import { NextRequest, NextResponse } from 'next/server';
import { z, ZodSchema } from 'zod';
import { checkRateLimit as checkRateLimitCore, validateMutationOrigin as validateMutationOriginCore } from './security-core.ts';

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export function applySecurityHeaders(response: NextResponse, options?: { noStore?: boolean }): NextResponse {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }
  if (options?.noStore) {
    response.headers.set('Cache-Control', 'no-store, private');
  }
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  return response;
}

export function secureJson(
  body: unknown,
  init?: ResponseInit,
  options: { noStore?: boolean } = { noStore: true }
): NextResponse {
  return applySecurityHeaders(NextResponse.json(body, init), options);
}

export function getClientIp(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}

export function validateMutationOrigin(request: NextRequest): boolean {
  return validateMutationOriginCore(
    request.method,
    request.headers.get('origin'),
    request.headers.get('host'),
    request.headers.get('referer')
  );
}

export async function parseLimitedJson<T>(
  request: NextRequest,
  schema: ZodSchema<T>,
  maxBytes = 64 * 1024
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Request payload too large' },
        { status: 413 }
      ),
    };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 }),
    };
  }

  if (JSON.stringify(body).length > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Request payload too large' },
        { status: 413 }
      ),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Invalid request payload' },
        { status: 400 }
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  return checkRateLimitCore(key, limit, windowMs);
}
