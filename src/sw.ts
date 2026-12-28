/// <reference lib="webworker" />
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Register network-first navigation BEFORE precacheAndRoute so online app launches
// always fetch the newest index.html instead of getting stuck on an older precached shell.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(new Request(event.request, { cache: 'no-store' })).catch(async () => {
      const cached = await matchPrecache('/index.html');
      return cached || Response.error();
    }),
  );
});

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

interface PushPayload {
  kind: 'message' | 'call_incoming' | 'call_missed';
  chatId?: string;
  messageId?: string;
  callId?: string;
  mediaType?: 'audio' | 'video';
  title: string;
  body: string;
  senderName?: string;
  acceptLabel?: string;
  declineLabel?: string;
  declineToken?: string;
  sound?: boolean;
  unreadCount?: number;
  lang?: 'ru' | 'tj' | 'en' | 'zh';
  tag?: string;
}

interface StackedNotifData {
  kind: PushPayload['kind'];
  chatId?: string;
  callId?: string;
  declineToken?: string;
  count?: number;
  lines?: string[];
  url: string;
}

function formatStackedCounterTitle(baseTitle: string, count: number, lang?: string): string {
  if (count <= 1) return baseTitle;
  if (lang === 'tj') return `${baseTitle} (${count} паём)`;
  if (lang === 'en') return `${baseTitle} (${count} new)`;
  if (lang === 'zh') return `${baseTitle} (${count}条新消息)`;
  return `${baseTitle} (${count})`;
}

async function updateAppBadge(unreadCount?: number): Promise<void> {
  if (typeof unreadCount !== 'number') return;
  const reg = self.registration as ServiceWorkerRegistration & {
    setAppBadge?: (count?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  try {
    if (unreadCount > 0 && typeof reg.setAppBadge === 'function') {
      await reg.setAppBadge(unreadCount);
    } else if (unreadCount <= 0 && typeof reg.clearAppBadge === 'function') {
      await reg.clearAppBadge();
    }
  } catch {
    // Badge API not permitted or unsupported in this browser
  }
}

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload: PushPayload;
  try {
    payload = event.data.json() as PushPayload;
  } catch {
    return;
  }

  event.waitUntil(
    (async () => {
      await updateAppBadge(payload.unreadCount);

      if (payload.kind === 'message' && payload.chatId) {
        const tag = payload.tag || `chat-${payload.chatId}`;
        const existing = await self.registration.getNotifications({ tag });
        const prev = existing[0];
        const prevData = (prev?.data || {}) as Partial<StackedNotifData>;
        const prevCount = typeof prevData.count === 'number' ? prevData.count : existing.length > 0 ? 1 : 0;
        const nextCount = prevCount + 1;
        const prevLines = Array.isArray(prevData.lines) ? prevData.lines : prev?.body ? [prev.body] : [];
        const nextLines = [...prevLines, payload.body].slice(-4);

        const title = formatStackedCounterTitle(payload.title, nextCount, payload.lang);
        const body = nextCount > 1 ? nextLines.join('\n') : payload.body;
        const targetUrl = `/?chatId=${encodeURIComponent(payload.chatId)}`;

        await self.registration.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          renotify: true,
          silent: payload.sound === false,
          data: {
            kind: 'message',
            chatId: payload.chatId,
            count: nextCount,
            lines: nextLines,
            url: targetUrl,
          } satisfies StackedNotifData,
        } as NotificationOptions);
        return;
      }

      if (payload.kind === 'call_incoming' && payload.callId && payload.chatId) {
        const tag = payload.tag || `call-${payload.callId}`;
        const targetUrl = `/?chatId=${encodeURIComponent(payload.chatId)}&callAction=accept&callId=${encodeURIComponent(payload.callId)}`;

        await self.registration.showNotification(payload.title, {
          body: payload.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          renotify: true,
          requireInteraction: true,
          silent: payload.sound === false,
          vibrate: [240, 120, 240, 120, 240],
          actions: [
            {
              action: 'accept',
              title: payload.acceptLabel || 'Accept',
            },
            {
              action: 'decline',
              title: payload.declineLabel || 'Decline',
            },
          ],
          data: {
            kind: 'call_incoming',
            chatId: payload.chatId,
            callId: payload.callId,
            declineToken: payload.declineToken,
            url: targetUrl,
          } satisfies StackedNotifData,
        } as NotificationOptions);
        return;
      }

      if (payload.kind === 'call_missed' && payload.chatId) {
        if (payload.callId) {
          const activeCallNotifs = await self.registration.getNotifications({
            tag: `call-${payload.callId}`,
          });
          activeCallNotifs.forEach((n) => n.close());
        }

        const tag = `call-missed-${payload.chatId}`;
        const targetUrl = `/?chatId=${encodeURIComponent(payload.chatId)}`;
        await self.registration.showNotification(payload.title, {
          body: payload.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          renotify: true,
          silent: payload.sound === false,
          data: {
            kind: 'call_missed',
            chatId: payload.chatId,
            callId: payload.callId,
            url: targetUrl,
          } satisfies StackedNotifData,
        } as NotificationOptions);
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  const notif = event.notification;
  const data = (notif.data || {}) as Partial<StackedNotifData>;
  notif.close();

  event.waitUntil(
    (async () => {
      if (event.action === 'decline' && data.callId) {
        if (data.declineToken) {
          try {
            await fetch('/api/calls/decline', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                callId: data.callId,
                declineToken: data.declineToken,
              }),
            });
          } catch {
            // Ignore network error on SW decline
          }
        }
        const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clientsList) {
          client.postMessage({
            type: 'TAJCHAT_CALL_DECLINE',
            callId: data.callId,
          });
        }
        return;
      }

      const chatId = data.chatId || '';
      const callAction =
        event.action === 'accept' || data.kind === 'call_incoming' ? 'accept' : undefined;
      const targetPath = chatId
        ? callAction && data.callId
          ? `/?chatId=${encodeURIComponent(chatId)}&callAction=accept&callId=${encodeURIComponent(data.callId)}`
          : `/?chatId=${encodeURIComponent(chatId)}`
        : '/';

      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of clientsList) {
        if ('focus' in client) {
          await client.focus();
          client.postMessage({
            type: 'TAJCHAT_OPEN_CHAT',
            chatId,
            callAction,
            callId: data.callId,
          });
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetPath);
      }
    })(),
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data as { type?: string; chatId?: string } | undefined;
  if (msg?.type === 'SKIP_WAITING') {
    void self.skipWaiting();
    return;
  }
  if (msg?.type === 'TAJCHAT_CLEAR_CHAT_NOTIFICATIONS' && msg.chatId) {
    event.waitUntil(
      self.registration.getNotifications({ tag: `chat-${msg.chatId}` }).then((list) => {
        list.forEach((n) => n.close());
      }),
    );
  }
});
