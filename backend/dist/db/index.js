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
        unlocked_ducks TEXT[] DEFAULT ARRAY['snowbird'],
        unlocked_tracks TEXT[] DEFAULT ARRAY['moab'],
        duck_data JSONB DEFAULT '{}',
        jeep_data JSONB DEFAULT '{"engineLevel":1,"suspensionLevel":1,"tiresLevel":1,"armorLevel":1}',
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
        // Add new columns if they don't exist (for existing databases)
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE players ADD COLUMN unlocked_ducks TEXT[] DEFAULT ARRAY['snowbird']; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN unlocked_tracks TEXT[] DEFAULT ARRAY['moab']; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN duck_data JSONB DEFAULT '{}'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN jeep_data JSONB DEFAULT '{"engineLevel":1,"suspensionLevel":1,"tiresLevel":1,"armorLevel":1}'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN is_telegram_premium BOOLEAN DEFAULT false; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Add unique constraint for race payouts to prevent double payouts
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN 
          ALTER TABLE ton_race_payouts ADD CONSTRAINT unique_race_payout UNIQUE (race_id, payout_type); 
        EXCEPTION 
          WHEN duplicate_table THEN NULL;
          WHEN duplicate_object THEN NULL;
        END;
      END $$;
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
        // Create tasks_completed table
        await client.query(`
      CREATE TABLE IF NOT EXISTS tasks_completed (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        task_id VARCHAR(50) NOT NULL,
        completed_at BIGINT NOT NULL,
        reward_claimed BIGINT DEFAULT 0,
        UNIQUE(telegram_id, task_id)
      );
    `);
        // Create daily_task_progress table
        await client.query(`
      CREATE TABLE IF NOT EXISTS daily_task_progress (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        task_id VARCHAR(50) NOT NULL,
        progress INT DEFAULT 0,
        target INT NOT NULL,
        date DATE NOT NULL,
        completed BOOLEAN DEFAULT false,
        UNIQUE(telegram_id, task_id, date)
      );
    `);
        // Create airdrop_claims table
        await client.query(`
      CREATE TABLE IF NOT EXISTS airdrop_claims (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        phase VARCHAR(20) NOT NULL,
        amount BIGINT NOT NULL,
        wallet_address VARCHAR(100),
        claimed_at BIGINT NOT NULL,
        tx_hash VARCHAR(100),
        UNIQUE(telegram_id, phase)
      );
    `);
        // Add wallet_address column if it doesn't exist
        await client.query(`
      ALTER TABLE airdrop_claims ADD COLUMN IF NOT EXISTS wallet_address VARCHAR(100);
    `);
        // Create airdrop_eligibility table
        await client.query(`
      CREATE TABLE IF NOT EXISTS airdrop_eligibility (
        telegram_id VARCHAR(50) PRIMARY KEY,
        total_tasks_completed INT DEFAULT 0,
        total_referrals INT DEFAULT 0,
        total_earned BIGINT DEFAULT 0,
        tier VARCHAR(20) DEFAULT 'bronze',
        estimated_tokens BIGINT DEFAULT 0,
        last_calculated BIGINT
      );
    `);
        // Create squads table
        await client.query(`
      CREATE TABLE IF NOT EXISTS squads (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        tag VARCHAR(10) NOT NULL UNIQUE,
        description TEXT,
        leader_id VARCHAR(50) NOT NULL,
        logo VARCHAR(10) DEFAULT '🦆',
        member_count INT DEFAULT 1,
        total_quack BIGINT DEFAULT 0,
        weekly_quack BIGINT DEFAULT 0,
        created_at BIGINT NOT NULL,
        is_public BOOLEAN DEFAULT true
      );
    `);
        // Create squad_members table
        await client.query(`
      CREATE TABLE IF NOT EXISTS squad_members (
        id SERIAL PRIMARY KEY,
        squad_id VARCHAR(50) REFERENCES squads(id) ON DELETE CASCADE,
        telegram_id VARCHAR(50) NOT NULL,
        role VARCHAR(20) DEFAULT 'member',
        contribution BIGINT DEFAULT 0,
        joined_at BIGINT NOT NULL,
        UNIQUE(telegram_id)
      );
    `);
        // Create squad_invites table
        await client.query(`
      CREATE TABLE IF NOT EXISTS squad_invites (
        id SERIAL PRIMARY KEY,
        squad_id VARCHAR(50) REFERENCES squads(id) ON DELETE CASCADE,
        invite_code VARCHAR(20) NOT NULL UNIQUE,
        created_by VARCHAR(50) NOT NULL,
        uses INT DEFAULT 0,
        max_uses INT DEFAULT 100,
        expires_at BIGINT,
        created_at BIGINT NOT NULL
      );
    `);
        // Create daily_streaks table
        await client.query(`
      CREATE TABLE IF NOT EXISTS daily_streaks (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) UNIQUE NOT NULL,
        streak_count INT DEFAULT 0,
        last_claim_date DATE,
        highest_streak INT DEFAULT 0,
        total_claims INT DEFAULT 0,
        created_at BIGINT
      );
    `);
        // Create race_results table
        await client.query(`
      CREATE TABLE IF NOT EXISTS race_results (
        id SERIAL PRIMARY KEY,
        race_id VARCHAR(50) NOT NULL,
        telegram_id VARCHAR(50) NOT NULL,
        track_id VARCHAR(50) NOT NULL,
        taps INT NOT NULL,
        position INT NOT NULL,
        prize_won BIGINT DEFAULT 0,
        race_duration INT NOT NULL,
        created_at BIGINT NOT NULL
      );
    `);
        // Create notifications_log table
        await client.query(`
      CREATE TABLE IF NOT EXISTS notifications_log (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        type VARCHAR(50) NOT NULL,
        sent_at BIGINT NOT NULL
      );
    `);
        // Create lottery_rounds table for group lottery
        await client.query(`
      CREATE TABLE IF NOT EXISTS lottery_rounds (
        id SERIAL PRIMARY KEY,
        total_entries INT DEFAULT 0,
        pool_amount BIGINT DEFAULT 0,
        status VARCHAR(20) DEFAULT 'active',
        ready_count INT DEFAULT 0,
        countdown_started_at BIGINT,
        winner_telegram_id VARCHAR(50),
        winner_amount BIGINT DEFAULT 0,
        house_amount BIGINT DEFAULT 0,
        created_at BIGINT NOT NULL,
        completed_at BIGINT
      );
    `);
        // Add ready columns if they don't exist
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE lottery_rounds ADD COLUMN ready_count INT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE lottery_rounds ADD COLUMN countdown_started_at BIGINT; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE lottery_entries ADD COLUMN is_ready BOOLEAN DEFAULT false; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Create lottery_entries table
        await client.query(`
      CREATE TABLE IF NOT EXISTS lottery_entries (
        id SERIAL PRIMARY KEY,
        round_id INT NOT NULL REFERENCES lottery_rounds(id),
        telegram_id VARCHAR(50) NOT NULL,
        entry_count INT DEFAULT 1,
        is_ready BOOLEAN DEFAULT false,
        created_at BIGINT NOT NULL,
        UNIQUE(round_id, telegram_id)
      );
    `);
        // Create spin_history table for lucky wheel (legacy, kept for history)
        await client.query(`
      CREATE TABLE IF NOT EXISTS spin_history (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        segment_id INT NOT NULL,
        reward_type VARCHAR(50) NOT NULL,
        reward_amount BIGINT DEFAULT 0,
        created_at BIGINT NOT NULL
      );
    `);
        // Create achievements table
        await client.query(`
      CREATE TABLE IF NOT EXISTS achievements (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        achievement_id VARCHAR(50) NOT NULL,
        unlocked_at BIGINT NOT NULL,
        UNIQUE(telegram_id, achievement_id)
      );
    `);
        // Create box_history table for mystery boxes
        await client.query(`
      CREATE TABLE IF NOT EXISTS box_history (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        box_type VARCHAR(50) NOT NULL,
        reward_type VARCHAR(50) NOT NULL,
        reward_value BIGINT DEFAULT 0,
        created_at BIGINT NOT NULL
      );
    `);
        // Create share_history table
        await client.query(`
      CREATE TABLE IF NOT EXISTS share_history (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        card_type VARCHAR(50) NOT NULL,
        created_at BIGINT NOT NULL
      );
    `);
        // Create share_conversions table
        await client.query(`
      CREATE TABLE IF NOT EXISTS share_conversions (
        id SERIAL PRIMARY KEY,
        referrer_id VARCHAR(50) NOT NULL,
        new_user_id VARCHAR(50) NOT NULL,
        source VARCHAR(50),
        created_at BIGINT NOT NULL,
        UNIQUE(referrer_id, new_user_id)
      );
    `);
        // Add new columns to players if they don't exist
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE players ADD COLUMN auto_tap_expires_at BIGINT; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN notification_settings JSONB DEFAULT '{}'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN last_free_spin BIGINT; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN extra_spins INT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN total_spins INT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN best_win BIGINT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN total_taps BIGINT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Create payout_pool table - tracks the 30% revenue pool
        await client.query(`
      CREATE TABLE IF NOT EXISTS payout_pool (
        id SERIAL PRIMARY KEY,
        balance_stars INT DEFAULT 0,
        total_contributed INT DEFAULT 0,
        total_distributed INT DEFAULT 0,
        last_payout_at BIGINT,
        created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
      );
    `);
        // Initialize payout_pool with a single row if empty
        await client.query(`
      INSERT INTO payout_pool (id, balance_stars, total_contributed, total_distributed, created_at)
      VALUES (1, 0, 0, 0, EXTRACT(EPOCH FROM NOW()) * 1000)
      ON CONFLICT (id) DO NOTHING;
    `);
        // Create payouts table - tracks individual payouts to users
        await client.query(`
      CREATE TABLE IF NOT EXISTS payouts (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        amount_stars INT NOT NULL,
        ton_amount DECIMAL(20, 9),
        ton_wallet_address VARCHAR(100),
        tx_hash VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending',
        payout_week DATE NOT NULL,
        eligibility_reason VARCHAR(100),
        batch_id INT,
        created_at BIGINT NOT NULL,
        processed_at BIGINT
      );
    `);
        // Create payout_batches table - for admin approval flow
        await client.query(`
      CREATE TABLE IF NOT EXISTS payout_batches (
        id SERIAL PRIMARY KEY,
        pool_balance INT NOT NULL,
        total_amount INT NOT NULL,
        recipient_count INT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        payout_week DATE NOT NULL,
        created_at BIGINT NOT NULL,
        expires_at BIGINT,
        approved_at BIGINT,
        rejected_at BIGINT,
        rejected_reason TEXT
      );
    `);
        // Add batch_id column to payouts if not exists
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE payouts ADD COLUMN batch_id INT; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE payouts ALTER COLUMN eligibility_reason TYPE VARCHAR(100); EXCEPTION WHEN others THEN NULL; END;
        BEGIN ALTER TABLE payouts ADD COLUMN payout_type VARCHAR(20) DEFAULT 'weekly'; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Create revenue_splits table - tracks revenue split on each purchase
        await client.query(`
      CREATE TABLE IF NOT EXISTS revenue_splits (
        id SERIAL PRIMARY KEY,
        purchase_id INT REFERENCES purchases(id),
        stars_total INT NOT NULL,
        business_share INT NOT NULL,
        payout_pool_share INT NOT NULL,
        reserve_share INT NOT NULL,
        created_at BIGINT NOT NULL
      );
    `);
        // Add TON wallet column to players if not exists
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE players ADD COLUMN ton_wallet_address VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN payout_eligible BOOLEAN DEFAULT true; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE players ADD COLUMN total_payouts_received INT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Create player_cosmetics table for Jeep visual upgrades
        await client.query(`
      CREATE TABLE IF NOT EXISTS player_cosmetics (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        cosmetic_id VARCHAR(50) NOT NULL,
        unlocked_at BIGINT NOT NULL,
        UNIQUE(telegram_id, cosmetic_id)
      );
    `);
        // Create conservation_fund table - 10% of all proceeds for ducks in need 🦆
        await client.query(`
      CREATE TABLE IF NOT EXISTS conservation_fund (
        id SERIAL PRIMARY KEY,
        total_stars INT DEFAULT 0,
        total_usd DECIMAL(12, 2) DEFAULT 0,
        last_updated BIGINT,
        created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
      );
    `);
        // Initialize conservation_fund with a single row if empty
        await client.query(`
      INSERT INTO conservation_fund (id, total_stars, total_usd, created_at)
      VALUES (1, 0, 0, EXTRACT(EPOCH FROM NOW()) * 1000)
      ON CONFLICT (id) DO NOTHING;
    `);
        // Create conservation_boost table - tracks 20% conservation periods
        await client.query(`
      CREATE TABLE IF NOT EXISTS conservation_boost (
        id SERIAL PRIMARY KEY,
        triggered_by VARCHAR(50) NOT NULL,
        box_number INT NOT NULL,
        boost_percentage INT DEFAULT 20,
        started_at BIGINT NOT NULL,
        expires_at BIGINT NOT NULL
      );
    `);
        // Create global_stats table for tracking global counts
        await client.query(`
      CREATE TABLE IF NOT EXISTS global_stats (
        id VARCHAR(50) PRIMARY KEY,
        value BIGINT DEFAULT 0,
        last_updated BIGINT
      );
    `);
        // Initialize global box count if not exists
        await client.query(`
      INSERT INTO global_stats (id, value, last_updated)
      VALUES ('total_boxes_opened', 0, EXTRACT(EPOCH FROM NOW()) * 1000)
      ON CONFLICT (id) DO NOTHING;
    `);
        // Create conservation_contributions table - tracks individual contributions
        await client.query(`
      CREATE TABLE IF NOT EXISTS conservation_contributions (
        id SERIAL PRIMARY KEY,
        purchase_id INT REFERENCES purchases(id),
        telegram_id VARCHAR(50) NOT NULL,
        stars_amount INT NOT NULL,
        usd_amount DECIMAL(10, 4) NOT NULL,
        created_at BIGINT NOT NULL
      );
    `);
        // Add conservation_share column to revenue_splits if not exists
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE revenue_splits ADD COLUMN conservation_share INT DEFAULT 0; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Create ton_races table - TON betting tap races 🏎️💰
        await client.query(`
      CREATE TABLE IF NOT EXISTS ton_races (
        id SERIAL PRIMARY KEY,
        entry_fee_ton DECIMAL(10, 4) NOT NULL,
        status VARCHAR(20) DEFAULT 'waiting',
        player_count INT DEFAULT 0,
        ready_count INT DEFAULT 0,
        pot_amount_ton DECIMAL(12, 4) DEFAULT 0,
        countdown_started_at BIGINT,
        race_started_at BIGINT,
        race_ended_at BIGINT,
        winner_telegram_id VARCHAR(50),
        winner_prize_ton DECIMAL(12, 4),
        conservation_amount_ton DECIMAL(12, 4),
        business_amount_ton DECIMAL(12, 4),
        created_at BIGINT NOT NULL
      );
    `);
        // Create ton_race_entries table - individual race entries
        await client.query(`
      CREATE TABLE IF NOT EXISTS ton_race_entries (
        id SERIAL PRIMARY KEY,
        race_id INT NOT NULL REFERENCES ton_races(id),
        telegram_id VARCHAR(50) NOT NULL,
        username VARCHAR(100),
        taps INT DEFAULT 0,
        is_ready BOOLEAN DEFAULT false,
        position INT,
        payment_verified BOOLEAN DEFAULT false,
        payment_tx_hash VARCHAR(100),
        mystery_box_won BOOLEAN DEFAULT false,
        prize_won_ton DECIMAL(12, 4) DEFAULT 0,
        joined_at BIGINT NOT NULL,
        UNIQUE(race_id, telegram_id)
      );
    `);
        // Create ton_race_payouts table - tracks payouts for winners
        await client.query(`
      CREATE TABLE IF NOT EXISTS ton_race_payouts (
        id SERIAL PRIMARY KEY,
        race_id INT NOT NULL REFERENCES ton_races(id),
        telegram_id VARCHAR(50) NOT NULL,
        amount_ton DECIMAL(12, 4) NOT NULL,
        payout_type VARCHAR(20) NOT NULL,
        tx_hash VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending',
        created_at BIGINT NOT NULL,
        completed_at BIGINT
      );
    `);
        // Create used_tx_hashes table - prevents transaction replay attacks
        await client.query(`
      CREATE TABLE IF NOT EXISTS used_tx_hashes (
        tx_hash VARCHAR(100) PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        entry_fee_ton DECIMAL(12, 4) NOT NULL,
        lobby_type VARCHAR(20),
        created_at BIGINT NOT NULL
      );
    `);
        // Create bot_verified_payments table - tracks payments verified by Telegram bot
        // This table records payments that were confirmed via the bot's successful_payment handler
        await client.query(`
      CREATE TABLE IF NOT EXISTS bot_verified_payments (
        id SERIAL PRIMARY KEY,
        telegram_payment_id VARCHAR(255) UNIQUE NOT NULL,
        telegram_id VARCHAR(50) NOT NULL,
        item_id VARCHAR(100) NOT NULL,
        stars_amount INT NOT NULL,
        credited BOOLEAN DEFAULT true,
        created_at BIGINT NOT NULL
      );
    `);
        // Create race_results_ton table - stores race results
        await client.query(`
      CREATE TABLE IF NOT EXISTS race_results_ton (
        id SERIAL PRIMARY KEY,
        race_id INT,
        telegram_id VARCHAR(50) NOT NULL,
        username VARCHAR(100),
        position INT NOT NULL,
        taps INT DEFAULT 0,
        prize_ton DECIMAL(12, 4) DEFAULT 0,
        mystery_box_awarded BOOLEAN DEFAULT false,
        created_at BIGINT NOT NULL
      );
    `);
        // Create mystery_box_rewards table - tracks mystery boxes from various sources
        await client.query(`
      CREATE TABLE IF NOT EXISTS mystery_box_rewards (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        source VARCHAR(50) NOT NULL,
        source_id VARCHAR(100),
        box_type VARCHAR(50) DEFAULT 'standard',
        created_at BIGINT NOT NULL,
        claimed BOOLEAN DEFAULT false,
        claimed_at BIGINT
      );
    `);
        // Create indexes
        await client.query(`CREATE INDEX IF NOT EXISTS idx_tasks_telegram ON tasks_completed(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_daily_tasks_telegram ON daily_task_progress(telegram_id, date);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_squad_members_squad ON squad_members(squad_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_squad_members_telegram ON squad_members(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_daily_streaks_telegram ON daily_streaks(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_race_results_telegram ON race_results(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_race_results_race ON race_results(race_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_log_telegram ON notifications_log(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_spin_history_telegram ON spin_history(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_achievements_telegram ON achievements(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_box_history_telegram ON box_history(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_share_history_telegram ON share_history(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_payouts_telegram ON payouts(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_payouts_week ON payouts(payout_week);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_ton_races_status ON ton_races(status);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_ton_race_entries_race ON ton_race_entries(race_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_ton_race_entries_telegram ON ton_race_entries(telegram_id);`);
        // Create ad_views table - TON blockchain ad revenue tracking 📺💰
        await client.query(`
      CREATE TABLE IF NOT EXISTS ad_views (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(50) NOT NULL,
        ad_type VARCHAR(30) NOT NULL,
        ad_id VARCHAR(100),
        watch_duration INT DEFAULT 0,
        completed BOOLEAN DEFAULT false,
        quack_reward BIGINT DEFAULT 0,
        ton_reward DECIMAL(10, 6) DEFAULT 0,
        created_at BIGINT NOT NULL
      );
    `);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_ad_views_telegram ON ad_views(telegram_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_ad_views_created ON ad_views(created_at);`);
        // Add source column to conservation_contributions if not exists
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE conservation_contributions ADD COLUMN source VARCHAR(30) DEFAULT 'purchase'; EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
    `);
        // Add conservation payout tracking columns to ton_races
        await client.query(`
      DO $$ 
      BEGIN 
        BEGIN ALTER TABLE ton_races ADD COLUMN winner_payout_sent BOOLEAN DEFAULT false; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE ton_races ADD COLUMN winner_payout_tx VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE ton_races ADD COLUMN conservation_payout_sent BOOLEAN DEFAULT false; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE ton_races ADD COLUMN conservation_payout_tx VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
      END $$;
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