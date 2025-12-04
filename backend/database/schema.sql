-- Duck Duck Jeep - Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Players table
CREATE TABLE players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    telegram_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(64),
    quack_balance DECIMAL(20, 2) DEFAULT 100,
    total_earned DECIMAL(20, 2) DEFAULT 100,
    energy INTEGER DEFAULT 1000,
    max_energy INTEGER DEFAULT 1000,
    energy_regen_rate DECIMAL(10, 4) DEFAULT 1.0,
    last_energy_update TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    passive_income_rate DECIMAL(10, 4) DEFAULT 0,
    last_passive_collection TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    total_taps BIGINT DEFAULT 0,
    selected_duck_id VARCHAR(32) DEFAULT 'snowbird',
    selected_jeep_id VARCHAR(32) DEFAULT 'starter',
    selected_track_id VARCHAR(32) DEFAULT 'moab',
    referral_code VARCHAR(16) UNIQUE NOT NULL,
    referred_by UUID REFERENCES players(id),
    referral_count INTEGER DEFAULT 0,
    referral_earnings DECIMAL(20, 2) DEFAULT 0,
    wallet_address VARCHAR(128),
    is_premium BOOLEAN DEFAULT FALSE,
    rank VARCHAR(32) DEFAULT 'Bronze Duckling',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT positive_balance CHECK (quack_balance >= 0)
);

-- Player upgrades/inventory
CREATE TABLE player_upgrades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    upgrade_type VARCHAR(32) NOT NULL,
    upgrade_id VARCHAR(32) NOT NULL,
    level INTEGER DEFAULT 1,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(player_id, upgrade_type, upgrade_id)
);

-- Player owned ducks
CREATE TABLE player_ducks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    duck_id VARCHAR(32) NOT NULL,
    is_nft BOOLEAN DEFAULT FALSE,
    nft_address VARCHAR(128),
    unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(player_id, duck_id)
);

-- Player jeep configuration
CREATE TABLE player_jeeps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    jeep_id VARCHAR(32) NOT NULL,
    engine_level INTEGER DEFAULT 1,
    suspension_level INTEGER DEFAULT 1,
    tires_level INTEGER DEFAULT 1,
    armor_level INTEGER DEFAULT 1,
    has_lift_kit BOOLEAN DEFAULT FALSE,
    has_winch BOOLEAN DEFAULT FALSE,
    has_light_bar BOOLEAN DEFAULT FALSE,
    is_nft BOOLEAN DEFAULT FALSE,
    nft_address VARCHAR(128),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(player_id, jeep_id)
);

-- Player track progress
CREATE TABLE player_tracks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    track_id VARCHAR(32) NOT NULL,
    is_unlocked BOOLEAN DEFAULT FALSE,
    best_time DECIMAL(10, 3),
    total_runs INTEGER DEFAULT 0,
    total_quack_earned DECIMAL(20, 2) DEFAULT 0,
    unlocked_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(player_id, track_id)
);

-- Transaction history
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    type VARCHAR(32) NOT NULL,
    amount DECIMAL(20, 2) NOT NULL,
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily rewards tracking
CREATE TABLE daily_rewards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    day_streak INTEGER DEFAULT 1,
    last_claim_date DATE NOT NULL,
    total_claimed DECIMAL(20, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(player_id, last_claim_date)
);

-- Referral bonuses tracking
CREATE TABLE referral_bonuses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    referrer_id UUID REFERENCES players(id) ON DELETE CASCADE,
    referee_id UUID REFERENCES players(id) ON DELETE CASCADE,
    bonus_amount DECIMAL(20, 2) NOT NULL,
    bonus_type VARCHAR(32) DEFAULT 'signup',
    claimed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Game sessions (for anti-cheat and analytics)
CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    session_end TIMESTAMP WITH TIME ZONE,
    taps_in_session BIGINT DEFAULT 0,
    quack_earned DECIMAL(20, 2) DEFAULT 0,
    ip_address INET,
    user_agent TEXT
);

-- Leaderboard cache (updated periodically)
CREATE TABLE leaderboard_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE UNIQUE,
    username VARCHAR(64),
    total_quack DECIMAL(20, 2),
    total_taps BIGINT,
    rank VARCHAR(32),
    position INTEGER,
    duck_id VARCHAR(32),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_players_telegram_id ON players(telegram_id);
CREATE INDEX idx_players_referral_code ON players(referral_code);
CREATE INDEX idx_players_wallet ON players(wallet_address);
CREATE INDEX idx_players_rank ON players(rank);
CREATE INDEX idx_transactions_player ON transactions(player_id);
CREATE INDEX idx_transactions_created ON transactions(created_at DESC);
CREATE INDEX idx_leaderboard_position ON leaderboard_cache(position);
CREATE INDEX idx_leaderboard_quack ON leaderboard_cache(total_quack DESC);

-- Function to update last_active on any player action
CREATE OR REPLACE FUNCTION update_last_active()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE players SET last_active = NOW() WHERE id = NEW.player_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_player_activity_transactions
    AFTER INSERT ON transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_last_active();

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS VARCHAR(16) AS $$
DECLARE
    chars VARCHAR(32) := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    code VARCHAR(16);
    i INTEGER;
BEGIN
    code := 'DUCK';
    FOR i IN 1..6 LOOP
        code := code || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Insert default tracks
INSERT INTO player_tracks (player_id, track_id, is_unlocked)
SELECT p.id, 'moab', TRUE
FROM players p
ON CONFLICT DO NOTHING;
