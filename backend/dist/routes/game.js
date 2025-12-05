"use strict";
// Duck Duck Jeep - Game Routes (Database-backed)
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Duck unlock costs
const DUCK_COSTS = {
    melanin: 5000,
    curry: 5000,
    dragon: 10000,
    kpop: 10000,
    sakura: 15000,
    aloha: 15000,
    royal: 25000,
    fiesta: 25000,
};
// Track unlock costs (by difficulty)
const TRACK_COSTS = {
    desert: 5000, // difficulty 1
    mountain: 10000, // difficulty 2
    jungle: 15000, // difficulty 3
    arctic: 20000, // difficulty 4
    volcano: 25000, // difficulty 5
};
// Jeep upgrade costs per level
const getJeepUpgradeCost = (currentLevel) => {
    return Math.floor(500 * Math.pow(1.8, currentLevel - 1));
};
// Duck stat upgrade costs per level
const getDuckUpgradeCost = (currentLevel) => {
    return Math.floor(1000 * Math.pow(1.5, currentLevel - 1));
};
// Accessory costs
const ACCESSORY_COSTS = {
    liftKit: 3000,
    winch: 2500,
    lightBar: 2000,
};
// POST /api/game/tap - Process a tap action
router.post('/tap', async (req, res) => {
    try {
        const { playerId, tapCount = 1 } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        // Get player from database
        const playerResult = await (0, index_js_1.query)('SELECT * FROM players WHERE telegram_id = $1', [playerId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Check energy
        const currentEnergy = player.energy || 1000;
        if (currentEnergy < tapCount) {
            return res.status(400).json({
                error: 'Not enough energy',
                currentEnergy
            });
        }
        // Calculate earnings (base + multiplier from boosts)
        const baseEarning = 1;
        const multiplier = player.boost_active ? (player.boost_multiplier || 1) : 1;
        const earned = baseEarning * tapCount * multiplier;
        // Update player in database
        const updateResult = await (0, index_js_1.query)(`UPDATE players 
       SET quack_balance = quack_balance + $1,
           total_earned = total_earned + $1,
           energy = energy - $2,
           total_taps = COALESCE(total_taps, 0) + $2,
           last_active = $4
       WHERE telegram_id = $3
       RETURNING quack_balance, total_earned, energy, total_taps`, [earned, tapCount, playerId, Date.now()]);
        const updated = updateResult.rows[0];
        res.json({
            success: true,
            earned,
            totalQuack: updated.quack_balance,
            energy: updated.energy,
            totalTaps: tapCount
        });
    }
    catch (error) {
        console.error('Tap error:', error);
        res.status(500).json({ error: 'Failed to process tap' });
    }
});
// GET /api/game/energy/:playerId - Get current energy
router.get('/energy/:playerId', async (req, res) => {
    try {
        const { playerId } = req.params;
        const result = await (0, index_js_1.query)('SELECT energy, max_energy, energy_regen_rate, last_energy_update FROM players WHERE telegram_id = $1', [playerId]);
        if (result.rows.length === 0) {
            return res.json({
                energy: 1000,
                maxEnergy: 1000,
                lastRegenTime: Date.now()
            });
        }
        const player = result.rows[0];
        const now = Date.now();
        const lastUpdate = new Date(player.last_energy_update).getTime();
        const timeSinceUpdate = now - lastUpdate;
        const regenRate = player.energy_regen_rate || 1;
        const regenerated = Math.floor(timeSinceUpdate / 1000) * regenRate;
        const newEnergy = Math.min(player.max_energy, player.energy + regenerated);
        // Update energy in database if it changed
        if (newEnergy !== player.energy) {
            await (0, index_js_1.query)('UPDATE players SET energy = $1, last_energy_update = NOW() WHERE telegram_id = $2', [newEnergy, playerId]);
        }
        res.json({
            energy: newEnergy,
            maxEnergy: player.max_energy,
            lastRegenTime: now
        });
    }
    catch (error) {
        console.error('Energy check error:', error);
        res.status(500).json({ error: 'Failed to get energy' });
    }
});
// POST /api/game/unlock - Unlock a duck or track
router.post('/unlock', async (req, res) => {
    try {
        const { telegramId, type, itemId } = req.body;
        if (!telegramId || !type || !itemId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        // Get player
        const playerResult = await (0, index_js_1.query)('SELECT * FROM players WHERE telegram_id = $1', [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        let cost = 0;
        let updateField = '';
        let currentUnlocks = [];
        if (type === 'duck') {
            cost = DUCK_COSTS[itemId] || 10000;
            updateField = 'unlocked_ducks';
            currentUnlocks = player.unlocked_ducks || ['snowbird'];
        }
        else if (type === 'track') {
            cost = TRACK_COSTS[itemId] || 10000;
            updateField = 'unlocked_tracks';
            currentUnlocks = player.unlocked_tracks || ['moab'];
        }
        else {
            return res.status(400).json({ error: 'Invalid unlock type' });
        }
        // Check if already unlocked
        if (currentUnlocks.includes(itemId)) {
            return res.json({ success: true, alreadyUnlocked: true, cost: 0, newBalance: player.quack_balance });
        }
        // Check balance
        if (player.quack_balance < cost) {
            return res.status(400).json({
                error: 'Not enough QUACK',
                required: cost,
                current: player.quack_balance
            });
        }
        // Add to unlocks array and deduct cost
        const newUnlocks = [...currentUnlocks, itemId];
        const updateResult = await (0, index_js_1.query)(`UPDATE players 
       SET quack_balance = quack_balance - $1,
           ${updateField} = $2
       WHERE telegram_id = $3
       RETURNING quack_balance`, [cost, newUnlocks, telegramId]);
        res.json({
            success: true,
            cost,
            itemId,
            type,
            newBalance: updateResult.rows[0].quack_balance
        });
    }
    catch (error) {
        console.error('Unlock error:', error);
        res.status(500).json({ error: 'Failed to unlock item' });
    }
});
// POST /api/game/upgrade - Upgrade jeep or duck stats
router.post('/upgrade', async (req, res) => {
    try {
        const { telegramId, upgradeType, stat, duckId, accessory } = req.body;
        if (!telegramId || !upgradeType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        // Get player
        const playerResult = await (0, index_js_1.query)('SELECT * FROM players WHERE telegram_id = $1', [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        let cost = 0;
        let updateQuery = '';
        let updateParams = [];
        let newLevel = 0;
        if (upgradeType === 'jeep' && stat) {
            // Jeep stat upgrade
            const jeepData = player.jeep_data || { engineLevel: 1, suspensionLevel: 1, tiresLevel: 1, armorLevel: 1 };
            const currentLevel = jeepData[stat] || 1;
            if (currentLevel >= 10) {
                return res.status(400).json({ error: 'Already at max level' });
            }
            cost = getJeepUpgradeCost(currentLevel);
            newLevel = currentLevel + 1;
            jeepData[stat] = newLevel;
            if (player.quack_balance < cost) {
                return res.status(400).json({ error: 'Not enough QUACK', required: cost, current: player.quack_balance });
            }
            updateQuery = 'UPDATE players SET quack_balance = quack_balance - $1, jeep_data = $2 WHERE telegram_id = $3 RETURNING quack_balance';
            updateParams = [cost, JSON.stringify(jeepData), telegramId];
        }
        else if (upgradeType === 'accessory' && accessory) {
            // Jeep accessory purchase
            const jeepData = player.jeep_data || {};
            if (jeepData[accessory]) {
                return res.status(400).json({ error: 'Accessory already owned' });
            }
            cost = ACCESSORY_COSTS[accessory] || 2000;
            jeepData[accessory] = true;
            if (player.quack_balance < cost) {
                return res.status(400).json({ error: 'Not enough QUACK', required: cost, current: player.quack_balance });
            }
            updateQuery = 'UPDATE players SET quack_balance = quack_balance - $1, jeep_data = $2 WHERE telegram_id = $3 RETURNING quack_balance';
            updateParams = [cost, JSON.stringify(jeepData), telegramId];
        }
        else if (upgradeType === 'duck' && duckId && stat) {
            // Duck stat upgrade
            const duckData = player.duck_data || {};
            const duckStats = duckData[duckId] || { attitudeLevel: 1, outfitLevel: 1, drivingSkill: 1, luck: 1 };
            const currentLevel = duckStats[stat] || 1;
            if (currentLevel >= 10) {
                return res.status(400).json({ error: 'Already at max level' });
            }
            cost = getDuckUpgradeCost(currentLevel);
            newLevel = currentLevel + 1;
            duckStats[stat] = newLevel;
            duckData[duckId] = duckStats;
            if (player.quack_balance < cost) {
                return res.status(400).json({ error: 'Not enough QUACK', required: cost, current: player.quack_balance });
            }
            // If attitude was upgraded, also increase passive income
            let passiveUpdate = '';
            if (stat === 'attitudeLevel') {
                passiveUpdate = ', passive_income_rate = passive_income_rate + 10';
            }
            updateQuery = `UPDATE players SET quack_balance = quack_balance - $1, duck_data = $2${passiveUpdate} WHERE telegram_id = $3 RETURNING quack_balance, passive_income_rate`;
            updateParams = [cost, JSON.stringify(duckData), telegramId];
        }
        else {
            return res.status(400).json({ error: 'Invalid upgrade type or missing parameters' });
        }
        const updateResult = await (0, index_js_1.query)(updateQuery, updateParams);
        res.json({
            success: true,
            cost,
            newBalance: updateResult.rows[0].quack_balance,
            newLevel,
            passiveIncomeRate: updateResult.rows[0]?.passive_income_rate
        });
    }
    catch (error) {
        console.error('Upgrade error:', error);
        res.status(500).json({ error: 'Failed to process upgrade' });
    }
});
// GET /api/game/stats/:playerId - Get player game stats
router.get('/stats/:playerId', async (req, res) => {
    try {
        const { playerId } = req.params;
        const result = await (0, index_js_1.query)('SELECT quack_balance, total_earned, energy, max_energy, boost_multiplier FROM players WHERE telegram_id = $1', [playerId]);
        if (result.rows.length === 0) {
            return res.json({
                totalTaps: 0,
                quackEarned: 0,
                energy: 1000,
                maxEnergy: 1000,
                tapMultiplier: 1,
                rank: 'Bronze Duckling'
            });
        }
        const player = result.rows[0];
        // Calculate rank based on total earned
        let rank = 'Bronze Duckling';
        if (player.total_earned >= 1000000)
            rank = 'Diamond Duck';
        else if (player.total_earned >= 500000)
            rank = 'Platinum Duck';
        else if (player.total_earned >= 100000)
            rank = 'Gold Duck';
        else if (player.total_earned >= 10000)
            rank = 'Silver Duck';
        res.json({
            totalTaps: player.total_earned, // Using total_earned as tap proxy
            quackEarned: player.quack_balance,
            energy: player.energy,
            maxEnergy: player.max_energy,
            tapMultiplier: player.boost_multiplier || 1,
            rank
        });
    }
    catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});
// POST /api/game/claim-passive - Claim passive income
router.post('/claim-passive', async (req, res) => {
    try {
        const { playerId } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        const result = await (0, index_js_1.query)('SELECT passive_income_rate, last_passive_collection FROM players WHERE telegram_id = $1', [playerId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = result.rows[0];
        const now = Date.now();
        const lastClaim = new Date(player.last_passive_collection).getTime();
        const secondsElapsed = Math.floor((now - lastClaim) / 1000);
        const maxOfflineSeconds = 3 * 60 * 60; // 3 hours max
        const claimableSeconds = Math.min(secondsElapsed, maxOfflineSeconds);
        const passiveRate = player.passive_income_rate || 0;
        const passiveIncome = Math.floor(claimableSeconds * passiveRate / 3600); // Rate is per hour
        if (passiveIncome <= 0) {
            return res.json({
                success: true,
                claimed: 0,
                message: 'No passive income to claim yet'
            });
        }
        const updateResult = await (0, index_js_1.query)(`UPDATE players 
       SET quack_balance = quack_balance + $1,
           total_earned = total_earned + $1,
           last_passive_collection = NOW()
       WHERE telegram_id = $2
       RETURNING quack_balance`, [passiveIncome, playerId]);
        res.json({
            success: true,
            claimed: passiveIncome,
            totalQuack: updateResult.rows[0].quack_balance,
            offlineSeconds: claimableSeconds,
            passiveRate
        });
    }
    catch (error) {
        console.error('Passive claim error:', error);
        res.status(500).json({ error: 'Failed to claim passive income' });
    }
});
exports.default = router;
//# sourceMappingURL=game.js.map