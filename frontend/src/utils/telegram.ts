// Duck Duck Jeep - Telegram Mini App Utilities

// Check if running in Telegram
export function isTelegramEnvironment(): boolean {
  return typeof window !== 'undefined' && 
    window.Telegram?.WebApp !== undefined;
}

// Get Telegram WebApp instance
function getWebApp() {
  if (isTelegramEnvironment()) {
    return window.Telegram?.WebApp;
  }
  return null;
}

// Initialize TMA
export async function initTelegramApp() {
  const webApp = getWebApp();
  if (!webApp) {
    console.warn('⚠️ Not running in Telegram environment');
    return false;
  }

  try {
    // Expand the app to full height
    webApp.expand();
    
    // Set header color
    webApp.setHeaderColor('#1f2937');
    
    // Set background color
    webApp.setBackgroundColor('#111827');
    
    // Enable closing confirmation
    webApp.enableClosingConfirmation();
    
    // Ready!
    webApp.ready();
    
    console.log('✅ Telegram Mini App initialized');
    return true;
  } catch (error) {
    console.warn('⚠️ TMA initialization error:', error);
    return false;
  }
}

// Get user info from Telegram
export function getTelegramUser() {
  const webApp = getWebApp();
  if (!webApp?.initDataUnsafe?.user) {
    return null;
  }

  const user = webApp.initDataUnsafe.user;
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    username: user.username,
    languageCode: user.language_code,
    isPremium: user.is_premium,
    photoUrl: user.photo_url,
  };
}

// Get referral code from start param
export function getReferralFromStart(): string | null {
  const webApp = getWebApp();
  const startParam = webApp?.initDataUnsafe?.start_param;
  if (startParam && startParam.startsWith('DUCK')) {
    return startParam;
  }
  return null;
}

// Haptic feedback
export function hapticFeedback(type: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light') {
  const webApp = getWebApp();
  webApp?.HapticFeedback?.impactOccurred(type);
}

// Notification haptic
export function hapticNotification(type: 'error' | 'success' | 'warning' = 'success') {
  const webApp = getWebApp();
  webApp?.HapticFeedback?.notificationOccurred(type);
}

// Selection haptic
export function hapticSelection() {
  const webApp = getWebApp();
  webApp?.HapticFeedback?.selectionChanged();
}

// Show popup
export function showPopup(
  title: string,
  message: string,
  buttons: Array<{ id: string; text: string; type?: string }>
): Promise<string> {
  return new Promise((resolve) => {
    const webApp = getWebApp();
    if (!webApp) {
      resolve('');
      return;
    }

    webApp.showPopup(
      { title, message, buttons: buttons as any },
      (buttonId: string) => resolve(buttonId || '')
    );
  });
}

// Show alert
export function showAlert(message: string): Promise<void> {
  return new Promise((resolve) => {
    const webApp = getWebApp();
    if (!webApp) {
      alert(message);
      resolve();
      return;
    }
    webApp.showAlert(message, () => resolve());
  });
}

// Show confirm
export function showConfirm(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const webApp = getWebApp();
    if (!webApp) {
      resolve(confirm(message));
      return;
    }
    webApp.showConfirm(message, (confirmed: boolean) => resolve(confirmed));
  });
}

// Share via Telegram
export function shareViaTelegram(url: string, text: string) {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const webApp = getWebApp();
  if (webApp) {
    webApp.openTelegramLink(shareUrl);
  } else {
    window.open(shareUrl, '_blank');
  }
}

// Open link
export function openLink(url: string) {
  const webApp = getWebApp();
  if (webApp) {
    webApp.openLink(url);
  } else {
    window.open(url, '_blank');
  }
}

// Open Telegram link
export function openTelegramLink(path: string) {
  const webApp = getWebApp();
  if (webApp) {
    webApp.openTelegramLink(`https://t.me/${path}`);
  } else {
    window.open(`https://t.me/${path}`, '_blank');
  }
}

// Close the Mini App
export function closeMiniApp() {
  const webApp = getWebApp();
  if (webApp) {
    webApp.close();
  } else {
    window.close();
  }
}

// Set main button
export function setMainButton(
  text: string,
  onClick: () => void,
  options?: {
    color?: string;
    textColor?: string;
    isActive?: boolean;
    isVisible?: boolean;
  }
) {
  const webApp = getWebApp();
  if (!webApp) return () => {};

  const mainButton = webApp.MainButton;
  mainButton.setText(text);
  if (options?.color) mainButton.color = options.color;
  if (options?.textColor) mainButton.textColor = options.textColor;
  mainButton.onClick(onClick);
  if (options?.isVisible !== false) mainButton.show();

  return () => {
    mainButton.offClick(onClick);
  };
}

// Hide main button
export function hideMainButton() {
  const webApp = getWebApp();
  webApp?.MainButton?.hide();
}

// Type declaration for Telegram WebApp
declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
        close: () => void;
        setHeaderColor: (color: string) => void;
        setBackgroundColor: (color: string) => void;
        enableClosingConfirmation: () => void;
        openLink: (url: string) => void;
        openTelegramLink: (url: string) => void;
        showPopup: (params: any, callback: (buttonId: string) => void) => void;
        showAlert: (message: string, callback: () => void) => void;
        showConfirm: (message: string, callback: (confirmed: boolean) => void) => void;
        openInvoice: (url: string, callback?: (status: string) => void) => void;
        initData?: string; // Raw initData string for auth
        initDataUnsafe?: {
          user?: {
            id: number;
            first_name: string;
            last_name?: string;
            username?: string;
            language_code?: string;
            is_premium?: boolean;
            photo_url?: string;
          };
          start_param?: string;
          auth_date?: number;
          hash?: string;
        };
        HapticFeedback?: {
          impactOccurred: (style: string) => void;
          notificationOccurred: (type: string) => void;
          selectionChanged: () => void;
        };
        MainButton: {
          text: string;
          color: string;
          textColor: string;
          setText: (text: string) => void;
          show: () => void;
          hide: () => void;
          onClick: (callback: () => void) => void;
          offClick: (callback: () => void) => void;
        };
      };
    };
  }
}

export default {
  isTelegramEnvironment,
  initTelegramApp,
  getTelegramUser,
  getReferralFromStart,
  hapticFeedback,
  hapticNotification,
  hapticSelection,
  showPopup,
  showAlert,
  showConfirm,
  shareViaTelegram,
  openLink,
  openTelegramLink,
  closeMiniApp,
  setMainButton,
  hideMainButton,
};
