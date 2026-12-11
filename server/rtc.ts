import crypto from 'crypto';

export interface IceServerEntry {
  urls: string | string[];
  username?: string;
  credential?: string;
}

const DEFAULT_STUN_SERVERS: IceServerEntry[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

let meteredCache: { expiresAt: number; servers: IceServerEntry[] } | null = null;

export function generateCoturnRestCredentials(params: {
  secret: string;
  userId: string;
  ttlSec?: number;
  nowSec?: number;
}): { username: string; credential: string } {
  const ttlSec = Math.max(60, params.ttlSec ?? 86_400);
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  const expiry = nowSec + ttlSec;
  const safeUser = params.userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'user';
  const username = `${expiry}:${safeUser}`;
  const credential = crypto.createHmac('sha1', params.secret).update(username).digest('base64');
  return { username, credential };
}

function parseTurnUrlsFromEnv(): string[] {
  const combined = [process.env.TURN_URLS || '', process.env.TURN_URL || '']
    .join(',')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => /^turns?:/i.test(u));
  return Array.from(new Set(combined));
}

async function fetchMeteredIceServers(): Promise<IceServerEntry[]> {
  const domain = process.env.METERED_DOMAIN?.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '') || '';
  const apiKey = process.env.METERED_SECRET_KEY?.trim() || '';
  if (!domain || !apiKey) return [];

  if (meteredCache && Date.now() < meteredCache.expiresAt) {
    return meteredCache.servers;
  }

  try {
    const res = await fetch(
      `https://${domain}/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) return [];
    const servers: IceServerEntry[] = [];
    for (const item of data) {
      if (
        typeof item === 'object' &&
        item !== null &&
        'urls' in item &&
        (typeof (item as { urls?: unknown }).urls === 'string' ||
          Array.isArray((item as { urls?: unknown }).urls))
      ) {
        const entry = item as IceServerEntry;
        servers.push({
          urls: entry.urls,
          ...(typeof entry.username === 'string' ? { username: entry.username } : {}),
          ...(typeof entry.credential === 'string' ? { credential: entry.credential } : {}),
        });
      }
    }
    meteredCache = {
      expiresAt: Date.now() + 5 * 60 * 1000,
      servers,
    };
    return servers;
  } catch {
    return [];
  }
}

export async function getWebRtcIceServers(userId: string): Promise<IceServerEntry[]> {
  const iceServers: IceServerEntry[] = [...DEFAULT_STUN_SERVERS];
  const turnUrls = parseTurnUrlsFromEnv();

  if (turnUrls.length > 0) {
    const staticAuthSecret = process.env.TURN_STATIC_AUTH_SECRET?.trim() || '';
    const staticUser = process.env.TURN_USERNAME?.trim() || '';
    const staticCred = process.env.TURN_CREDENTIAL?.trim() || '';

    if (staticAuthSecret) {
      const ttlRaw = Number(process.env.TURN_CREDENTIAL_TTL_SEC);
      const { username, credential } = generateCoturnRestCredentials({
        secret: staticAuthSecret,
        userId,
        ttlSec: Number.isFinite(ttlRaw) && ttlRaw > 0 ? ttlRaw : 86_400,
      });
      iceServers.push({
        urls: turnUrls.length === 1 ? turnUrls[0] : turnUrls,
        username,
        credential,
      });
    } else {
      iceServers.push({
        urls: turnUrls.length === 1 ? turnUrls[0] : turnUrls,
        ...(staticUser ? { username: staticUser } : {}),
        ...(staticCred ? { credential: staticCred } : {}),
      });
    }
  }

  const metered = await fetchMeteredIceServers();
  if (metered.length > 0) {
    iceServers.push(...metered);
  }

  return iceServers;
}
