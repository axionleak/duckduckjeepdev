// Duck Duck Jeep - Telegram WebApp Authentication Middleware
// Validates initData from Telegram Mini Apps using HMAC-SHA256
// Docs: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface AuthenticatedRequest extends Request {
  telegramUser?: TelegramUser;
  telegramInitData?: string;
}

/**
 * Validate Telegram WebApp initData
 * Uses HMAC-SHA256 to verify the data was signed by Telegram
 */
function validateInitData(initData: string, botToken: string): { valid: boolean; user?: TelegramUser; error?: string } {
  try {
    if (!initData) {
      return { valid: false, error: 'No initData provided' };
    }

    // Parse the initData (URL-encoded key=value pairs)
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    
    if (!hash) {
      return { valid: false, error: 'No hash in initData' };
    }

    // Remove hash from params and sort alphabetically
    params.delete('hash');
    const dataCheckArray: string[] = [];
    params.forEach((value, key) => {
      dataCheckArray.push(`${key}=${value}`);
    });
    dataCheckArray.sort();
    const dataCheckString = dataCheckArray.join('\n');

    // Create secret key: HMAC-SHA256 of bot token with "WebAppData" as key
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();

    // Calculate expected hash
    const expectedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    // Compare hashes
    if (hash !== expectedHash) {
      return { valid: false, error: 'Invalid hash - data may be tampered' };
    }

    // Check auth_date is not too old (allow 24 hours for testing, reduce for production)
    const authDate = params.get('auth_date');
    if (authDate) {
      const authTimestamp = parseInt(authDate, 10) * 1000;
      const now = Date.now();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      if (now - authTimestamp > maxAge) {
        return { valid: false, error: 'initData expired' };
      }
    }

    // Parse user data
    const userJson = params.get('user');
    if (!userJson) {
      return { valid: false, error: 'No user data in initData' };
    }

    const user: TelegramUser = JSON.parse(decodeURIComponent(userJson));
    
    return { valid: true, user };
  } catch (error) {
    console.error('initData validation error:', error);
    return { valid: false, error: 'Validation failed' };
  }
}

/**
 * Middleware: Require valid Telegram authentication
 * Use this on sensitive endpoints (payments, race join, taps)
 */
export function requireTelegramAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Get initData from header or body
  const initData = req.headers['x-telegram-init-data'] as string || req.body?.initData;
  
  if (!initData) {
    // In development/testnet, allow requests without initData
    const isMainnet = process.env.TON_NETWORK === 'mainnet';
    if (!isMainnet) {
      console.log('⚠️ Testnet: Skipping Telegram auth validation');
      return next();
    }
    
    return res.status(401).json({ 
      error: 'Telegram authentication required',
      message: 'Please use this app through Telegram'
    });
  }

  const validation = validateInitData(initData, BOT_TOKEN);
  
  if (!validation.valid) {
    console.warn(`🚨 Invalid Telegram auth: ${validation.error}`);
    return res.status(401).json({ 
      error: 'Invalid Telegram authentication',
      message: validation.error
    });
  }

  // Attach user to request
  req.telegramUser = validation.user;
  req.telegramInitData = initData;
  
  // Verify telegramId in body matches authenticated user
  const bodyTelegramId = req.body?.telegramId;
  if (bodyTelegramId && String(bodyTelegramId) !== String(validation.user?.id)) {
    console.warn(`🚨 Telegram ID mismatch! Body: ${bodyTelegramId}, Auth: ${validation.user?.id}`);
    return res.status(403).json({ 
      error: 'Telegram ID mismatch',
      message: 'Request telegramId does not match authenticated user'
    });
  }

  next();
}

/**
 * Middleware: Optional Telegram authentication
 * Validates if present, but allows unauthenticated requests
 */
export function optionalTelegramAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const initData = req.headers['x-telegram-init-data'] as string || req.body?.initData;
  
  if (initData) {
    const validation = validateInitData(initData, BOT_TOKEN);
    if (validation.valid) {
      req.telegramUser = validation.user;
      req.telegramInitData = initData;
    }
  }
  
  next();
}

/**
 * Helper: Get authenticated telegramId from request
 * Prefers authenticated user, falls back to body param
 */
export function getTelegramId(req: AuthenticatedRequest): string | null {
  if (req.telegramUser?.id) {
    return String(req.telegramUser.id);
  }
  if (req.body?.telegramId) {
    return String(req.body.telegramId);
  }
  if (req.query?.telegramId) {
    return String(req.query.telegramId);
  }
  return null;
}

export default {
  requireTelegramAuth,
  optionalTelegramAuth,
  getTelegramId,
  validateInitData
};
