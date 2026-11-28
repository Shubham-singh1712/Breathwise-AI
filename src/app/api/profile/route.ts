import { NextRequest, NextResponse } from 'next/server';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { UserProfileSchema } from '@/lib/schemas';
import { DEFAULT_USER_PROFILE } from '@/lib/mock-data';
import { applySecurityHeaders, parseLimitedJson } from '@/lib/server/security';

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return applySecurityHeaders(NextResponse.json({ error: 'Authentication required' }, { status: 401 }));

  const row = database.prepare('SELECT profile_json, updated_at FROM user_profiles WHERE user_id = ?').get(user.id) as
    | { profile_json: string; updated_at: string }
    | undefined;

  return applySecurityHeaders(NextResponse.json({
    profile: row ? JSON.parse(row.profile_json) : DEFAULT_USER_PROFILE,
  }));
}

export async function PUT(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return applySecurityHeaders(NextResponse.json({ error: 'Authentication required' }, { status: 401 }));

  const parsed = await parseLimitedJson(request, UserProfileSchema);
  if (!parsed.ok) {
    return applySecurityHeaders(parsed.response);
  }

  const updatedAt = new Date().toISOString();
  database.prepare(`
    INSERT INTO user_profiles (user_id, profile_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET profile_json = excluded.profile_json, updated_at = excluded.updated_at
  `).run(user.id, JSON.stringify(parsed.data), updatedAt);

  return applySecurityHeaders(NextResponse.json({ profile: parsed.data }));
}
