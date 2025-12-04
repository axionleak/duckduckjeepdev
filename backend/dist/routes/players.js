"use strict";
// Duck Duck Jeep - Player Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const router = (0, express_1.Router)();
// In-memory storage (replace with database in production)
const players = new Map();
// Get or create player
router.post('/auth', async (req, res) => {
    try {
        const { telegramId, username, referralCode } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId is required' });
        }
        const playerId = `player_${telegramId}`;
        let player = players.get(playerId);
        if (!player) {
            // Create new player
            player = {
                id: playerId,
                telegramId,
                username: username || `Player${telegramId}`,
                quackBalance: 100, // Starting bonus
                totalEarned: 100,
                energy: 1000,
                maxEnergy: 1000,
                energyRegenRate: 1,
                lastEnergyUpdate: Date.now(),
                passiveIncomeRate: 0,
                lastPassiveCollection: Date.now(),
                selectedDuckId: 'snowbird',
                selectedJeepId: 'starter',
                selectedTrackId: 'moab',
                referralCode: (0, uuid_1.v4)().substring(0, 8).toUpperCase(),
                referredBy: referralCode || null,
                referralCount: 0,
                referralEarnings: 0,
                createdAt: Date.now(),
                lastActive: Date.now(),
                ducks: {},
                jeep: {
                    engineLevel: 1,
                    suspensionLevel: 1,
                    tiresLevel: 1,
                    armorLevel: 1,
                    liftKit: false,
                    winch: false,
                    lightBar: false,
                },
                tracks: {},
            };
            players.set(playerId, player);
            // Handle referral bonus
            if (referralCode) {
                const referrer = Array.from(players.values()).find((p) => p.referralCode === referralCode);
                if (referrer) {
                    referrer.referralCount += 1;
                    referrer.quackBalance += 500; // Referral bonus
                    referrer.referralEarnings += 500;
                    player.quackBalance += 500; // New player bonus
                    player.totalEarned += 500;
                }
            }
            console.log(`🦆 New player created: ${player.username} (${telegramId})`);
        }
        else {
            // Update last active
            player.lastActive = Date.now();
            // Regenerate energy
            const now = Date.now();
            const timePassed = (now - player.lastEnergyUpdate) / 1000;
            const energyGained = Math.floor(timePassed * player.energyRegenRate);
            player.energy = Math.min(player.energy + energyGained, player.maxEnergy);
            player.lastEnergyUpdate = now;
        }
        res.json({ player });
    }
    catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get player
router.get('/:id', async (req, res) => {
    try {
        const player = players.get(req.params.id);
        if (!player) {
            return res.status(404).json({ error: 'Player not found' });
        }
        res.json({ player });
    }
    catch (error) {
        console.error('Get player error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Update player
router.patch('/:id', async (req, res) => {
    try {
        const player = players.get(req.params.id);
        if (!player) {
            return res.status(404).json({ error: 'Player not found' });
        }
        // Merge updates
        Object.assign(player, req.body, { lastActive: Date.now() });
        res.json({ player });
    }
    catch (error) {
        console.error('Update player error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=players.js.map