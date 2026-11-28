import { NextRequest } from 'next/server';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { parseLimitedJson, secureJson } from '@/lib/server/security';

const Schema = z.object({ invitationId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/) });

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const parsed = await parseLimitedJson(request, Schema);
  if (!parsed.ok) return parsed.response;

  const invitation = database.prepare(`
    SELECT id, household_id, invited_email, status
    FROM household_invitations WHERE id = ?
  `).get(parsed.data.invitationId) as
    | { id: string; household_id: string; invited_email: string; status: string }
    | undefined;

  if (!invitation) return secureJson({ error: 'Invitation not found' }, { status: 404 });
  if (invitation.status !== 'pending') return secureJson({ error: 'Invitation is no longer pending' }, { status: 409 });
  if (invitation.invited_email !== user.email.toLowerCase()) {
    return secureJson({ error: 'Invitation belongs to a different account' }, { status: 403 });
  }

  const transaction = database.transaction(() => {
    database.prepare(`
      INSERT OR IGNORE INTO household_members (household_id, user_id, role, joined_at)
      VALUES (?, ?, 'member', ?)
    `).run(invitation.household_id, user.id, new Date().toISOString());
    database.prepare(
      "UPDATE household_invitations SET status = 'accepted', accepted_at = ? WHERE id = ?"
    ).run(new Date().toISOString(), invitation.id);
  });
  transaction();

  return secureJson({ success: true });
}
