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
    starsToTon(stars: number): number;
    sendTon(toAddress: string, amountTon: number, comment?: string): Promise<TransferResult>;
    sendLotteryWinnings(toAddress: string, starsAmount: number, roundId: number): Promise<TransferResult>;
    isEnabled(): boolean;
}
export declare const tonWallet: TonWalletService;
export declare const isInstantPayoutEnabled: () => boolean;
export default tonWallet;
//# sourceMappingURL=tonWallet.d.ts.map