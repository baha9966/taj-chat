import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isClassicIOS = /iPhone|iPad|iPod/i.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

function detectAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedIsStandalone = detectStandalone();
let listenersAttached = false;
const subscribers = new Set<() => void>();

function notifySubscribers(): void {
  subscribers.forEach((cb) => cb());
}

function ensureGlobalListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    sharedDeferredPrompt = null;
    sharedIsStandalone = true;
    notifySubscribers();
  });

  const media = window.matchMedia('(display-mode: standalone)');
  media.addEventListener('change', (e: MediaQueryListEvent) => {
    if (e.matches) {
      sharedIsStandalone = true;
      notifySubscribers();
    }
  });
}

ensureGlobalListeners();

export function usePWAInstall() {
  const [, setTick] = useState(0);
  const [isIOS] = useState<boolean>(detectIOS);
  const [isAndroid] = useState<boolean>(detectAndroid);

  useEffect(() => {
    ensureGlobalListeners();
    const forceUpdate = () => setTick((prev) => prev + 1);
    subscribers.add(forceUpdate);
    return () => {
      subscribers.delete(forceUpdate);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!sharedDeferredPrompt) return false;
    await sharedDeferredPrompt.prompt();
    const choice = await sharedDeferredPrompt.userChoice;
    sharedDeferredPrompt = null;
    if (choice.outcome === 'accepted') {
      sharedIsStandalone = true;
    }
    notifySubscribers();
    return choice.outcome === 'accepted';
  }, []);

  return {
    isStandalone: sharedIsStandalone,
    isIOS,
    isAndroid,
    canInstallNative: Boolean(sharedDeferredPrompt) && !sharedIsStandalone,
    showIosGuide: isIOS && !sharedIsStandalone,
    promptInstall,
  };
}
