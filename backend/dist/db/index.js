"use strict";
// Duck Duck Jeep - Database Connection & Schema
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabase = initDatabase;
exports.query = query;
exports.getClient = getClient;
const pg_1 = __importDefault(require("pg"));
const { Pool } = pg_1.default;
// Database connection pool
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});
// Initialize database tables
async function initDatabase() {
    const client = await pool.connect();
    try {
        // Create players table
        await client.query(`
      CREATE TABLE IF NOT EXISTS players (
        id VARCHAR(50) PRIMARY KEY,
        telegram_id VARCHAR(50) UNIQUE NOT NULL,
        username VARCHAR(100),
        quack_balance BIGINT DEFAULT 100,
        total_earned BIGINT DEFAULT 100,
        total_spent_stars INT DEFAULT 0,
        energy INT DEFAULT 1000,
        max_energy INT DEFAULT 1000,
        energy_regen_rate FLOAT DEFAULT 1,
        last_energy_update BIGINT,
        passive_income_rate FLOAT DEFAULT 0,
        last_passive_collection BIGINT,
        selected_duck_id VARCHAR(50) DEFAULT 'snowbird',
        selected_jeep_id VARCHAR(50) DEFAULT 'starter',
        selected_track_id VARCHAR(50) DEFAULT 'moab',
        referral_code VARCHAR(20) UNIQUE,
        referred_by VARCHAR(20),
        referral_count INT DEFAULT 0,
        referral_earnings BIGINT DEFAULT 0,
        premium_active BOOLEAN DEFAULT false,
        premium_expires_at BIGINT,
        premium_is_lifetime BOOLEAN DEFAULT false,
        boost_active BOOLEAN DEFAULT false,
        boost_multiplier FLOAT DEFAULT 1,
        boost_expires_at BIGINT,
        created_at BIGINT,
        last_active BIGINT
      );
    `);
        // Create purchases table
        await client.query(`
      CREATE TABLE IF NOT EXISTS purchases (
        id SERIAL PRIMARY KEY,
        player_id VARCHAR(50) REFERENCES players(id),
        telegram_id VARCHAR(50) NOT NULL,
        item_id VARCHAR(50) NOT NULL,
        stars_spent INT NOT NULL,
        telegram_payment_id VARCHAR(100),
        created_at BIGINT NOT NULL
      );
    `);
        // Create index on telegram_id for faster lookups
        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_players_telegram_id ON players(telegram_id);
    `);
        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_purchases_player_id ON purchases(player_id);
    `);
        console.log('✅ Database tables initialized');
    }
    catch (error) {
        console.error('❌ Database initialization error:', error);
        throw error;
    }
    finally {
        client.release();
    }
}
// Query helper
async function query(text, params) {
    return pool.query(text, params);
}
// Get a client for transactions
async function getClient() {
    return pool.connect();
}
exports.default = pool;
//# sourceMappingURL=index.js.map