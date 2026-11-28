import { NextRequest } from 'next/server';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { secureJson } from '@/lib/server/security';

const IdParamSchema = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/);

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const { id } = await params;
  if (!IdParamSchema.safeParse(id).success) {
    return secureJson({ error: 'Invalid initiative id' }, { status: 400 });
  }

  const initiative = database.prepare(`
    SELECT creator_user_id FROM community_initiatives WHERE id = ?
  `).get(id) as { creator_user_id: number } | undefined;

  if (!initiative) return secureJson({ error: 'Initiative not found' }, { status: 404 });
  if (initiative.creator_user_id !== user.id) {
    return secureJson({ error: 'Only the organizer can delete this initiative' }, { status: 403 });
  }

  database.prepare('DELETE FROM community_initiatives WHERE id = ?').run(id);
  return secureJson({ success: true });
}
