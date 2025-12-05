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
    unlockedDucks: string[];
    unlockedTracks: string[];
    duckData: Record<string, any>;
    jeepData: Record<string, any>;
    referralCode: string;
    referredBy: string | null;
    referralCount: number;
    referralEarnings: number;
    createdAt: number;
    lastActive: number;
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
}
export declare function getPlayerByTelegramId(telegramId: string | number): Promise<Player | null>;
export declare function getPlayer(playerId: string): Promise<Player | null>;
export declare function getOrCreatePlayer(telegramId: string | number, username?: string, referralCode?: string): Promise<Player>;
export declare function addCoins(telegramId: string | number, amount: number, starsSpent: number, paymentId: string): Promise<Player | null>;
export declare function activateBoost(telegramId: string | number, multiplier: number, durationMs: number, starsSpent: number, paymentId: string): Promise<Player | null>;
export declare function activatePremium(telegramId: string | number, days: number, starsSpent: number, paymentId: string): Promise<Player | null>;
export declare function getAllPlayers(): Promise<Player[]>;
export declare function getPlayerCount(): Promise<number>;
declare const _default: {
    getPlayerByTelegramId: typeof getPlayerByTelegramId;
    getPlayer: typeof getPlayer;
    getOrCreatePlayer: typeof getOrCreatePlayer;
    addCoins: typeof addCoins;
    activateBoost: typeof activateBoost;
    activatePremium: typeof activatePremium;
    getAllPlayers: typeof getAllPlayers;
    getPlayerCount: typeof getPlayerCount;
};
export default _default;
//# sourceMappingURL=playerStore.d.ts.map