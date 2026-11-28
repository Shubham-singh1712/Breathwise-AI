import { NextRequest } from 'next/server';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { parseLimitedJson, secureJson } from '@/lib/server/security';

const Schema = z.object({ initiativeId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/) });

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });
  const parsed = await parseLimitedJson(request, Schema);
  if (!parsed.ok) return parsed.response;

  const initiative = database.prepare('SELECT id FROM community_initiatives WHERE id = ?')
    .get(parsed.data.initiativeId);
  if (!initiative) return secureJson({ error: 'Initiative not found' }, { status: 404 });

  const existing = database.prepare(
    'SELECT 1 FROM community_memberships WHERE initiative_id = ? AND user_id = ?'
  ).get(parsed.data.initiativeId, user.id);
  if (existing) return secureJson({ success: true, alreadyMember: true });

  database.prepare(`
    INSERT INTO community_memberships (initiative_id, user_id, joined_at, role)
    VALUES (?, ?, ?, 'member')
  `).run(parsed.data.initiativeId, user.id, new Date().toISOString());

  return secureJson({ success: true });
}

export async function DELETE(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });
  const initiativeId = new URL(request.url).searchParams.get('initiativeId');
  if (!initiativeId || !/^[a-zA-Z0-9_-]{1,128}$/.test(initiativeId)) {
    return secureJson({ error: 'Valid initiative id required' }, { status: 400 });
  }

  database.prepare(
    'DELETE FROM community_memberships WHERE initiative_id = ? AND user_id = ?'
  ).run(initiativeId, user.id);

  return secureJson({ success: true });
}
