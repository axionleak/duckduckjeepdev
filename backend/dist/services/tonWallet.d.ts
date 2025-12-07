declare const STAR_USD_VALUE = 0.02;
interface PriceCache {
    tonUsdPrice: number;
    fetchedAt: number;
    source: 'tonapi';
}
declare function fetchTonPrice(forceRefresh?: boolean): Promise<PriceCache | null>;
declare function starsToTonLive(stars: number, forPayout?: boolean): Promise<{
    tonAmount: number;
    tonAmountAfterFee: number;
    networkFee: number;
    usdValue: number;
    tonPrice: number;
    source: string;
} | null>;
interface WalletInfo {
    address: string;
    balance: string;
    balanceTon: number;
}
interface TransferResult {
    success: boolean;
    txHash?: string;
    amount?: string;
    toAddress?: string;
    error?: string;
}
declare class TonWalletService {
    private client;
    private wallet;
    private keyPair;
    private initialized;
    constructor();
    initialize(): Promise<boolean>;
    getBalance(): Promise<WalletInfo>;
    getWalletAddress(): Promise<string | null>;
    starsToTonWithPrice(stars: number): Promise<{
        tonAmount: number;
        tonAmountAfterFee: number;
        networkFee: number;
        usdValue: number;
        tonPrice: number;
        source: string;
    } | null>;
    starsToTonFreshForPayout(stars: number): Promise<{
        tonAmount: number;
        tonAmountAfterFee: number;
        networkFee: number;
        usdValue: number;
        tonPrice: number;
        source: string;
    } | null>;
    sendTon(toAddress: string, amountTon: number, comment?: string): Promise<TransferResult>;
    sendLotteryWinnings(toAddress: string, starsAmount: number, roundId: number): Promise<TransferResult>;
    isEnabled(): boolean;
}
export declare const tonWallet: TonWalletService;
export declare const isInstantPayoutEnabled: () => boolean;
export declare const getTonPrice: typeof fetchTonPrice;
export declare const convertStarsToTon: typeof starsToTonLive;
export { STAR_USD_VALUE };
export default tonWallet;
//# sourceMappingURL=tonWallet.d.ts.map