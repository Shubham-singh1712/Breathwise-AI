import { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { parseLimitedJson, secureJson } from '@/lib/server/security';

const Schema = z.object({
  initiativeId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  action: z.string().trim().min(3).max(1000),
});

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const parsed = await parseLimitedJson(request, Schema);
  if (!parsed.ok) return parsed.response;

  const member = database.prepare(
    'SELECT 1 FROM community_memberships WHERE initiative_id = ? AND user_id = ?'
  ).get(parsed.data.initiativeId, user.id);
  if (!member) return secureJson({ error: 'Join the initiative before recording participation' }, { status: 403 });

  const duplicate = database.prepare(`
    SELECT id FROM community_participation
    WHERE initiative_id = ? AND user_id = ? AND action = ?
  `).get(parsed.data.initiativeId, user.id, parsed.data.action);
  if (duplicate) return secureJson({ error: 'Participation already recorded' }, { status: 409 });

  const id = `participation-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  database.prepare(`
    INSERT INTO community_participation (id, initiative_id, user_id, action, timestamp)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, parsed.data.initiativeId, user.id, parsed.data.action, now);

  return secureJson({ participationId: id, success: true }, { status: 201 });
}
