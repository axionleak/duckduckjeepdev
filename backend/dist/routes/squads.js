"use strict";
// Duck Duck Jeep - Squads/Teams API Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
// In-memory storage (replace with PostgreSQL in production)
const squads = new Map();
const userSquads = new Map(); // oderId -> squadId
const squadInvites = new Map();
// Weekly competition prizes
const WEEKLY_PRIZES = [
    { rank: 1, coins: 10000000, quack: 50000 },
    { rank: 2, coins: 5000000, quack: 25000 },
    { rank: 3, coins: 2500000, quack: 10000 },
    { rank: 4, coins: 1000000, quack: 5000 },
    { rank: 5, coins: 500000, quack: 2500 },
    { rank: 6, coins: 250000, quack: 1000 },
    { rank: 7, coins: 100000, quack: 500 },
    { rank: 8, coins: 50000, quack: 250 },
    { rank: 9, coins: 25000, quack: 100 },
    { rank: 10, coins: 10000, quack: 50 },
];
// Get all squads (for browsing/joining)
router.get('/', (req, res) => {
    const { sort = 'rank', limit = 50, offset = 0 } = req.query;
    let squadList = Array.from(squads.values()).filter(s => s.isPublic);
    // Sort squads
    switch (sort) {
        case 'coins':
            squadList.sort((a, b) => b.totalCoins - a.totalCoins);
            break;
        case 'weekly':
            squadList.sort((a, b) => b.weeklyCoins - a.weeklyCoins);
            break;
        case 'members':
            squadList.sort((a, b) => b.members.length - a.members.length);
            break;
        default:
            squadList.sort((a, b) => a.rank - b.rank);
    }
    // Update ranks
    squadList.forEach((squad, index) => {
        squad.rank = index + 1;
    });
    const paginatedList = squadList.slice(Number(offset), Number(offset) + Number(limit));
    res.json({
        success: true,
        data: paginatedList.map(s => ({
            id: s.id,
            name: s.name,
            tag: s.tag,
            logoEmoji: s.logoEmoji,
            memberCount: s.members.length,
            totalCoins: s.totalCoins,
            weeklyCoins: s.weeklyCoins,
            rank: s.rank,
            level: s.level,
            minLevel: s.minLevel,
        })),
        total: squadList.length,
    });
});
// Get squad leaderboard with prizes
router.get('/leaderboard', (_req, res) => {
    const squadList = Array.from(squads.values())
        .sort((a, b) => b.weeklyCoins - a.weeklyCoins)
        .slice(0, 100);
    // Assign ranks and prizes
    const leaderboard = squadList.map((squad, index) => ({
        rank: index + 1,
        id: squad.id,
        name: squad.name,
        tag: squad.tag,
        logoEmoji: squad.logoEmoji,
        memberCount: squad.members.length,
        weeklyCoins: squad.weeklyCoins,
        prize: WEEKLY_PRIZES[index] || null,
    }));
    res.json({
        success: true,
        data: leaderboard,
        weekEndsAt: getWeekEndTime(),
        prizes: WEEKLY_PRIZES,
    });
});
// Get specific squad details
router.get('/:squadId', (req, res) => {
    const { squadId } = req.params;
    const squad = squads.get(squadId);
    if (!squad) {
        return res.status(404).json({ success: false, error: 'Squad not found' });
    }
    // Get top contributors
    const topContributors = [...squad.members]
        .sort((a, b) => b.weeklyContribution - a.weeklyContribution)
        .slice(0, 10);
    res.json({
        success: true,
        data: {
            ...squad,
            topContributors,
            memberCount: squad.members.length,
        },
    });
});
// Create a new squad
router.post('/create', (req, res) => {
    const { name, tag, description, logoEmoji, oderId, ownerUsername, isPublic = true, minLevel = 1, } = req.body;
    // Validate
    if (!name || name.length < 3 || name.length > 30) {
        return res.status(400).json({ success: false, error: 'Name must be 3-30 characters' });
    }
    if (!tag || tag.length < 2 || tag.length > 6) {
        return res.status(400).json({ success: false, error: 'Tag must be 2-6 characters' });
    }
    // Check if user already in a squad
    if (userSquads.has(oderId)) {
        return res.status(400).json({ success: false, error: 'You are already in a squad' });
    }
    // Check for duplicate tag
    const existingTag = Array.from(squads.values()).find(s => s.tag.toUpperCase() === tag.toUpperCase());
    if (existingTag) {
        return res.status(400).json({ success: false, error: 'Tag already taken' });
    }
    const squadId = `squad_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newSquad = {
        id: squadId,
        name,
        tag: tag.toUpperCase(),
        description: description || '',
        logoEmoji: logoEmoji || '🦆',
        ownerId: oderId,
        ownerUsername,
        members: [{
                oderId,
                username: ownerUsername,
                role: 'owner',
                contribution: 0,
                weeklyContribution: 0,
                joinedAt: Date.now(),
            }],
        totalCoins: 0,
        weeklyCoins: 0,
        rank: squads.size + 1,
        level: 1,
        createdAt: Date.now(),
        isPublic,
        minLevel,
    };
    squads.set(squadId, newSquad);
    userSquads.set(oderId, squadId);
    res.json({
        success: true,
        data: newSquad,
        message: 'Squad created successfully!',
    });
});
// Join a squad
router.post('/:squadId/join', (req, res) => {
    const { squadId } = req.params;
    const { oderId, username, userLevel = 1 } = req.body;
    const squad = squads.get(squadId);
    if (!squad) {
        return res.status(404).json({ success: false, error: 'Squad not found' });
    }
    if (!squad.isPublic) {
        return res.status(403).json({ success: false, error: 'Squad is private, invite required' });
    }
    if (userLevel < squad.minLevel) {
        return res.status(403).json({ success: false, error: `Minimum level ${squad.minLevel} required` });
    }
    if (userSquads.has(oderId)) {
        return res.status(400).json({ success: false, error: 'Already in a squad' });
    }
    if (squad.members.length >= 100) {
        return res.status(400).json({ success: false, error: 'Squad is full (max 100 members)' });
    }
    squad.members.push({
        oderId,
        username,
        role: 'member',
        contribution: 0,
        weeklyContribution: 0,
        joinedAt: Date.now(),
    });
    userSquads.set(oderId, squadId);
    res.json({
        success: true,
        message: `Joined ${squad.name} successfully!`,
        data: { squadId, squadName: squad.name },
    });
});
// Leave a squad
router.post('/:squadId/leave', (req, res) => {
    const { squadId } = req.params;
    const { oderId } = req.body;
    const squad = squads.get(squadId);
    if (!squad) {
        return res.status(404).json({ success: false, error: 'Squad not found' });
    }
    if (squad.ownerId === oderId) {
        return res.status(400).json({ success: false, error: 'Owner cannot leave. Transfer ownership or delete squad.' });
    }
    squad.members = squad.members.filter(m => m.oderId !== oderId);
    userSquads.delete(oderId);
    res.json({
        success: true,
        message: 'Left squad successfully',
    });
});
// Contribute coins to squad (called when user earns coins)
router.post('/:squadId/contribute', (req, res) => {
    const { squadId } = req.params;
    const { oderId, amount } = req.body;
    const squad = squads.get(squadId);
    if (!squad) {
        return res.status(404).json({ success: false, error: 'Squad not found' });
    }
    const member = squad.members.find(m => m.oderId === oderId);
    if (!member) {
        return res.status(403).json({ success: false, error: 'Not a member of this squad' });
    }
    // Add contribution
    member.contribution += amount;
    member.weeklyContribution += amount;
    squad.totalCoins += amount;
    squad.weeklyCoins += amount;
    // Level up squad based on total coins
    const levelThresholds = [0, 100000, 500000, 2000000, 10000000, 50000000, 200000000, 1000000000];
    squad.level = levelThresholds.findIndex(t => squad.totalCoins < t);
    if (squad.level === -1)
        squad.level = levelThresholds.length;
    res.json({
        success: true,
        data: {
            memberContribution: member.contribution,
            squadTotal: squad.totalCoins,
            squadLevel: squad.level,
        },
    });
});
// Get user's squad
router.get('/user/:oderId', (req, res) => {
    const { oderId } = req.params;
    const squadId = userSquads.get(oderId);
    if (!squadId) {
        return res.json({ success: true, data: null });
    }
    const squad = squads.get(squadId);
    if (!squad) {
        userSquads.delete(oderId);
        return res.json({ success: true, data: null });
    }
    const member = squad.members.find(m => m.oderId === oderId);
    res.json({
        success: true,
        data: {
            squad: {
                id: squad.id,
                name: squad.name,
                tag: squad.tag,
                logoEmoji: squad.logoEmoji,
                rank: squad.rank,
                level: squad.level,
                totalCoins: squad.totalCoins,
                weeklyCoins: squad.weeklyCoins,
                memberCount: squad.members.length,
            },
            member: member || null,
            memberRank: member
                ? [...squad.members].sort((a, b) => b.weeklyContribution - a.weeklyContribution)
                    .findIndex(m => m.oderId === oderId) + 1
                : null,
        },
    });
});
// Invite user to squad
router.post('/:squadId/invite', (req, res) => {
    const { squadId } = req.params;
    const { inviterId, inviteeId } = req.body;
    const squad = squads.get(squadId);
    if (!squad) {
        return res.status(404).json({ success: false, error: 'Squad not found' });
    }
    const inviter = squad.members.find(m => m.oderId === inviterId);
    if (!inviter || (inviter.role !== 'owner' && inviter.role !== 'admin')) {
        return res.status(403).json({ success: false, error: 'Only admins can invite' });
    }
    if (userSquads.has(inviteeId)) {
        return res.status(400).json({ success: false, error: 'User already in a squad' });
    }
    const inviteId = `invite_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const invite = {
        id: inviteId,
        squadId,
        inviterId,
        inviteeId,
        status: 'pending',
        createdAt: Date.now(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    };
    squadInvites.set(inviteId, invite);
    res.json({
        success: true,
        data: invite,
        message: 'Invite sent!',
    });
});
// Helper function to get week end time
function getWeekEndTime() {
    const now = new Date();
    const dayOfWeek = now.getUTCDay();
    const daysUntilSunday = 7 - dayOfWeek;
    const sunday = new Date(now);
    sunday.setUTCDate(now.getUTCDate() + daysUntilSunday);
    sunday.setUTCHours(23, 59, 59, 999);
    return sunday.toISOString();
}
// Create some sample squads for demo
function createSampleSquads() {
    const sampleSquads = [
        { name: 'Duck Dynasty', tag: 'DDY', emoji: '👑', coins: 50000000, members: 87 },
        { name: 'Quack Attack', tag: 'QAK', emoji: '⚡', coins: 35000000, members: 65 },
        { name: 'Jeep Legends', tag: 'JLP', emoji: '🚙', coins: 28000000, members: 54 },
        { name: 'TON Ducks', tag: 'TON', emoji: '💎', coins: 22000000, members: 48 },
        { name: 'Duck Squad', tag: 'DSQ', emoji: '🦆', coins: 18000000, members: 42 },
    ];
    sampleSquads.forEach((s, i) => {
        const squadId = `sample_squad_${i}`;
        const mockMembers = Array.from({ length: s.members }, (_, j) => ({
            oderId: `user_${i}_${j}`,
            username: `Player${j + 1}`,
            role: j === 0 ? 'owner' : 'member',
            contribution: Math.floor(s.coins / s.members * (1 + Math.random())),
            weeklyContribution: Math.floor(s.coins / s.members / 4 * (1 + Math.random())),
            joinedAt: Date.now() - j * 86400000,
        }));
        squads.set(squadId, {
            id: squadId,
            name: s.name,
            tag: s.tag,
            description: `${s.name} - A legendary duck squad!`,
            logoEmoji: s.emoji,
            ownerId: mockMembers[0].oderId,
            ownerUsername: mockMembers[0].username,
            members: mockMembers,
            totalCoins: s.coins,
            weeklyCoins: Math.floor(s.coins / 4),
            rank: i + 1,
            level: Math.min(8, Math.floor(Math.log10(s.coins) - 4)),
            createdAt: Date.now() - 30 * 86400000,
            isPublic: true,
            minLevel: 1,
        });
    });
}
// Initialize sample data
createSampleSquads();
exports.default = router;
//# sourceMappingURL=squads.js.map