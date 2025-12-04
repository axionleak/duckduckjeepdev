"use strict";
// Duck Duck Jeep - Player Store (Shared State)
// This provides a central store for player data that can be accessed by both routes and bot
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPlayerByTelegramId = getPlayerByTelegramId;
exports.getPlayer = getPlayer;
exports.getOrCreatePlayer = getOrCreatePlayer;
exports.updatePlayer = updatePlayer;
exports.addCoins = addCoins;
exports.activateBoost = activateBoost;
exports.activatePremium = activatePremium;
exports.refreshPlayerStatus = refreshPlayerStatus;
exports.getAllPlayers = getAllPlayers;
exports.getPlayerCount = getPlayerCount;
const uuid_1 = require("uuid");
// In-memory storage (replace with database in production)
const players = new Map();
// Get player by Telegram ID
function getPlayerByTelegramId(telegramId) {
    const playerId = `player_${telegramId}`;
    return players.get(playerId);
}
// Get player by player ID
function getPlayer(playerId) {
    return players.get(playerId);
}
// Create or get player
function getOrCreatePlayer(telegramId, username, referralCode) {
    const playerId = `player_${telegramId}`;
    let player = players.get(playerId);
    if (!player) {
        player = {
            id: playerId,
            telegramId: String(telegramId),
            username: username || `Player${telegramId}`,
            quackBalance: 100,
            totalEarned: 100,
            totalSpentStars: 0,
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
            premium: {
                active: false,
                expiresAt: null,
                isLifetime: false,
            },
            boost: {
                active: false,
                multiplier: 1,
                expiresAt: null,
            },
            purchases: [],
        };
        players.set(playerId, player);
        // Handle referral bonus
        if (referralCode) {
            const referrer = Array.from(players.values()).find(p => p.referralCode === referralCode);
            if (referrer) {
                referrer.referralCount += 1;
                referrer.quackBalance += 500;
                referrer.referralEarnings += 500;
                player.quackBalance += 500;
                player.totalEarned += 500;
            }
        }
        console.log(`🦆 New player created: ${player.username} (${telegramId})`);
    }
    return player;
}
// Update player
function updatePlayer(playerId, updates) {
    const player = players.get(playerId);
    if (player) {
        Object.assign(player, updates);
        players.set(playerId, player);
    }
    return player;
}
// Add coins to player
function addCoins(telegramId, amount, starsSpent, paymentId) {
    const player = getOrCreatePlayer(telegramId);
    player.quackBalance += amount;
    player.totalEarned += amount;
    player.totalSpentStars += starsSpent;
    player.purchases.push({
        itemId: `coins_${amount}`,
        starsSpent,
        timestamp: Date.now(),
        telegramPaymentId: paymentId,
    });
    console.log(`💰 Added ${amount} coins to player ${telegramId}. New balance: ${player.quackBalance}`);
    return player;
}
// Activate boost for player
function activateBoost(telegramId, multiplier, durationMs, starsSpent, paymentId) {
    const player = getOrCreatePlayer(telegramId);
    player.boost = {
        active: true,
        multiplier,
        expiresAt: Date.now() + durationMs,
    };
    player.totalSpentStars += starsSpent;
    player.purchases.push({
        itemId: `boost_${multiplier}x`,
        starsSpent,
        timestamp: Date.now(),
        telegramPaymentId: paymentId,
    });
    console.log(`⚡ Activated ${multiplier}x boost for player ${telegramId} until ${new Date(player.boost.expiresAt).toISOString()}`);
    return player;
}
// Activate premium for player
function activatePremium(telegramId, days, starsSpent, paymentId) {
    const player = getOrCreatePlayer(telegramId);
    const isLifetime = days >= 36500;
    player.premium = {
        active: true,
        expiresAt: isLifetime ? null : Date.now() + days * 24 * 60 * 60 * 1000,
        isLifetime,
    };
    player.totalSpentStars += starsSpent;
    player.purchases.push({
        itemId: isLifetime ? 'premium_lifetime' : `premium_${days}d`,
        starsSpent,
        timestamp: Date.now(),
        telegramPaymentId: paymentId,
    });
    console.log(`⭐ Activated premium for player ${telegramId}${isLifetime ? ' (LIFETIME)' : ` for ${days} days`}`);
    return player;
}
// Check and update boost/premium status
function refreshPlayerStatus(player) {
    const now = Date.now();
    // Check boost expiry
    if (player.boost.active && player.boost.expiresAt && now > player.boost.expiresAt) {
        player.boost = { active: false, multiplier: 1, expiresAt: null };
        console.log(`⚡ Boost expired for player ${player.telegramId}`);
    }
    // Check premium expiry (unless lifetime)
    if (player.premium.active && !player.premium.isLifetime && player.premium.expiresAt && now > player.premium.expiresAt) {
        player.premium = { active: false, expiresAt: null, isLifetime: false };
        console.log(`⭐ Premium expired for player ${player.telegramId}`);
    }
}
// Get all players (for leaderboard etc)
function getAllPlayers() {
    return Array.from(players.values());
}
// Get player count
function getPlayerCount() {
    return players.size;
}
exports.default = {
    getPlayerByTelegramId,
    getPlayer,
    getOrCreatePlayer,
    updatePlayer,
    addCoins,
    activateBoost,
    activatePremium,
    refreshPlayerStatus,
    getAllPlayers,
    getPlayerCount,
};
//# sourceMappingURL=playerStore.js.map