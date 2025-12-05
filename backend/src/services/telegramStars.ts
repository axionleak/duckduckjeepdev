// Telegram Stars Service for Instant Payouts
// Uses Telegram Bot API to send gifts/rewards to users

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

interface StarBalance {
  amount: number;
  nanostar_amount?: number;
}

interface SendGiftResult {
  success: boolean;
  error?: string;
}

interface TelegramResponse {
  ok: boolean;
  result?: any;
  description?: string;
}

class TelegramStarsService {
  // Get bot's current Star balance
  async getStarBalance(): Promise<StarBalance | null> {
    try {
      const response = await fetch(`${TELEGRAM_API}/getMyStarBalance`);
      const data = await response.json() as TelegramResponse;
      
      if (data.ok) {
        return data.result as StarBalance;
      }
      console.error('Failed to get star balance:', data);
      return null;
    } catch (error) {
      console.error('Error getting star balance:', error);
      return null;
    }
  }

  // Send a gift to a user (uses bot's Star balance)
  // Available gifts can be fetched with getAvailableGifts
  async sendGift(
    userId: number | string,
    giftId: string,
    text?: string
  ): Promise<SendGiftResult> {
    try {
      const body: any = {
        user_id: userId,
        gift_id: giftId,
      };
      
      if (text) {
        body.text = text;
      }

      const response = await fetch(`${TELEGRAM_API}/sendGift`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      
      const data = await response.json() as TelegramResponse;
      
      if (data.ok) {
        return { success: true };
      }
      
      return { success: false, error: data.description || 'Failed to send gift' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Get available gifts that can be sent
  async getAvailableGifts(): Promise<any[]> {
    try {
      const response = await fetch(`${TELEGRAM_API}/getAvailableGifts`);
      const data = await response.json() as TelegramResponse;
      
      if (data.ok) {
        return data.result?.gifts || [];
      }
      return [];
    } catch (error) {
      console.error('Error getting available gifts:', error);
      return [];
    }
  }

  // Gift a Telegram Premium subscription to a user
  async giftPremium(
    userId: number | string,
    months: 3 | 6 | 12,
    text?: string
  ): Promise<SendGiftResult> {
    // Star costs: 3 months = 1000, 6 months = 1500, 12 months = 2500
    const starCosts = { 3: 1000, 6: 1500, 12: 2500 };
    const starCount = starCosts[months];

    try {
      const body: any = {
        user_id: userId,
        month_count: months,
        star_count: starCount,
      };
      
      if (text) {
        body.text = text;
      }

      const response = await fetch(`${TELEGRAM_API}/giftPremiumSubscription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      
      const data = await response.json() as TelegramResponse;
      
      if (data.ok) {
        return { success: true };
      }
      
      return { success: false, error: data.description || 'Failed to gift premium' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Send a message with payment invoice (user can claim Stars)
  async sendStarsInvoice(
    chatId: number | string,
    title: string,
    description: string,
    starAmount: number,
    payload: string
  ): Promise<SendGiftResult> {
    try {
      const response = await fetch(`${TELEGRAM_API}/sendInvoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          title,
          description,
          payload,
          currency: 'XTR', // Telegram Stars
          prices: [{ label: title, amount: starAmount }],
          provider_token: '', // Empty for Stars payments
        }),
      });
      
      const data = await response.json() as TelegramResponse;
      
      if (data.ok) {
        return { success: true };
      }
      
      return { success: false, error: data.description || 'Failed to send invoice' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Refund Stars to a user (if they previously paid)
  async refundStars(
    userId: number | string,
    telegramPaymentChargeId: string
  ): Promise<SendGiftResult> {
    try {
      const response = await fetch(`${TELEGRAM_API}/refundStarPayment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          telegram_payment_charge_id: telegramPaymentChargeId,
        }),
      });
      
      const data = await response.json() as TelegramResponse;
      
      if (data.ok) {
        return { success: true };
      }
      
      return { success: false, error: data.description || 'Failed to refund' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Check if payouts are enabled (bot has Stars)
  async isPayoutEnabled(): Promise<boolean> {
    const balance = await this.getStarBalance();
    return balance !== null && balance.amount > 0;
  }

  // Send notification message to user about their winnings
  async sendWinnerNotification(
    userId: number | string,
    amount: number,
    source: 'lottery' | 'instant_payout'
  ): Promise<boolean> {
    try {
      const emoji = source === 'lottery' ? '🎰' : '💰';
      const sourceText = source === 'lottery' ? 'the Lottery' : 'Instant TON Payout';
      
      const message = `
${emoji} *Congratulations!*

You won *${amount} Stars* from ${sourceText}!

Your winnings have been added to your account. Keep playing to win more!

🦆 _Duck Duck Jeep_
      `.trim();

      const response = await fetch(`${TELEGRAM_API}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: userId,
          text: message,
          parse_mode: 'Markdown',
        }),
      });
      
      const data = await response.json() as TelegramResponse;
      return data.ok;
    } catch (error) {
      console.error('Error sending winner notification:', error);
      return false;
    }
  }
}

export const telegramStars = new TelegramStarsService();
export default telegramStars;
