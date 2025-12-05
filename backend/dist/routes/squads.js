"use strict";
// Duck Duck Jeep - Squads Routes (Database-backed)
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const crypto_1 = __importDefault(require("crypto"));
const router = (0, express_1.Router)();
// Generate unique IDs
function generateId() {
    return crypto_1.default.randomBytes(8).toString('hex').toUpperCase();
}
function generateInviteCode() {
    return crypto_1.default.randomBytes(4).toString('hex').toUpperCase();
}
// GET /api/squads - List all public squads
router.get('/', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const offset = parseInt(req.query.offset) || 0;
        const result = await (0, index_js_1.query)(`
      SELECT s.*, p.username as leader_name
      FROM squads s
      LEFT JOIN players p ON p.telegram_id = s.leader_id
      WHERE s.is_public = true
      ORDER BY s.total_quack DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
        const countResult = await (0, index_js_1.query)('SELECT COUNT(*) FROM squads WHERE is_public = true');
        res.json({
            success: true,
            squads: result.rows.map(s => ({
                id: s.id,
                name: s.name,
                tag: s.tag,
                description: s.description,
                logo: s.logo,
                leaderName: s.leader_name || 'Unknown',
                memberCount: s.member_count,
                totalQuack: parseInt(s.total_quack) || 0,
                weeklyQuack: parseInt(s.weekly_quack) || 0,
            })),
            total: parseInt(countResult.rows[0].count),
        });
    }
    catch (error) {
        console.error('List squads error:', error);
        res.status(500).json({ error: 'Failed to list squads' });
    }
});
// GET /api/squads/:squadId - Get squad details
router.get('/:squadId', async (req, res) => {
    try {
        const { squadId } = req.params;
        const squadResult = await (0, index_js_1.query)('SELECT * FROM squads WHERE id = $1', [squadId]);
        if (squadResult.rows.length === 0) {
            return res.status(404).json({ error: 'Squad not found' });
        }
        const squad = squadResult.rows[0];
        // Get members
        const membersResult = await (0, index_js_1.query)(`
      SELECT sm.*, p.username, p.total_earned
      FROM squad_members sm
      LEFT JOIN players p ON p.telegram_id = sm.telegram_id
      WHERE sm.squad_id = $1
      ORDER BY sm.contribution DESC
    `, [squadId]);
        res.json({
            success: true,
            squad: {
                id: squad.id,
                name: squad.name,
                tag: squad.tag,
                description: squad.description,
                logo: squad.logo,
                leaderId: squad.leader_id,
                memberCount: squad.member_count,
                totalQuack: parseInt(squad.total_quack) || 0,
                weeklyQuack: parseInt(squad.weekly_quack) || 0,
                isPublic: squad.is_public,
                createdAt: parseInt(squad.created_at),
            },
            members: membersResult.rows.map(m => ({
                telegramId: m.telegram_id,
                username: m.username || 'Unknown',
                role: m.role,
                contribution: parseInt(m.contribution) || 0,
                joinedAt: parseInt(m.joined_at),
            })),
        });
    }
    catch (error) {
        console.error('Get squad error:', error);
        res.status(500).json({ error: 'Failed to get squad' });
    }
});
// POST /api/squads - Create a new squad
router.post('/', async (req, res) => {
    const client = await (0, index_js_1.getClient)();
    try {
        const { telegramId, name, tag, description, logo, isPublic } = req.body;
        if (!telegramId || !name || !tag) {
            return res.status(400).json({ error: 'telegramId, name, and tag required' });
        }
        // Validate tag (3-5 alphanumeric)
        if (!/^[A-Z0-9]{3,5}$/i.test(tag)) {
            return res.status(400).json({ error: 'Tag must be 3-5 alphanumeric characters' });
        }
        await client.query('BEGIN');
        // Check if user has already created a squad (limit 1 per user)
        const existingOwned = await client.query('SELECT id, name FROM squads WHERE leader_id = $1', [telegramId]);
        if (existingOwned.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                error: `You already created a squad: "${existingOwned.rows[0].name}". Each user can only create one squad.`
            });
        }
        // Check if user already in a squad
        const existingMember = await client.query('SELECT squad_id FROM squad_members WHERE telegram_id = $1', [telegramId]);
        if (existingMember.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'You must leave your current squad before creating a new one' });
        }
        // Check if tag is taken
        const existingTag = await client.query('SELECT id FROM squads WHERE UPPER(tag) = UPPER($1)', [tag]);
        if (existingTag.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Tag already taken' });
        }
        const squadId = generateId();
        const now = Date.now();
        // Create squad
        await client.query(`
      INSERT INTO squads (id, name, tag, description, leader_id, logo, member_count, created_at, is_public)
      VALUES ($1, $2, UPPER($3), $4, $5, $6, 1, $7, $8)
    `, [squadId, name, tag, description || '', telegramId, logo || '🦆', now, isPublic !== false]);
        // Add leader as member
        await client.query(`
      INSERT INTO squad_members (squad_id, telegram_id, role, joined_at)
      VALUES ($1, $2, 'leader', $3)
    `, [squadId, telegramId, now]);
        await client.query('COMMIT');
        console.log(`🦆 Squad created: ${name} [${tag}] by ${telegramId}`);
        res.json({
            success: true,
            squad: {
                id: squadId,
                name,
                tag: tag.toUpperCase(),
                description: description || '',
                logo: logo || '🦆',
                memberCount: 1,
            },
        });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Create squad error:', error);
        res.status(500).json({ error: 'Failed to create squad' });
    }
    finally {
        client.release();
    }
});
// POST /api/squads/:squadId/join - Join a squad
router.post('/:squadId/join', async (req, res) => {
    const client = await (0, index_js_1.getClient)();
    try {
        const { squadId } = req.params;
        const { telegramId, inviteCode } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId required' });
        }
        await client.query('BEGIN');
        // Check if already in a squad
        const existingMember = await client.query('SELECT squad_id FROM squad_members WHERE telegram_id = $1', [telegramId]);
        if (existingMember.rows.length > 0) {
            await client.query('ROLLBACK');
            // Check if it's the same squad
            if (existingMember.rows[0].squad_id === squadId) {
                return res.status(400).json({ error: 'You are already a member of this squad' });
            }
            return res.status(400).json({ error: 'You must leave your current squad first' });
        }
        // Get squad
        const squadResult = await client.query('SELECT * FROM squads WHERE id = $1', [squadId]);
        if (squadResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Squad not found' });
        }
        const squad = squadResult.rows[0];
        // Check if private and need invite
        if (!squad.is_public) {
            if (!inviteCode) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Invite code required for private squad' });
            }
            const inviteResult = await client.query('SELECT * FROM squad_invites WHERE invite_code = $1 AND squad_id = $2', [inviteCode, squadId]);
            if (inviteResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Invalid invite code' });
            }
            const invite = inviteResult.rows[0];
            if (invite.expires_at && Date.now() > parseInt(invite.expires_at)) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Invite code expired' });
            }
            if (invite.uses >= invite.max_uses) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Invite code has reached max uses' });
            }
            // Increment invite uses
            await client.query('UPDATE squad_invites SET uses = uses + 1 WHERE id = $1', [invite.id]);
        }
        // Add member
        await client.query(`
      INSERT INTO squad_members (squad_id, telegram_id, role, joined_at)
      VALUES ($1, $2, 'member', $3)
    `, [squadId, telegramId, Date.now()]);
        // Update member count
        await client.query('UPDATE squads SET member_count = member_count + 1 WHERE id = $1', [squadId]);
        await client.query('COMMIT');
        console.log(`�� ${telegramId} joined squad ${squad.name}`);
        res.json({
            success: true,
            message: `Joined ${squad.name}!`,
        });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Join squad error:', error);
        res.status(500).json({ error: 'Failed to join squad' });
    }
    finally {
        client.release();
    }
});
// POST /api/squads/:squadId/leave - Leave a squad
router.post('/:squadId/leave', async (req, res) => {
    const client = await (0, index_js_1.getClient)();
    try {
        const { squadId } = req.params;
        const { telegramId } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId required' });
        }
        await client.query('BEGIN');
        // Check membership
        const memberResult = await client.query('SELECT role FROM squad_members WHERE squad_id = $1 AND telegram_id = $2', [squadId, telegramId]);
        if (memberResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Not a member of this squad' });
        }
        const role = memberResult.rows[0].role;
        // If leader, need to transfer or disband
        if (role === 'leader') {
            // Check if there are other members
            const countResult = await client.query('SELECT COUNT(*) FROM squad_members WHERE squad_id = $1', [squadId]);
            if (parseInt(countResult.rows[0].count) > 1) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Transfer leadership before leaving' });
            }
            // Disband squad if only member
            await client.query('DELETE FROM squad_invites WHERE squad_id = $1', [squadId]);
            await client.query('DELETE FROM squad_members WHERE squad_id = $1', [squadId]);
            await client.query('DELETE FROM squads WHERE id = $1', [squadId]);
            await client.query('COMMIT');
            return res.json({
                success: true,
                message: 'Squad disbanded',
            });
        }
        // Regular member leaving
        await client.query('DELETE FROM squad_members WHERE squad_id = $1 AND telegram_id = $2', [squadId, telegramId]);
        await client.query('UPDATE squads SET member_count = member_count - 1 WHERE id = $1', [squadId]);
        await client.query('COMMIT');
        res.json({
            success: true,
            message: 'Left squad',
        });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Leave squad error:', error);
        res.status(500).json({ error: 'Failed to leave squad' });
    }
    finally {
        client.release();
    }
});
// POST /api/squads/:squadId/invite - Create invite code
router.post('/:squadId/invite', async (req, res) => {
    try {
        const { squadId } = req.params;
        const { telegramId, maxUses, expiresInHours } = req.body;
        // Verify user is leader/officer
        const memberResult = await (0, index_js_1.query)('SELECT role FROM squad_members WHERE squad_id = $1 AND telegram_id = $2', [squadId, telegramId]);
        if (memberResult.rows.length === 0 || !['leader', 'officer'].includes(memberResult.rows[0].role)) {
            return res.status(403).json({ error: 'Only leaders and officers can create invites' });
        }
        const inviteCode = generateInviteCode();
        const expiresAt = expiresInHours ? Date.now() + (expiresInHours * 60 * 60 * 1000) : null;
        await (0, index_js_1.query)(`
      INSERT INTO squad_invites (squad_id, invite_code, created_by, max_uses, expires_at, created_at)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [squadId, inviteCode, telegramId, maxUses || 100, expiresAt, Date.now()]);
        res.json({
            success: true,
            inviteCode,
            expiresAt,
        });
    }
    catch (error) {
        console.error('Create invite error:', error);
        res.status(500).json({ error: 'Failed to create invite' });
    }
});
// GET /api/squads/user/:telegramId - Get user's squads (owned + joined)
router.get('/user/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get squad the user CREATED (is the leader of)
        const ownedResult = await (0, index_js_1.query)(`
      SELECT s.*, 
             (SELECT COUNT(*) FROM squad_members WHERE squad_id = s.id) as current_members
      FROM squads s
      WHERE s.leader_id = $1
    `, [telegramId]);
        // Get squad the user is a MEMBER of (could be their own or another)
        const memberResult = await (0, index_js_1.query)(`
      SELECT sm.*, s.name, s.tag, s.logo, s.member_count, s.total_quack, s.weekly_quack, s.leader_id, s.is_public
      FROM squad_members sm
      JOIN squads s ON s.id = sm.squad_id
      WHERE sm.telegram_id = $1
    `, [telegramId]);
        let ownedSquad = null;
        let joinedSquad = null;
        // Format owned squad
        if (ownedResult.rows.length > 0) {
            const o = ownedResult.rows[0];
            ownedSquad = {
                id: o.id,
                name: o.name,
                tag: o.tag,
                logo: o.logo,
                description: o.description,
                memberCount: parseInt(o.current_members) || o.member_count,
                totalQuack: parseInt(o.total_quack) || 0,
                weeklyQuack: parseInt(o.weekly_quack) || 0,
                isPublic: o.is_public,
                createdAt: parseInt(o.created_at),
                isOwner: true,
            };
        }
        // Format joined squad (only if different from owned)
        if (memberResult.rows.length > 0) {
            const m = memberResult.rows[0];
            joinedSquad = {
                id: m.squad_id,
                name: m.name,
                tag: m.tag,
                logo: m.logo,
                memberCount: m.member_count,
                totalQuack: parseInt(m.total_quack) || 0,
                weeklyQuack: parseInt(m.weekly_quack) || 0,
                myRole: m.role,
                myContribution: parseInt(m.contribution) || 0,
                leaderId: m.leader_id,
                isOwner: m.leader_id === telegramId,
            };
        }
        // For backwards compatibility, also return 'squad' as the joined squad
        res.json({
            success: true,
            squad: joinedSquad, // backwards compat
            ownedSquad, // squad user created
            joinedSquad, // squad user is currently in
            hasCreatedSquad: ownedSquad !== null,
        });
    }
    catch (error) {
        console.error('Get user squad error:', error);
        res.status(500).json({ error: 'Failed to get squad' });
    }
});
// POST /api/squads/:squadId/contribute - Record contribution
router.post('/:squadId/contribute', async (req, res) => {
    try {
        const { squadId } = req.params;
        const { telegramId, amount } = req.body;
        if (!telegramId || !amount) {
            return res.status(400).json({ error: 'telegramId and amount required' });
        }
        // Update member contribution
        const result = await (0, index_js_1.query)(`
      UPDATE squad_members 
      SET contribution = contribution + $1 
      WHERE squad_id = $2 AND telegram_id = $3
      RETURNING contribution
    `, [amount, squadId, telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Not a member of this squad' });
        }
        // Update squad totals
        await (0, index_js_1.query)(`
      UPDATE squads 
      SET total_quack = total_quack + $1, weekly_quack = weekly_quack + $1
      WHERE id = $2
    `, [amount, squadId]);
        res.json({
            success: true,
            newContribution: parseInt(result.rows[0].contribution),
        });
    }
    catch (error) {
        console.error('Contribute error:', error);
        res.status(500).json({ error: 'Failed to record contribution' });
    }
});
// GET /api/squads/leaderboard - Squad rankings
router.get('/leaderboard/global', async (_req, res) => {
    try {
        const result = await (0, index_js_1.query)(`
      SELECT s.*, p.username as leader_name
      FROM squads s
      LEFT JOIN players p ON p.telegram_id = s.leader_id
      ORDER BY s.total_quack DESC
      LIMIT 50
    `);
        res.json({
            success: true,
            leaderboard: result.rows.map((s, idx) => ({
                rank: idx + 1,
                id: s.id,
                name: s.name,
                tag: s.tag,
                logo: s.logo,
                leaderName: s.leader_name || 'Unknown',
                memberCount: s.member_count,
                totalQuack: parseInt(s.total_quack) || 0,
                weeklyQuack: parseInt(s.weekly_quack) || 0,
            })),
        });
    }
    catch (error) {
        console.error('Squad leaderboard error:', error);
        res.status(500).json({ error: 'Failed to get leaderboard' });
    }
});
// DELETE /api/squads/:squadId - Delete a squad (leader only)
router.delete('/:squadId', async (req, res) => {
    const client = await (0, index_js_1.getClient)();
    try {
        const { squadId } = req.params;
        const { telegramId } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId required' });
        }
        await client.query('BEGIN');
        // Check if user is the leader
        const squadResult = await client.query('SELECT leader_id FROM squads WHERE id = $1', [squadId]);
        if (squadResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Squad not found' });
        }
        if (squadResult.rows[0].leader_id !== telegramId) {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: 'Only the squad leader can delete the squad' });
        }
        // Delete all related data
        await client.query('DELETE FROM squad_invites WHERE squad_id = $1', [squadId]);
        await client.query('DELETE FROM squad_members WHERE squad_id = $1', [squadId]);
        await client.query('DELETE FROM squads WHERE id = $1', [squadId]);
        await client.query('COMMIT');
        res.json({
            success: true,
            message: 'Squad deleted successfully',
        });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Delete squad error:', error);
        res.status(500).json({ error: 'Failed to delete squad' });
    }
    finally {
        client.release();
    }
});
exports.default = router;
//# sourceMappingURL=squads.js.map