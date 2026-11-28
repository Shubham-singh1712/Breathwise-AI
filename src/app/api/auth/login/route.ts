import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import database from '@/lib/server/database';
import { createSession, setSessionCookie, verifyPassword } from '@/lib/server/auth';
import { applySecurityHeaders, parseLimitedJson, checkRateLimit } from '@/lib/server/security';

const Schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const throttled = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!throttled.allowed) {
    const response = NextResponse.json({ error: 'Too many login attempts' }, { status: 429 });
    response.headers.set('Retry-After', String(throttled.retryAfterSeconds));
    return applySecurityHeaders(response);
  }

  const parsed = await parseLimitedJson(request, Schema);
  if (!parsed.ok) {
    return applySecurityHeaders(parsed.response);
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = database.prepare(`
    SELECT id, email, display_name, password_salt, password_hash
    FROM users WHERE email = ?
  `).get(email) as
    | { id: number; email: string; display_name: string; password_salt: string; password_hash: string }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_salt, user.password_hash)) {
    return applySecurityHeaders(
      NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    );
  }

  const sessionId = createSession(user.id);
  const response = NextResponse.json({
    user: { id: user.id, email: user.email, displayName: user.display_name },
  });
  return applySecurityHeaders(setSessionCookie(response, sessionId));
}
