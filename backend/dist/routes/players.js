"use strict";
// Duck Duck Jeep - Player Routes (Database-backed)
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const playerStore_js_1 = require("../store/playerStore.js");
const router = (0, express_1.Router)();
// Get or create player (auth)
router.post('/auth', async (req, res) => {
    try {
        const { telegramId, username, referralCode } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId is required' });
        }
        const player = await (0, playerStore_js_1.getOrCreatePlayer)(telegramId, username, referralCode);
        console.log(`🦆 Auth: ${player.username} (${telegramId}) - ${player.quackBalance} coins`);
        // Transform database player to API format
        const apiPlayer = {
            id: player.id,
            telegramId: player.telegramId,
            username: player.username,
            quackBalance: player.quackBalance,
            totalEarned: player.totalEarned,
            energy: player.energy,
            maxEnergy: player.maxEnergy,
            energyRegenRate: player.energyRegenRate,
            lastEnergyUpdate: player.lastEnergyUpdate,
            passiveIncomeRate: player.passiveIncomeRate,
            lastPassiveCollection: player.lastPassiveCollection,
            selectedDuckId: player.selectedDuckId,
            selectedJeepId: player.selectedJeepId,
            selectedTrackId: player.selectedTrackId,
            referralCode: player.referralCode,
            referredBy: player.referredBy,
            referralCount: player.referralCount,
            referralEarnings: player.referralEarnings,
            createdAt: player.createdAt,
            lastActive: player.lastActive,
            isPremium: player.premium.active,
            premiumExpires: player.premium.expiresAt,
            boostActive: player.boost.active,
            boostMultiplier: player.boost.multiplier,
            boostExpires: player.boost.expiresAt,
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
        res.json({ player: apiPlayer });
    }
    catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get player by ID
router.get('/:id', async (req, res) => {
    try {
        const player = await (0, playerStore_js_1.getPlayer)(req.params.id);
        if (!player) {
            return res.status(404).json({ error: 'Player not found' });
        }
        // Transform to API format
        const apiPlayer = {
            id: player.id,
            telegramId: player.telegramId,
            username: player.username,
            quackBalance: player.quackBalance,
            totalEarned: player.totalEarned,
            energy: player.energy,
            maxEnergy: player.maxEnergy,
        };
        res.json({ player: apiPlayer });
    }
    catch (error) {
        console.error('Get player error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get player by Telegram ID
router.get('/telegram/:telegramId', async (req, res) => {
    try {
        const player = await (0, playerStore_js_1.getPlayerByTelegramId)(req.params.telegramId);
        if (!player) {
            return res.status(404).json({ error: 'Player not found' });
        }
        // Transform to API format
        const apiPlayer = {
            id: player.id,
            telegramId: player.telegramId,
            username: player.username,
            quackBalance: player.quackBalance,
        };
        res.json({ player: apiPlayer });
    }
    catch (error) {
        console.error('Get player by telegram ID error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=players.js.map