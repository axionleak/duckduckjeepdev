"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
// In-memory store (replace with database in production)
const gameSessions = new Map();
// POST /api/game/tap - Process a tap action
router.post('/tap', (req, res) => {
    try {
        const { playerId, tapCount = 1 } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        // Get or create session
        let session = gameSessions.get(playerId);
        if (!session) {
            session = {
                playerId,
                totalTaps: 0,
                quackEarned: 0,
                lastTap: Date.now(),
                energy: 1000,
                maxEnergy: 1000,
                tapMultiplier: 1
            };
            gameSessions.set(playerId, session);
        }
        // Check energy
        if (session.energy < tapCount) {
            return res.status(400).json({
                error: 'Not enough energy',
                currentEnergy: session.energy
            });
        }
        // Calculate earnings (base + multiplier)
        const baseEarning = 1;
        const earned = baseEarning * tapCount * session.tapMultiplier;
        // Update session
        session.totalTaps += tapCount;
        session.quackEarned += earned;
        session.energy -= tapCount;
        session.lastTap = Date.now();
        res.json({
            success: true,
            earned,
            totalQuack: session.quackEarned,
            energy: session.energy,
            totalTaps: session.totalTaps
        });
    }
    catch (error) {
        console.error('Tap error:', error);
        res.status(500).json({ error: 'Failed to process tap' });
    }
});
// GET /api/game/energy/:playerId - Get current energy
router.get('/energy/:playerId', (req, res) => {
    try {
        const { playerId } = req.params;
        const session = gameSessions.get(playerId);
        if (!session) {
            return res.json({
                energy: 1000,
                maxEnergy: 1000,
                lastRegenTime: Date.now()
            });
        }
        // Calculate regenerated energy
        const now = Date.now();
        const timeSinceLastTap = now - session.lastTap;
        const regenRate = 1; // 1 energy per second
        const regenerated = Math.floor(timeSinceLastTap / 1000) * regenRate;
        session.energy = Math.min(session.maxEnergy, session.energy + regenerated);
        session.lastTap = now;
        res.json({
            energy: session.energy,
            maxEnergy: session.maxEnergy,
            lastRegenTime: now
        });
    }
    catch (error) {
        console.error('Energy check error:', error);
        res.status(500).json({ error: 'Failed to get energy' });
    }
});
// POST /api/game/upgrade - Purchase an upgrade
router.post('/upgrade', (req, res) => {
    try {
        const { playerId, upgradeType, upgradeId } = req.body;
        if (!playerId || !upgradeType || !upgradeId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        // Upgrade costs (would come from database)
        const upgradeCosts = {
            engine: { level1: 100, level2: 500, level3: 2000, level4: 10000, level5: 50000 },
            tires: { level1: 80, level2: 400, level3: 1600, level4: 8000, level5: 40000 },
            suspension: { level1: 120, level2: 600, level3: 2400, level4: 12000, level5: 60000 },
            energy: { boost1: 200, boost2: 1000, boost3: 5000 }
        };
        const cost = upgradeCosts[upgradeType]?.[upgradeId];
        if (!cost) {
            return res.status(400).json({ error: 'Invalid upgrade' });
        }
        let session = gameSessions.get(playerId);
        if (!session || session.quackEarned < cost) {
            return res.status(400).json({
                error: 'Not enough $QUACK',
                required: cost,
                current: session?.quackEarned || 0
            });
        }
        // Deduct cost
        session.quackEarned -= cost;
        // Apply upgrade effects
        if (upgradeType === 'engine') {
            session.tapMultiplier += 0.5;
        }
        else if (upgradeType === 'energy') {
            session.maxEnergy += 200;
            session.energy = session.maxEnergy;
        }
        res.json({
            success: true,
            upgradeType,
            upgradeId,
            cost,
            remainingQuack: session.quackEarned,
            newStats: {
                tapMultiplier: session.tapMultiplier,
                maxEnergy: session.maxEnergy
            }
        });
    }
    catch (error) {
        console.error('Upgrade error:', error);
        res.status(500).json({ error: 'Failed to process upgrade' });
    }
});
// GET /api/game/stats/:playerId - Get player game stats
router.get('/stats/:playerId', (req, res) => {
    try {
        const { playerId } = req.params;
        const session = gameSessions.get(playerId);
        if (!session) {
            return res.json({
                totalTaps: 0,
                quackEarned: 0,
                energy: 1000,
                maxEnergy: 1000,
                tapMultiplier: 1,
                rank: 'Bronze Duckling'
            });
        }
        // Calculate rank based on total taps
        let rank = 'Bronze Duckling';
        if (session.totalTaps >= 1000000)
            rank = 'Diamond Duck';
        else if (session.totalTaps >= 500000)
            rank = 'Platinum Duck';
        else if (session.totalTaps >= 100000)
            rank = 'Gold Duck';
        else if (session.totalTaps >= 10000)
            rank = 'Silver Duck';
        res.json({
            totalTaps: session.totalTaps,
            quackEarned: session.quackEarned,
            energy: session.energy,
            maxEnergy: session.maxEnergy,
            tapMultiplier: session.tapMultiplier,
            rank
        });
    }
    catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});
// POST /api/game/claim-passive - Claim passive income
router.post('/claim-passive', (req, res) => {
    try {
        const { playerId } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        let session = gameSessions.get(playerId);
        if (!session) {
            session = {
                playerId,
                totalTaps: 0,
                quackEarned: 0,
                lastTap: Date.now(),
                lastPassiveClaim: Date.now(),
                energy: 1000,
                maxEnergy: 1000,
                tapMultiplier: 1,
                passiveRate: 0.1 // QUACK per second
            };
            gameSessions.set(playerId, session);
        }
        const now = Date.now();
        const lastClaim = session.lastPassiveClaim || now;
        const secondsElapsed = Math.floor((now - lastClaim) / 1000);
        const maxOfflineSeconds = 3 * 60 * 60; // 3 hours max
        const claimableSeconds = Math.min(secondsElapsed, maxOfflineSeconds);
        const passiveIncome = claimableSeconds * (session.passiveRate || 0.1);
        session.quackEarned += passiveIncome;
        session.lastPassiveClaim = now;
        res.json({
            success: true,
            claimed: passiveIncome,
            totalQuack: session.quackEarned,
            offlineSeconds: claimableSeconds,
            passiveRate: session.passiveRate
        });
    }
    catch (error) {
        console.error('Passive claim error:', error);
        res.status(500).json({ error: 'Failed to claim passive income' });
    }
});
exports.default = router;
//# sourceMappingURL=game.js.map