export interface Player {
    id: string;
    telegramId: string;
    username: string;
    quackBalance: number;
    totalEarned: number;
    totalSpentStars: number;
    energy: number;
    maxEnergy: number;
    energyRegenRate: number;
    lastEnergyUpdate: number;
    passiveIncomeRate: number;
    lastPassiveCollection: number;
    selectedDuckId: string;
    selectedJeepId: string;
    selectedTrackId: string;
    referralCode: string;
    referredBy: string | null;
    referralCount: number;
    referralEarnings: number;
    createdAt: number;
    lastActive: number;
    ducks: Record<string, any>;
    jeep: {
        engineLevel: number;
        suspensionLevel: number;
        tiresLevel: number;
        armorLevel: number;
        liftKit: boolean;
        winch: boolean;
        lightBar: boolean;
    };
    tracks: Record<string, any>;
    premium: {
        active: boolean;
        expiresAt: number | null;
        isLifetime: boolean;
    };
    boost: {
        active: boolean;
        multiplier: number;
        expiresAt: number | null;
    };
    purchases: Array<{
        itemId: string;
        starsSpent: number;
        timestamp: number;
        telegramPaymentId: string;
    }>;
}
export declare function getPlayerByTelegramId(telegramId: string | number): Player | undefined;
export declare function getPlayer(playerId: string): Player | undefined;
export declare function getOrCreatePlayer(telegramId: string | number, username?: string, referralCode?: string): Player;
export declare function updatePlayer(playerId: string, updates: Partial<Player>): Player | undefined;
export declare function addCoins(telegramId: string | number, amount: number, starsSpent: number, paymentId: string): Player | undefined;
export declare function activateBoost(telegramId: string | number, multiplier: number, durationMs: number, starsSpent: number, paymentId: string): Player | undefined;
export declare function activatePremium(telegramId: string | number, days: number, starsSpent: number, paymentId: string): Player | undefined;
export declare function refreshPlayerStatus(player: Player): void;
export declare function getAllPlayers(): Player[];
export declare function getPlayerCount(): number;
declare const _default: {
    getPlayerByTelegramId: typeof getPlayerByTelegramId;
    getPlayer: typeof getPlayer;
    getOrCreatePlayer: typeof getOrCreatePlayer;
    updatePlayer: typeof updatePlayer;
    addCoins: typeof addCoins;
    activateBoost: typeof activateBoost;
    activatePremium: typeof activatePremium;
    refreshPlayerStatus: typeof refreshPlayerStatus;
    getAllPlayers: typeof getAllPlayers;
    getPlayerCount: typeof getPlayerCount;
};
export default _default;
//# sourceMappingURL=playerStore.d.ts.map