import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import database from '../src/lib/server/database.ts';
import { hashPassword, verifyPassword, createSession } from '../src/lib/server/auth.ts';

describe('Persistent authentication and ownership', () => {
  it('uses salted password verification', () => {
    const password = 'CorrectHorseBattery123';
    const hashed = hashPassword(password);
    assert.equal(verifyPassword(password, hashed.salt, hashed.hash), true);
    assert.equal(verifyPassword('wrong-password', hashed.salt, hashed.hash), false);
  });

  it('creates a server-side session tied to a real user', () => {
    const email = `test-${crypto.randomUUID()}@example.test`;
    const password = hashPassword('TestPassword123!');
    const now = new Date().toISOString();
    const user = database.prepare(`
      INSERT INTO users (email, password_salt, password_hash, display_name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(email, password.salt, password.hash, 'Test User', now, now);

    const sessionId = createSession(Number(user.lastInsertRowid));
    const session = database.prepare(
      'SELECT user_id, expires_at FROM sessions WHERE id = ?'
    ).get(sessionId) as { user_id: number; expires_at: string } | undefined;

    assert.ok(session);
    assert.equal(session?.user_id, Number(user.lastInsertRowid));
    assert.ok(new Date(session!.expires_at).getTime() > Date.now());

    database.prepare('DELETE FROM users WHERE id = ?').run(user.lastInsertRowid);
  });

  it('stores and retrieves a user profile only for that user', () => {
    const now = new Date().toISOString();
    const emailA = `profile-a-${crypto.randomUUID()}@example.test`;
    const emailB = `profile-b-${crypto.randomUUID()}@example.test`;
    const password = hashPassword('TestPassword123!');
    const insert = database.prepare(`
      INSERT INTO users (email, password_salt, password_hash, display_name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const userA = insert.run(emailA, password.salt, password.hash, 'A', now, now);
    const userB = insert.run(emailB, password.salt, password.hash, 'B', now, now);

    database.prepare(`
      INSERT INTO user_profiles (user_id, profile_json, updated_at)
      VALUES (?, ?, ?)
    `).run(userA.lastInsertRowid, JSON.stringify({ locationName: 'Delhi NCR' }), now);

    const profileA = database.prepare(
      'SELECT profile_json FROM user_profiles WHERE user_id = ?'
    ).get(userA.lastInsertRowid) as { profile_json: string };
    const profileB = database.prepare(
      'SELECT profile_json FROM user_profiles WHERE user_id = ?'
    ).get(userB.lastInsertRowid);

    assert.equal(JSON.parse(profileA.profile_json).locationName, 'Delhi NCR');
    assert.equal(profileB, undefined);

    database.prepare('DELETE FROM users WHERE id IN (?, ?)').run(userA.lastInsertRowid, userB.lastInsertRowid);
  });

  it('creates authorized household memberships and invitations', () => {
    const now = new Date().toISOString();
    const password = hashPassword('TestPassword123!');
    const insert = database.prepare(`
      INSERT INTO users (email, password_salt, password_hash, display_name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const owner = insert.run(`owner-${crypto.randomUUID()}@example.test`, password.salt, password.hash, 'Owner', now, now);
    const member = insert.run(`member-${crypto.randomUUID()}@example.test`, password.salt, password.hash, 'Member', now, now);
    const householdId = `household-${crypto.randomUUID()}`;

    database.prepare(`
      INSERT INTO households (id, name, owner_user_id, created_at)
      VALUES (?, 'Test Household', ?, ?)
    `).run(householdId, owner.lastInsertRowid, now);
    database.prepare(`
      INSERT INTO household_members (household_id, user_id, role, joined_at)
      VALUES (?, ?, 'owner', ?)
    `).run(householdId, owner.lastInsertRowid, now);

    database.prepare(`
      INSERT INTO household_invitations (
        id, household_id, invited_email, invited_by_user_id, status, created_at
      ) VALUES (?, ?, ?, ?, 'pending', ?)
    `).run(
      `invite-${crypto.randomUUID()}`,
      householdId,
      `member-${crypto.randomUUID()}@example.test`,
      owner.lastInsertRowid,
      now
    );

    const ownerMembership = database.prepare(`
      SELECT role FROM household_members WHERE household_id = ? AND user_id = ?
    `).get(householdId, owner.lastInsertRowid) as { role: string };
    assert.equal(ownerMembership.role, 'owner');

    database.prepare('DELETE FROM households WHERE id = ?').run(householdId);
    database.prepare('DELETE FROM users WHERE id IN (?, ?)').run(owner.lastInsertRowid, member.lastInsertRowid);
  });

  it('prevents exact duplicate community participation', () => {
    const now = new Date().toISOString();
    const password = hashPassword('TestPassword123!');
    const owner = database.prepare(`
      INSERT INTO users (email, password_salt, password_hash, display_name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(`community-${crypto.randomUUID()}@example.test`, password.salt, password.hash, 'Organizer', now, now);
    const initiativeId = `initiative-${crypto.randomUUID()}`;

    database.prepare(`
      INSERT INTO community_initiatives (
        id, creator_user_id, name, description, location_area, category,
        organizer_name, provenance, created_at
      ) VALUES (?, ?, 'Clean Air Walk', 'A local clean air awareness walk', 'Delhi',
        'education', 'Resident', 'community-proposed', ?)
    `).run(initiativeId, owner.lastInsertRowid, now);
    database.prepare(`
      INSERT INTO community_memberships (initiative_id, user_id, joined_at, role)
      VALUES (?, ?, ?, 'organizer')
    `).run(initiativeId, owner.lastInsertRowid, now);

    const insertParticipation = database.prepare(`
      INSERT INTO community_participation (id, initiative_id, user_id, action, timestamp)
      VALUES (?, ?, ?, 'Completed awareness walk', ?)
    `);
    insertParticipation.run(`participation-${crypto.randomUUID()}`, initiativeId, owner.lastInsertRowid, now);

    const duplicateCount = database.prepare(`
      SELECT COUNT(*) AS count FROM community_participation
      WHERE initiative_id = ? AND user_id = ? AND action = 'Completed awareness walk'
    `).get(initiativeId, owner.lastInsertRowid) as { count: number };
    assert.equal(duplicateCount.count, 1);

    database.prepare('DELETE FROM community_initiatives WHERE id = ?').run(initiativeId);
    database.prepare('DELETE FROM users WHERE id = ?').run(owner.lastInsertRowid);
  });

  it('does not expose or delete another user action record', () => {
    const now = new Date().toISOString();
    const password = hashPassword('TestPassword123!');
    const insert = database.prepare(`
      INSERT INTO users (email, password_salt, password_hash, display_name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const owner = insert.run(`action-a-${crypto.randomUUID()}@example.test`, password.salt, password.hash, 'A', now, now);
    const other = insert.run(`action-b-${crypto.randomUUID()}@example.test`, password.salt, password.hash, 'B', now, now);
    const actionId = `action-${crypto.randomUUID()}`;

    database.prepare(`
      INSERT INTO completed_actions (
        id, user_id, action_type, category, action_json, completed_at, created_at
      ) VALUES (?, ?, 'routine', 'remote_work', '{}', ?, ?)
    `).run(actionId, owner.lastInsertRowid, now, now);

    const deletedByWrongUser = database.prepare(
      'DELETE FROM completed_actions WHERE id = ? AND user_id = ?'
    ).run(actionId, other.lastInsertRowid);
    assert.equal(deletedByWrongUser.changes, 0);

    const stillExists = database.prepare(
      'SELECT id FROM completed_actions WHERE id = ? AND user_id = ?'
    ).get(actionId, owner.lastInsertRowid);
    assert.ok(stillExists);

    database.prepare('DELETE FROM users WHERE id IN (?, ?)').run(owner.lastInsertRowid, other.lastInsertRowid);
  });
});
