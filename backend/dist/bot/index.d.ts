import { Bot } from 'grammy';
export declare const bot: Bot<import("grammy").Context, import("grammy").Api<import("grammy").RawApi>>;
export declare const botWebhook: (req: {
    body: import("@grammyjs/types").Update;
    header: (header: string) => string | undefined;
}, res: {
    end: (cb?: () => void) => /*elided*/ any;
    set: (field: string, value?: string | string[]) => /*elided*/ any;
    send: (json: string) => /*elided*/ any;
    status: (code: number) => /*elided*/ any;
}) => Promise<void>;
export declare function createInvoiceLink(itemId: string, userId: number): Promise<string | null>;
export declare function startPolling(): Promise<void>;
export default bot;
//# sourceMappingURL=index.d.ts.map