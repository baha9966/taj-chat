import {
  fetchVapidPublicKey,
  subscribePushOnServer,
  unsubscribePushOnServer,
} from '../api/client';
import type { Language } from '../types';

export type BrowserPushPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function isPushSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    window.isSecureContext
  );
}

export function getNotificationPermission(): BrowserPushPermission {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function ensurePushSubscription(
  lang: Language,
  askPermission: boolean,
): Promise<{ status: 'subscribed' | 'denied' | 'default' | 'unsupported' | 'error' }> {
  if (!isPushSupported()) {
    return { status: 'unsupported' };
  }

  let permission = Notification.permission;
  if (permission === 'default' && askPermission) {
    permission = await Notification.requestPermission();
  }

  if (permission === 'denied') {
    return { status: 'denied' };
  }
  if (permission !== 'granted') {
    return { status: 'default' };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    const { publicKey } = await fetchVapidPublicKey();
    const applicationServerKey = urlBase64ToUint8Array(publicKey);

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    await subscribePushOnServer(sub.toJSON(), lang);
    return { status: 'subscribed' };
  } catch {
    return { status: 'error' };
  }
}

export async function syncPushLanguageIfSubscribed(lang: Language): Promise<void> {
  const sub = await getActivePushSubscription();
  if (!sub) return;
  try {
    await subscribePushOnServer(sub.toJSON(), lang);
  } catch {
    // Ignore transient sync failures
  }
}

export async function disableDevicePushSubscription(): Promise<void> {
  const sub = await getActivePushSubscription();
  if (!sub) return;
  try {
    await unsubscribePushOnServer(sub.endpoint);
    await sub.unsubscribe();
  } catch {
    // Ignore cleanup errors
  }
}

export async function syncAppBadge(unreadCount: number): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as Navigator & {
    setAppBadge?: (count?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  try {
    if (unreadCount > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(unreadCount);
    } else if (unreadCount <= 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Ignore unsupported or disallowed badge API
  }
}

export function clearChatNotificationsInSW(chatId: string): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.controller?.postMessage({
    type: 'TAJCHAT_CLEAR_CHAT_NOTIFICATIONS',
    chatId,
  });
}

import { playIncomingMessageSound } from './soundEngine';

export function playNotificationChime(): void {
  playIncomingMessageSound();
}
