import { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { parseLimitedJson, secureJson } from '@/lib/server/security';

const CreateSchema = z.object({ name: z.string().trim().min(2).max(120) });

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const households = database.prepare(`
    SELECT h.id, h.name, h.owner_user_id, h.created_at,
      (SELECT COUNT(*) FROM household_members hm WHERE hm.household_id = h.id) AS member_count
    FROM households h
    JOIN household_members hm ON hm.household_id = h.id
    WHERE hm.user_id = ?
    ORDER BY h.created_at DESC
  `).all(user.id) as Array<Record<string, unknown>>;

  return secureJson({ households });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const parsed = await parseLimitedJson(request, CreateSchema);
  if (!parsed.ok) return parsed.response;

  const id = `household-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const transaction = database.transaction(() => {
    database.prepare(`
      INSERT INTO households (id, name, owner_user_id, created_at)
      VALUES (?, ?, ?, ?)
    `).run(id, parsed.data.name, user.id, now);
    database.prepare(`
      INSERT INTO household_members (household_id, user_id, role, joined_at)
      VALUES (?, ?, 'owner', ?)
    `).run(id, user.id, now);
  });
  transaction();

  return secureJson({ householdId: id, success: true }, { status: 201 });
}
