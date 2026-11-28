import crypto from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import database from './database.ts';

const SESSION_COOKIE = 'breathewise_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const passwordSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, passwordSalt, 64).toString('hex');
  return { salt: passwordSalt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function createSession(userId: number): string {
  const id = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  database.prepare(
    'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(id, userId, expires.toISOString(), now.toISOString());
  return id;
}

export function getSessionUser(request: NextRequest): { id: number; email: string; displayName: string } | null {
  const sessionId = request.cookies.get(SESSION_COOKIE)?.value;
  if (!sessionId || !/^[a-f0-9]{64}$/i.test(sessionId)) return null;

  const row = database.prepare(`
    SELECT u.id, u.email, u.display_name, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ?
  `).get(sessionId) as { id: number; email: string; display_name: string; expires_at: string } | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    database.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }

  return { id: row.id, email: row.email, displayName: row.display_name };
}

export function setSessionCookie(response: NextResponse, sessionId: string): NextResponse {
  response.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export function destroySession(request: NextRequest): void {
  const sessionId = request.cookies.get(SESSION_COOKIE)?.value;
  if (sessionId) database.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}
