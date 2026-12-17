import { Delete, Fingerprint, Lock, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import { hasSavedPasskey, verifyPlatformPasskey } from '../utils/webauthn';
import { TajChatLogo } from './TajChatLogo';

const PIN_KEY_PREFIX = 'tajchat_pin_hash_';
const PBKDF2_ITERATIONS = 100_000;
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function derivePbkdf2Pin(pin: string, userId: string, salt: Uint8Array): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('WEB_CRYPTO_UNAVAILABLE');
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`tajchat-pin-v2:${userId}:${pin}`),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return toHex(new Uint8Array(derived));
}

async function hashPinV2(pin: string, userId: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('WEB_CRYPTO_UNAVAILABLE');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hashHex = await derivePbkdf2Pin(pin, userId, salt);
  return `v2:${toHex(salt)}:${hashHex}`;
}

async function verifyStoredPin(pin: string, userId: string, stored: string): Promise<{ valid: boolean; upgradeNeeded: boolean }> {
  if (stored.startsWith('v2:')) {
    const parts = stored.split(':');
    if (parts.length !== 3 || !/^[0-9a-f]{32}$/.test(parts[1]) || !/^[0-9a-f]{64}$/.test(parts[2])) {
      return { valid: false, upgradeNeeded: false };
    }
    const candidate = await derivePbkdf2Pin(pin, userId, fromHex(parts[1]));
    return { valid: candidate === parts[2], upgradeNeeded: false };
  }
  // Legacy v1 compatibility (single SHA-256) -> verify and transparently migrate to PBKDF2 v2
  if (typeof crypto !== 'undefined' && crypto.subtle && /^[0-9a-f]{64}$/.test(stored)) {
    const data = new TextEncoder().encode(`tajchat-pin:${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const legacyHex = toHex(new Uint8Array(digest));
    return { valid: legacyHex === stored, upgradeNeeded: true };
  }
  return { valid: false, upgradeNeeded: false };
}

export function hasSavedPin(userId: string): boolean {
  try {
    return Boolean(localStorage.getItem(`${PIN_KEY_PREFIX}${userId}`));
  } catch {
    return false;
  }
}

export function clearSavedPin(userId: string): void {
  try {
    localStorage.removeItem(`${PIN_KEY_PREFIX}${userId}`);
  } catch {
    // Ignore
  }
}

interface PinLockModalProps {
  mode: 'unlock' | 'setup';
  userId: string;
  t: TranslationDict;
  onUnlocked?: () => void;
  onSetupComplete?: () => void;
  onCancel?: () => void;
}

export function PinLockModal({
  mode,
  userId,
  t,
  onUnlocked,
  onSetupComplete,
  onCancel,
}: PinLockModalProps) {
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [failedCount, setFailedCount] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [bioBusy, setBioBusy] = useState(false);
  const canUseBiometrics = mode === 'unlock' && hasSavedPasskey(userId);

  useEffect(() => {
    setDigits('');
    setFirstPin(null);
    setErrorMsg('');
    setFailedCount(0);
    setLockedUntilMs(0);
    setBioBusy(false);
  }, [mode, userId]);

  useEffect(() => {
    if (lockedUntilMs <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= lockedUntilMs) {
        setLockedUntilMs(0);
        setFailedCount(0);
        setErrorMsg('');
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [lockedUntilMs]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setDigits((prev) => prev.slice(0, -1));
        setErrorMsg('');
      } else if (e.key === 'Escape' && mode === 'setup' && onCancel) {
        onCancel();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  async function processCompletedPin(pin: string) {
    if (mode === 'unlock') {
      if (lockedUntilMs > Date.now()) {
        setDigits('');
        return;
      }
      const stored = localStorage.getItem(`${PIN_KEY_PREFIX}${userId}`);
      if (stored) {
        const res = await verifyStoredPin(pin, userId, stored);
        if (res.valid) {
          if (res.upgradeNeeded) {
            try {
              const upgraded = await hashPinV2(pin, userId);
              localStorage.setItem(`${PIN_KEY_PREFIX}${userId}`, upgraded);
            } catch {
              // Ignore migration failure
            }
          }
          setFailedCount(0);
          setLockedUntilMs(0);
          setDigits('');
          setErrorMsg('');
          onUnlocked?.();
          return;
        }
      }
      const nextFailed = failedCount + 1;
      setFailedCount(nextFailed);
      if (nextFailed >= MAX_PIN_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_MS;
        setLockedUntilMs(until);
        setNowMs(Date.now());
      }
      setErrorMsg(t.pinWrongCode);
      setDigits('');
      return;
    }

    // Setup / change flow
    if (firstPin === null) {
      setFirstPin(pin);
      setDigits('');
      setErrorMsg('');
      return;
    }

    if (pin !== firstPin) {
      setErrorMsg(t.pinMismatch);
      setFirstPin(null);
      setDigits('');
      return;
    }

    try {
      const hashed = await hashPinV2(pin, userId);
      localStorage.setItem(`${PIN_KEY_PREFIX}${userId}`, hashed);
      setDigits('');
      setFirstPin(null);
      onSetupComplete?.();
    } catch {
      setErrorMsg(t.errors.GENERIC);
      setFirstPin(null);
      setDigits('');
    }
  }

  function handleDigit(d: string) {
    if (mode === 'unlock' && lockedUntilMs > nowMs) return;
    if (digits.length >= 4) return;
    setErrorMsg('');
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      void processCompletedPin(next);
    }
  }

  const title =
    mode === 'unlock'
      ? t.pinEnterTitle
      : firstPin === null
        ? t.pinSetNewTitle
        : t.pinConfirmTitle;

  return (
    <div
      className="fixed inset-0 z-[100] bg-[var(--tc-bg)]/96 backdrop-blur-xl flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative w-full max-w-xs rounded-[28px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-6 shadow-2xl flex flex-col items-center text-center space-y-5">
        {mode === 'setup' && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
            aria-label={t.closeButton}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex flex-col items-center gap-2.5">
          {mode === 'unlock' ? (
            <TajChatLogo size={52} className="rounded-2xl tc-shadow-glow" />
          ) : (
            <div className="w-12 h-12 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center">
              {firstPin ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
          )}
          <h2 className="text-base font-extrabold text-[var(--tc-text)]">{title}</h2>
          {errorMsg && (
            <p className="text-xs font-semibold text-red-500">{errorMsg}</p>
          )}
        </div>

        {/* 4-dot PIN indicator */}
        <div className="flex items-center justify-center gap-4 py-1">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all ${
                  filled
                    ? 'tc-gradient-bg border-transparent scale-110 tc-shadow-glow'
                    : 'border-[var(--tc-border-strong)] bg-transparent'
                }`}
              />
            );
          })}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleDigit(n)}
              className="min-h-[52px] rounded-2xl bg-[var(--tc-surface-2)] hover:bg-[var(--tc-surface-3)] text-lg font-bold font-mono-tabular text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              {n}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[52px] rounded-2xl bg-[var(--tc-surface-2)] hover:bg-[var(--tc-surface-3)] text-lg font-bold font-mono-tabular text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setDigits((prev) => prev.slice(0, -1));
              setErrorMsg('');
            }}
            className="min-h-[52px] rounded-2xl bg-[var(--tc-surface-2)] hover:bg-[var(--tc-surface-3)] text-[var(--tc-text-muted)] flex items-center justify-center transition-colors cursor-pointer tc-press"
            aria-label="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {canUseBiometrics && (
          <button
            type="button"
            disabled={bioBusy}
            onClick={async () => {
              if (bioBusy) return;
              setBioBusy(true);
              setErrorMsg('');
              try {
                const ok = await verifyPlatformPasskey(userId);
                if (ok) {
                  setDigits('');
                  setFailedCount(0);
                  setLockedUntilMs(0);
                  onUnlocked?.();
                } else {
                  setErrorMsg(t.biometricFailedNotice);
                }
              } catch {
                setErrorMsg(t.biometricFailedNotice);
              } finally {
                setBioBusy(false);
              }
            }}
            className="w-full min-h-[44px] px-4 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-50"
          >
            <Fingerprint className="w-4 h-4 shrink-0" />
            <span>{bioBusy ? '...' : t.biometricUnlockButton}</span>
          </button>
        )}
      </div>
    </div>
  );
}
