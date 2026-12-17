import crypto from 'crypto';
import { getServerSecrets } from './secrets.ts';

// Uses AUTH_SECRET from env when set, otherwise persists a strong random key in DATA_DIR/.server-secrets.json
const SESSION_SECRET = getServerSecrets().authSecret;
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
export const SESSION_TTL_SEC = Math.floor(SESSION_TTL_MS / 1000);
const MAX_REVOKED_TOKENS = 20_000;

const revokedTokens = new Map<string, number>();

function pruneRevokedTokens(now = Date.now()): void {
  for (const [jti, exp] of revokedTokens) {
    if (exp <= now) {
      revokedTokens.delete(jti);
    }
  }
  while (revokedTokens.size > MAX_REVOKED_TOKENS) {
    const oldestKey = revokedTokens.keys().next().value;
    if (oldestKey === undefined) break;
    revokedTokens.delete(oldestKey);
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export const DUMMY_PASSWORD_HASH = hashPassword(crypto.randomBytes(32).toString('hex'));

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createOtpDigest(purpose: string, phone: string, code: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${purpose}:${phone}:${code}`)
    .digest('hex');
}

export function verifyOtpDigest(purpose: string, phone: string, code: string, expectedDigest: string): boolean {
  const actual = Buffer.from(createOtpDigest(purpose, phone, code), 'hex');
  const expected = Buffer.from(expectedDigest, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

interface TokenPayload {
  sub: string;
  jti: string;
  iat: number;
  exp: number;
}

export function createSessionToken(userId: string, minIat?: number): string {
  const now = Math.max(Date.now(), typeof minIat === 'number' ? minIat : 0);
  const payload: TokenPayload = {
    sub: userId,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

export interface VerifiedSession {
  userId: string;
  jti: string;
  iat: number;
}

export function verifySessionTokenDetails(token: string): VerifiedSession | null {
  if (!token || typeof token !== 'string' || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<TokenPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      !parsed.sub ||
      typeof parsed.jti !== 'string' ||
      !parsed.jti ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }
    const now = Date.now();
    if (now > parsed.exp) return null;
    if (typeof parsed.iat !== 'number' || !Number.isFinite(parsed.iat) || parsed.iat > now + 60_000) {
      return null;
    }
    const revokedExp = revokedTokens.get(parsed.jti);
    if (revokedExp !== undefined) {
      if (revokedExp > now) return null;
      revokedTokens.delete(parsed.jti);
    }
    return {
      userId: parsed.sub,
      jti: parsed.jti,
      iat: parsed.iat,
    };
  } catch {
    return null;
  }
}

export function verifySessionToken(token: string): string | null {
  const details = verifySessionTokenDetails(token);
  return details ? details.userId : null;
}

export function revokeSessionByJti(jti: string, expiresAtMs = Date.now() + SESSION_TTL_MS): void {
  if (jti && typeof jti === 'string') {
    pruneRevokedTokens();
    revokedTokens.set(jti, expiresAtMs);
  }
}

export function revokeSessionToken(token: string): void {
  const parts = token.split('.');
  if (parts.length !== 2) return;
  try {
    const parsed = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as Partial<TokenPayload>;
    if (typeof parsed.jti === 'string' && parsed.jti) {
      const exp = typeof parsed.exp === 'number' && Number.isFinite(parsed.exp)
        ? parsed.exp
        : Date.now() + SESSION_TTL_MS;
      revokeSessionByJti(parsed.jti, exp);
    }
    import {
  createSessionToken,
  DUMMY_PASSWORD_HASH,
  hashPassword,
  revokeSessionByJti,
  revokeSessionToken,
  SESSION_TTL_SEC,
  verifyPassword,
  verifySessionToken,
  verifySessionTokenDetails,
} from './server/auth.ts';
  } catch {
    // Ignore malformed token on logout
  }
}

