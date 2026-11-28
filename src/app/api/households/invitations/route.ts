import { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { parseLimitedJson, secureJson } from '@/lib/server/security';

const InviteSchema = z.object({
  householdId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().email().max(254),
});

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const invitations = database.prepare(`
    SELECT hi.id, hi.household_id, h.name AS household_name, hi.status, hi.created_at
    FROM household_invitations hi
    JOIN households h ON h.id = hi.household_id
    JOIN users u ON u.id = hi.invited_by_user_id
    WHERE hi.invited_email = ?
    ORDER BY hi.created_at DESC
  `).all(user.email.toLowerCase());

  return secureJson({ invitations });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const parsed = await parseLimitedJson(request, InviteSchema);
  if (!parsed.ok) return parsed.response;

  const membership = database.prepare(`
    SELECT role FROM household_members
    WHERE household_id = ? AND user_id = ?
  `).get(parsed.data.householdId, user.id) as { role: string } | undefined;
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    return secureJson({ error: 'Only household owners or admins can invite members' }, { status: 403 });
  }

  const id = `household-invite-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  database.prepare(`
    INSERT INTO household_invitations (
      id, household_id, invited_email, invited_by_user_id, status, created_at
    ) VALUES (?, ?, ?, ?, 'pending', ?)
  `).run(id, parsed.data.householdId, parsed.data.email.toLowerCase(), user.id, now);

  return secureJson({ invitationId: id, success: true }, { status: 201 });
}
