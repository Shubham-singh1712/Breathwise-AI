import { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { calculateActionImpact } from '@/lib/services/impactService';
import { parseLimitedJson, secureJson } from '@/lib/server/security';

const IdParamSchema = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/);

const ActionSchema = z.object({
  id: z.string().min(1).max(128).optional(),
  actionType: z.enum(['commute', 'indoor', 'routine', 'community']),
  category: z.string().min(1).max(100),
  timestamp: z.string().datetime().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const rows = database.prepare(`
    SELECT action_json, completed_at FROM completed_actions
    WHERE user_id = ?
    ORDER BY completed_at DESC
  `).all(user.id) as Array<{ action_json: string; completed_at: string }>;

  return secureJson({
    actions: rows.map((row) => JSON.parse(row.action_json)),
  });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const parsed = await parseLimitedJson(request, ActionSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const now = new Date().toISOString();
  const action = {
    id: parsed.data.id || `act-${crypto.randomUUID()}`,
    userId: String(user.id),
    actionType: parsed.data.actionType,
    category: parsed.data.category,
    timestamp: parsed.data.timestamp || now,
    details: parsed.data.details || {},
  };

  const duplicate = database.prepare(
    'SELECT id FROM completed_actions WHERE id = ? AND user_id = ?'
  ).get(action.id, user.id);
  if (duplicate) return secureJson({ error: 'Action already recorded' }, { status: 409 });

  const transaction = database.transaction(() => {
    database.prepare(`
      INSERT INTO completed_actions (id, user_id, action_type, category, action_json, completed_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(action.id, user.id, action.actionType, action.category, JSON.stringify(action), action.timestamp, now);

    const { calculation } = calculateActionImpact(action);
    database.prepare(`
      INSERT INTO impact_records (id, user_id, action_id, calculation_json, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(`impact-${action.id}`, user.id, action.id, JSON.stringify(calculation), now);
  });
  transaction();

  return secureJson({ action, success: true }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const searchParams = new URL(request.url).searchParams;
  const id = searchParams.get('id');
  const actionType = searchParams.get('actionType');

  if (actionType) {
    const parsedType = ActionSchema.shape.actionType.safeParse(actionType);
    if (!parsedType.success) {
      return secureJson({ error: 'Valid actionType required' }, { status: 400 });
    }
    const transaction = database.transaction(() => {
      database.prepare(`
        DELETE FROM impact_records
        WHERE user_id = ? AND action_id IN (
          SELECT id FROM completed_actions WHERE user_id = ? AND action_type = ?
        )
      `).run(user.id, user.id, parsedType.data);
      return database.prepare(
        'DELETE FROM completed_actions WHERE user_id = ? AND action_type = ?'
      ).run(user.id, parsedType.data);
    });
    const result = transaction();
    return secureJson({ success: true, deletedCount: result.changes });
  }

  if (!id || !IdParamSchema.safeParse(id).success) {
    return secureJson({ error: 'Valid action id required' }, { status: 400 });
  }

  const transaction = database.transaction(() => {
    database.prepare(
      'DELETE FROM impact_records WHERE action_id = ? AND user_id = ?'
    ).run(id, user.id);
    return database.prepare(
      'DELETE FROM completed_actions WHERE id = ? AND user_id = ?'
    ).run(id, user.id);
  });
  const result = transaction();

  return secureJson({ success: result.changes > 0 });
}

export async function PUT(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const id = new URL(request.url).searchParams.get('id');
  if (!id || !IdParamSchema.safeParse(id).success) return secureJson({ error: 'Valid action id required' }, { status: 400 });

  const parsed = await parseLimitedJson(request, ActionSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const existing = database.prepare(
    'SELECT action_json FROM completed_actions WHERE id = ? AND user_id = ?'
  ).get(id, user.id) as { action_json: string } | undefined;
  if (!existing) return secureJson({ error: 'Action not found' }, { status: 404 });

  const action = {
    id,
    userId: String(user.id),
    actionType: parsed.data.actionType,
    category: parsed.data.category,
    timestamp: parsed.data.timestamp || new Date().toISOString(),
    details: parsed.data.details || {},
  };

  const transaction = database.transaction(() => {
    database.prepare(`
      UPDATE completed_actions
      SET action_type = ?, category = ?, action_json = ?, completed_at = ?
      WHERE id = ? AND user_id = ?
    `).run(action.actionType, action.category, JSON.stringify(action), action.timestamp, id, user.id);

    const { calculation } = calculateActionImpact(action);
    database.prepare(`
      UPDATE impact_records
      SET calculation_json = ?
      WHERE action_id = ? AND user_id = ?
    `).run(JSON.stringify(calculation), id, user.id);
  });
  transaction();

  return secureJson({ action, success: true });
}
