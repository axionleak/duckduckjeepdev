import pg from 'pg';
declare const pool: pg.Pool;
export declare function initDatabase(): Promise<void>;
export declare function query(text: string, params?: any[]): Promise<pg.QueryResult>;
export declare function getClient(): Promise<pg.PoolClient>;
export default pool;
//# sourceMappingURL=index.d.ts.map