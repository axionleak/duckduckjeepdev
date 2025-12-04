declare const router: import("express-serve-static-core").Router;
export interface Task {
    id: string;
    type: 'daily' | 'social' | 'partner' | 'achievement' | 'referral';
    title: string;
    description: string;
    reward: number;
    rewardType: 'coins' | 'energy' | 'quack' | 'boost';
    icon: string;
    action: string;
    actionType: 'link' | 'telegram' | 'internal' | 'video';
    requirements?: {
        level?: number;
        referrals?: number;
        taps?: number;
    };
    expiresAt?: string;
    isCompleted?: boolean;
    progress?: number;
    maxProgress?: number;
}
export default router;
//# sourceMappingURL=tasks.d.ts.map