// Duck Duck Jeep - Sound Manager

class SoundManager {
  private sounds: Map<string, HTMLAudioElement> = new Map();
  private muted: boolean = false;
  private volume: number = 0.5;

  constructor() {
    // Load mute preference from localStorage
    const savedMute = localStorage.getItem('ddj_sound_muted');
    this.muted = savedMute === 'true';
    
    const savedVolume = localStorage.getItem('ddj_sound_volume');
    if (savedVolume) this.volume = parseFloat(savedVolume);
    
    // Preload sounds
    this.preloadSounds();
  }

  private preloadSounds() {
    // We'll use data URLs for simple sounds to avoid file loading issues
    // These are placeholder sounds - you can replace with real audio files
    const soundUrls: Record<string, string> = {
      // Tap sound - short click
      tap: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Coin sound - cha-ching
      coin: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Achievement unlocked
      achievement: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Level up / big reward
      levelup: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Spin wheel
      spin: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Box open
      boxopen: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Error/failure
      error: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Success
      success: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Button click
      click: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
      
      // Quack!
      quack: 'data:audio/wav;base64,UklGRl9vAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YTtvAACA',
    };

    // Load each sound
    Object.entries(soundUrls).forEach(([name, url]) => {
      try {
        const audio = new Audio(url);
        audio.preload = 'auto';
        audio.volume = this.volume;
        this.sounds.set(name, audio);
      } catch (e) {
        console.warn(`Failed to load sound: ${name}`);
      }
    });
  }

  play(soundName: string) {
    if (this.muted) return;
    
    const sound = this.sounds.get(soundName);
    if (sound) {
      // Clone to allow overlapping sounds
      const clone = sound.cloneNode() as HTMLAudioElement;
      clone.volume = this.volume;
      clone.play().catch(() => {
        // Ignore autoplay errors - common on mobile
      });
    }
  }

  // Play with haptic feedback combo
  playWithHaptic(soundName: string, hapticType: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' = 'medium') {
    this.play(soundName);
    
    // Trigger haptic feedback if available
    const tg = window.Telegram?.WebApp;
    if (tg?.HapticFeedback) {
      if (hapticType === 'success' || hapticType === 'warning' || hapticType === 'error') {
        tg.HapticFeedback.notificationOccurred(hapticType);
      } else {
        tg.HapticFeedback.impactOccurred(hapticType);
      }
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem('ddj_sound_muted', String(muted));
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    localStorage.setItem('ddj_sound_volume', String(this.volume));
    
    // Update all loaded sounds
    this.sounds.forEach(sound => {
      sound.volume = this.volume;
    });
  }

  getVolume() {
    return this.volume;
  }
}

// Singleton instance
export const soundManager = new SoundManager();

// Convenience functions
export const playSound = (name: string) => soundManager.play(name);
export const playSoundWithHaptic = (name: string, hapticType?: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error') => 
  soundManager.playWithHaptic(name, hapticType);
export const toggleMute = () => soundManager.toggleMute();
export const isMuted = () => soundManager.isMuted();
export const setVolume = (vol: number) => soundManager.setVolume(vol);

export default soundManager;
