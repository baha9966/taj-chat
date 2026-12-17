export type SoundToneId = 'taj' | 'pulse' | 'chime' | 'soft' | 'melody';

export interface LocalSoundPreferences {
  tone: SoundToneId;
  sendSounds: boolean;
  vibration: boolean;
  inAppBanners: boolean;
  volume: number;
}

const SOUND_PREFS_KEY = 'tajchat_sound_prefs';

const DEFAULT_SOUND_PREFS: LocalSoundPreferences = {
  tone: 'taj',
  sendSounds: true,
  vibration: true,
  inAppBanners: true,
  volume: 0.78,
};

let sharedAudioCtx: AudioContext | null = null;
let unlockInitialized = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function initAudioUnlock(): void {
  if (typeof window === 'undefined' || unlockInitialized) return;
  unlockInitialized = true;

  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore autoplay gate errors
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
}

export function getSoundPrefs(): LocalSoundPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_SOUND_PREFS };
  try {
    const raw = window.localStorage.getItem(SOUND_PREFS_KEY);
    if (!raw) return { ...DEFAULT_SOUND_PREFS };
    const parsed = JSON.parse(raw) as Partial<LocalSoundPreferences>;
    const validTone: SoundToneId =
      parsed.tone === 'taj' ||
      parsed.tone === 'pulse' ||
      parsed.tone === 'chime' ||
      parsed.tone === 'soft' ||
      parsed.tone === 'melody'
        ? parsed.tone
        : DEFAULT_SOUND_PREFS.tone;
    return {
      tone: validTone,
      sendSounds: typeof parsed.sendSounds === 'boolean' ? parsed.sendSounds : DEFAULT_SOUND_PREFS.sendSounds,
      vibration: typeof parsed.vibration === 'boolean' ? parsed.vibration : DEFAULT_SOUND_PREFS.vibration,
      inAppBanners:
        typeof parsed.inAppBanners === 'boolean' ? parsed.inAppBanners : DEFAULT_SOUND_PREFS.inAppBanners,
      volume:
        typeof parsed.volume === 'number' && parsed.volume >= 0.1 && parsed.volume <= 1
          ? parsed.volume
          : DEFAULT_SOUND_PREFS.volume,
    };
  } catch {
    return { ...DEFAULT_SOUND_PREFS };
  }
}

export function saveSoundPrefs(patch: Partial<LocalSoundPreferences>): LocalSoundPreferences {
  const next = { ...getSoundPrefs(), ...patch };
  try {
    window.localStorage.setItem(SOUND_PREFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  endFreq?: number,
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (typeof endFreq === 'number') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0008, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, peakGain), now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playIncomingMessageSound(toneOverride?: SoundToneId, isActiveChat = false): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const prefs = getSoundPrefs();
    const vol = (isActiveChat ? 0.35 : 1) * prefs.volume;
    const tone = toneOverride ?? prefs.tone;

    if (isActiveChat) {
      // Gentle tactile pop for the open conversation
      scheduleTone(ctx, 560, 0, 0.09, 0.065 * vol, 'sine', 740);
      return;
    }

    switch (tone) {
      case 'pulse':
        scheduleTone(ctx, 523.25, 0, 0.11, 0.1 * vol, 'triangle', 659.25);
        scheduleTone(ctx, 783.99, 0.085, 0.16, 0.11 * vol, 'sine');
        break;
      case 'chime':
        scheduleTone(ctx, 880, 0, 0.28, 0.09 * vol, 'sine');
        scheduleTone(ctx, 1318.51, 0.04, 0.32, 0.055 * vol, 'sine');
        break;
      case 'soft':
        scheduleTone(ctx, 440, 0, 0.14, 0.065 * vol, 'sine', 520);
        scheduleTone(ctx, 659.25, 0.09, 0.18, 0.055 * vol, 'sine');
        break;
      case 'melody':
        scheduleTone(ctx, 523.25, 0, 0.12, 0.085 * vol, 'sine');
        scheduleTone(ctx, 659.25, 0.09, 0.12, 0.085 * vol, 'sine');
        scheduleTone(ctx, 783.99, 0.18, 0.22, 0.095 * vol, 'sine');
        break;
      case 'taj':
      default:
        // Warm Taj Chat harmonic chime (D5 -> A5 -> D6)
        scheduleTone(ctx, 587.33, 0, 0.14, 0.09 * vol, 'sine');
        scheduleTone(ctx, 880, 0.075, 0.2, 0.095 * vol, 'sine');
        scheduleTone(ctx, 1174.66, 0.14, 0.24, 0.045 * vol, 'sine');
        break;
    }
  } catch {
    // Ignore audio blocked state
  }
}

export function playOutgoingMessageSound(): void {
  try {
    const prefs = getSoundPrefs();
    if (!prefs.sendSounds) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone(ctx, 480, 0, 0.075, 0.048 * prefs.volume, 'sine', 820);
  } catch {
    // Ignore audio blocked state
  }
}

export function playReactionSound(): void {
  try {
    const prefs = getSoundPrefs();
    if (!prefs.sendSounds) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone(ctx, 740, 0, 0.07, 0.04 * prefs.volume, 'sine', 1046.5);
  } catch {
    // Ignore audio blocked state
  }
}

export function playIncomingCallChime(): void {
  try {
    const prefs = getSoundPrefs();
    const ctx = getAudioContext();
    if (!ctx) return;
    const vol = prefs.volume;
    scheduleTone(ctx, 523.25, 0, 0.18, 0.09 * vol, 'sine');
    scheduleTone(ctx, 659.25, 0.16, 0.24, 0.095 * vol, 'sine');
    scheduleTone(ctx, 783.99, 0.34, 0.28, 0.08 * vol, 'sine');
  } catch {
    // Ignore audio blocked state
  }
}

export function triggerVibration(pattern: number | number[] = [35, 30, 55]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    const prefs = getSoundPrefs();
    if (!prefs.vibration) return;
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration
  }
}

export function showLocalBrowserNotification(opts: {
  title: string;
  body: string;
  chatId?: string;
  tag?: string;
  silent?: boolean;
}): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    const notif = new Notification(opts.title, {
      body: opts.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: opts.tag || (opts.chatId ? `tajchat-${opts.chatId}` : 'tajchat-msg'),
      silent: opts.silent,
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore
      }
      if (opts.chatId) {
        window.dispatchEvent(
          new CustomEvent('tajchat:open-chat', { detail: { chatId: opts.chatId } }),
        );
      }
      notif.close();
    };
  } catch {
    // On some mobile browsers, Notification constructor is disallowed when SW notifications are required
  }
}
