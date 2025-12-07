// Duck Duck Jeep - Centralized Game Configuration
// All business-critical values in one place, configurable via environment variables
// This prevents hardcoded values scattered across the codebase

// ============================================
// FINANCIAL CONFIGURATION
// ============================================

// Telegram Stars to USD rate (Telegram's official rate: 1 Star = $0.02)
export const STAR_USD_VALUE = parseFloat(process.env.STAR_USD_VALUE || '0.02');

// Telegram's cut from Stars purchases (they take ~30%, we receive ~70%)
// This is applied when calculating what we actually receive from player purchases
// Fragment.com withdrawal rate: ~$0.013-0.014 per Star = ~65-70% of face value
export const TELEGRAM_REVENUE_SHARE = parseFloat(process.env.TELEGRAM_REVENUE_SHARE || '0.70');

// NET value per Star after Telegram's cut (what we actually receive)
export const STAR_NET_USD_VALUE = STAR_USD_VALUE * TELEGRAM_REVENUE_SHARE;

// TON network transaction fee (deducted from winner's payout)
export const TON_NETWORK_FEE = parseFloat(process.env.TON_NETWORK_FEE || '0.01');

// Conservation fund percentage from all purchases (10%)
export const CONSERVATION_FUND_PERCENT = parseFloat(process.env.CONSERVATION_FUND_PCT || '0.10');

// ============================================
// PAYOUT SPLIT CONFIGURATION (50/30/20)
// ============================================

// Winner gets 50% of prize pool
export const WINNER_PERCENTAGE = parseInt(process.env.WINNER_PCT || '50', 10);

// Conservation fund gets 30% of prize pool
export const CONSERVATION_PERCENTAGE = parseInt(process.env.CONSERVATION_PCT || '30', 10);

// Business operations gets 20% of prize pool
export const BUSINESS_PERCENTAGE = parseInt(process.env.BUSINESS_PCT || '20', 10);

// Validate split adds up to 100%
if (WINNER_PERCENTAGE + CONSERVATION_PERCENTAGE + BUSINESS_PERCENTAGE !== 100) {
  console.error('⚠️ WARNING: Payout percentages do not add up to 100%!');
  console.error(`   Winner: ${WINNER_PERCENTAGE}%, Conservation: ${CONSERVATION_PERCENTAGE}%, Business: ${BUSINESS_PERCENTAGE}%`);
}

// ============================================
// LOTTERY (DUCK LOTTERY) CONFIGURATION
// ============================================

// Minimum players required to start lottery
export const LOTTERY_MIN_PLAYERS = parseInt(process.env.LOTTERY_MIN_PLAYERS || '50', 10);

// Cost per lottery entry in Telegram Stars
export const LOTTERY_ENTRY_COST_STARS = parseInt(process.env.LOTTERY_ENTRY_STARS || '10', 10);

// Percentage of players that must be ready to start countdown
export const LOTTERY_READY_THRESHOLD = parseInt(process.env.LOTTERY_READY_THRESHOLD || '80', 10);

// Countdown duration in seconds before lottery spin
export const LOTTERY_COUNTDOWN_SECONDS = parseInt(process.env.LOTTERY_COUNTDOWN_SECS || '60', 10);

// Minimum ready players (alternative to percentage)
export const LOTTERY_MIN_READY_PLAYERS = parseInt(process.env.LOTTERY_MIN_READY || '40', 10);

// ============================================
// TON RACING CONFIGURATION
// ============================================

// Minimum players to start a race
export const RACE_MIN_PLAYERS = parseInt(process.env.RACE_MIN_PLAYERS || '10', 10);

// Maximum players per race lobby
export const RACE_MAX_PLAYERS = parseInt(process.env.RACE_MAX_PLAYERS || '50', 10);

// Percentage of players that must be ready
export const RACE_READY_THRESHOLD = parseInt(process.env.RACE_READY_THRESHOLD || '80', 10);

// Countdown before race starts (seconds)
export const RACE_COUNTDOWN_SECONDS = parseInt(process.env.RACE_COUNTDOWN_SECS || '10', 10);

// Race duration in seconds
export const RACE_DURATION_SECONDS = parseInt(process.env.RACE_DURATION_SECS || '30', 10);

// Available entry fee tiers in TON
export const RACE_ENTRY_TIERS = (process.env.RACE_ENTRY_TIERS || '0.5,1,2,5')
  .split(',')
  .map(t => parseFloat(t.trim()));

// Join cooldown in milliseconds
export const RACE_JOIN_COOLDOWN_MS = parseInt(process.env.RACE_JOIN_COOLDOWN_MS || '5000', 10);

// ============================================
// ANTI-CHEAT CONFIGURATION (Racing)
// Keep these tight - harder for cheaters to exploit
// ============================================

// Minimum milliseconds between tap requests
export const TAP_COOLDOWN_MS = parseInt(process.env.TAP_COOLDOWN_MS || '50', 10);

// Maximum taps per second (humanly possible: ~10-12, allow buffer)
export const MAX_TAPS_PER_SECOND = parseInt(process.env.MAX_TAPS_PER_SECOND || '15', 10);

// Maximum total taps per race
export const MAX_TAPS_PER_RACE = parseInt(process.env.MAX_TAPS_PER_RACE || '500', 10);

// Maximum taps per single request
export const MAX_TAPS_PER_REQUEST = parseInt(process.env.MAX_TAPS_PER_REQUEST || '10', 10);

// ============================================
// MYSTERY BOX CONFIGURATION
// ============================================

// Every Nth box triggers conservation boost
export const MYSTERY_BOX_CONSERVATION_INTERVAL = parseInt(process.env.MYSTERY_BOX_CONSERVATION_INTERVAL || '100', 10);

// ============================================
// AD REWARDS CONFIGURATION
// ============================================

// QUACK rewards per ad type
export const AD_REWARDS = {
  video: parseInt(process.env.AD_REWARD_VIDEO || '500', 10),
  banner: parseInt(process.env.AD_REWARD_BANNER || '100', 10),
  interstitial: parseInt(process.env.AD_REWARD_INTERSTITIAL || '200', 10),
  rewarded_video: parseInt(process.env.AD_REWARD_REWARDED || '1000', 10),
};

// Maximum ads per user per day
export const MAX_DAILY_ADS = parseInt(process.env.MAX_DAILY_ADS || '20', 10);

// Percentage of ad revenue to conservation
export const AD_CONSERVATION_SHARE = parseFloat(process.env.AD_CONSERVATION_SHARE || '0.10');

// ============================================
// CONSERVATION FUND CONFIGURATION
// ============================================

// Goal amount in USD for first land purchase
export const CONSERVATION_GOAL_USD = parseInt(process.env.CONSERVATION_GOAL_USD || '1000000', 10);

// ============================================
// CONTACT & BRANDING
// ============================================

export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@ziatechs.com';
export const TELEGRAM_SUPPORT_USERNAME = process.env.TELEGRAM_SUPPORT_USERNAME || 'ziatechsllc';
export const BOT_USERNAME = process.env.BOT_USERNAME || 'duck_duck_jeep_bot';

// ============================================
// PAYOUT RETRY CONFIGURATION
// ============================================

// Maximum retries for price fetch
export const PRICE_FETCH_MAX_RETRIES = parseInt(process.env.PRICE_FETCH_MAX_RETRIES || '3', 10);

// Delay between price fetch retries (ms)
export const PRICE_FETCH_RETRY_DELAY_MS = parseInt(process.env.PRICE_FETCH_RETRY_DELAY_MS || '2000', 10);

// Price cache duration (ms)
export const PRICE_CACHE_DURATION_MS = parseInt(process.env.PRICE_CACHE_DURATION_MS || '60000', 10);

// Base retry delay for failed payouts (ms)
export const PAYOUT_BASE_RETRY_DELAY_MS = parseInt(process.env.PAYOUT_BASE_RETRY_DELAY_MS || '5000', 10);

// Maximum retry delay for failed payouts (ms)
export const PAYOUT_MAX_RETRY_DELAY_MS = parseInt(process.env.PAYOUT_MAX_RETRY_DELAY_MS || '300000', 10);

// ============================================
// EXPORT ALL CONFIG AS OBJECT (for logging/debugging)
// ============================================

export const GAME_CONFIG = {
  // Financial
  STAR_USD_VALUE,
  TELEGRAM_REVENUE_SHARE,
  STAR_NET_USD_VALUE,
  TON_NETWORK_FEE,
  CONSERVATION_FUND_PERCENT,
  
  // Payout Split
  WINNER_PERCENTAGE,
  CONSERVATION_PERCENTAGE,
  BUSINESS_PERCENTAGE,
  
  // Lottery
  LOTTERY_MIN_PLAYERS,
  LOTTERY_ENTRY_COST_STARS,
  LOTTERY_READY_THRESHOLD,
  LOTTERY_COUNTDOWN_SECONDS,
  LOTTERY_MIN_READY_PLAYERS,
  
  // Racing
  RACE_MIN_PLAYERS,
  RACE_MAX_PLAYERS,
  RACE_READY_THRESHOLD,
  RACE_COUNTDOWN_SECONDS,
  RACE_DURATION_SECONDS,
  RACE_ENTRY_TIERS,
  RACE_JOIN_COOLDOWN_MS,
  
  // Anti-cheat
  TAP_COOLDOWN_MS,
  MAX_TAPS_PER_SECOND,
  MAX_TAPS_PER_RACE,
  MAX_TAPS_PER_REQUEST,
  
  // Mystery Box
  MYSTERY_BOX_CONSERVATION_INTERVAL,
  
  // Ads
  AD_REWARDS,
  MAX_DAILY_ADS,
  AD_CONSERVATION_SHARE,
  
  // Conservation
  CONSERVATION_GOAL_USD,
  
  // Contact
  SUPPORT_EMAIL,
  TELEGRAM_SUPPORT_USERNAME,
  BOT_USERNAME,
  
  // Retry
  PRICE_FETCH_MAX_RETRIES,
  PRICE_FETCH_RETRY_DELAY_MS,
  PRICE_CACHE_DURATION_MS,
  PAYOUT_BASE_RETRY_DELAY_MS,
  PAYOUT_MAX_RETRY_DELAY_MS,
};

// Log config on startup (in development)
if (process.env.NODE_ENV !== 'production') {
  console.log('🎮 Game Config Loaded:', JSON.stringify(GAME_CONFIG, null, 2));
}

export default GAME_CONFIG;
