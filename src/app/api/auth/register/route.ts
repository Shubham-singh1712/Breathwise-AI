import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import database from '@/lib/server/database';
import { createSession, hashPassword, setSessionCookie } from '@/lib/server/auth';
import { applySecurityHeaders, parseLimitedJson, checkRateLimit } from '@/lib/server/security';

const Schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(2).max(80),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const throttled = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!throttled.allowed) {
    const response = NextResponse.json({ error: 'Too many registration attempts' }, { status: 429 });
    response.headers.set('Retry-After', String(throttled.retryAfterSeconds));
    return applySecurityHeaders(response);
  }

  const parsed = await parseLimitedJson(request, Schema);
  if (!parsed.ok) {
    return applySecurityHeaders(parsed.response);
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = database.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return applySecurityHeaders(
      NextResponse.json({ error: 'Registration could not be completed' }, { status: 409 })
    );
  }

  const password = hashPassword(parsed.data.password);
  const now = new Date().toISOString();
  const result = database.prepare(`
    INSERT INTO users (email, password_salt, password_hash, display_name, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(email, password.salt, password.hash, parsed.data.displayName, now, now);

  const sessionId = createSession(Number(result.lastInsertRowid));
  const response = NextResponse.json({
    user: { id: Number(result.lastInsertRowid), email, displayName: parsed.data.displayName },
  });
  return applySecurityHeaders(setSessionCookie(response, sessionId));
}
