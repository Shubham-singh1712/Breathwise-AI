import { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import database from '@/lib/server/database';
import { getSessionUser } from '@/lib/server/auth';
import { applySecurityHeaders, parseLimitedJson, secureJson } from '@/lib/server/security';

const CreateSchema = z.object({
  name: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(2000),
  locationArea: z.string().trim().min(3).max(200),
  category: z.enum(['clean_air', 'carpool', 'tree_planting', 'education']).or(z.string().max(100)),
  dateTime: z.string().datetime().optional(),
  organizerName: z.string().trim().min(2).max(120),
});

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  const rows = database.prepare(`
    SELECT ci.*, u.display_name AS creator_name,
      (SELECT COUNT(*) FROM community_memberships cm WHERE cm.initiative_id = ci.id) AS participant_count,
      (SELECT COUNT(*) FROM community_participation cp WHERE cp.initiative_id = ci.id) AS activity_count
    FROM community_initiatives ci
    JOIN users u ON u.id = ci.creator_user_id
    ORDER BY ci.created_at DESC
  `).all() as Array<{
    id: string;
    name: string;
    description: string;
    location_area: string;
    category: string;
    date_time: string | null;
    creator_user_id: number;
    created_at: string;
    organizer_name: string;
    participant_count: number;
    activity_count: number;
  }>;

  const joinedIds = user
    ? new Set(
        (database.prepare(
          'SELECT initiative_id FROM community_memberships WHERE user_id = ?'
        ).all(user.id) as Array<{ initiative_id: string }>).map((row) => row.initiative_id)
      )
    : new Set<string>();

  return secureJson({
    initiatives: rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      locationArea: row.location_area,
      category: row.category,
      dateTime: row.date_time || undefined,
      createdByUserId: String(row.creator_user_id),
      createdAt: row.created_at,
      isVerified: false,
      verificationSource: 'Community proposed',
      organizerName: row.organizer_name,
      participantCount: row.participant_count,
      activityCount: row.activity_count,
      isUserMember: joinedIds.has(row.id),
    })),
  });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return secureJson({ error: 'Authentication required' }, { status: 401 });

  const parsed = await parseLimitedJson(request, CreateSchema);
  if (!parsed.ok) {
    return applySecurityHeaders(parsed.response);
  }

  const id = `initiative-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const transaction = database.transaction(() => {
    database.prepare(`
      INSERT INTO community_initiatives (
        id, creator_user_id, name, description, location_area, category,
        date_time, organizer_name, provenance, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'community-proposed', ?)
    `).run(
      id,
      user.id,
      parsed.data.name,
      parsed.data.description,
      parsed.data.locationArea,
      parsed.data.category,
      parsed.data.dateTime || null,
      parsed.data.organizerName,
      now
    );
    database.prepare(`
      INSERT INTO community_memberships (initiative_id, user_id, joined_at, role)
      VALUES (?, ?, ?, 'organizer')
    `).run(id, user.id, now);
  });
  transaction();

  return secureJson({ initiativeId: id, success: true }, { status: 201 });
}
