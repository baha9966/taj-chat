import crypto from 'crypto';
import dotenv from 'dotenv';
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');

interface PersistedSecretsFile {
  authSecret: string;
  pushActionSecret: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  createdAt: string;
}

export interface ResolvedServerSecrets {
  authSecret: string;
  authSecretFromEnv: boolean;
  pushActionSecret: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  vapidFromEnv: boolean;
}

let cachedSecrets: ResolvedServerSecrets | null = null;

function resolveDataDir(explicitDataDir?: string): string {
  if (explicitDataDir && explicitDataDir.trim()) {
    return path.resolve(explicitDataDir.trim());
  }
  const envDir = process.env.DATA_DIR?.trim();
  return envDir ? path.resolve(envDir) : path.resolve(process.cwd(), 'data');
}

function readExistingSecrets(filePath: string): Partial<PersistedSecretsFile> {
  try {
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedSecretsFile>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSecretsAtomically(filePath: string, payload: PersistedSecretsFile): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), { encoding: 'utf8', mode: 0o600 });
  try {
    fs.chmodSync(tmpPath, 0o600);
  } catch {
    // Ignore chmod limitations on filesystems that don't support POSIX modes
  }
  fs.renameSync(tmpPath, filePath);
}

export function getServerSecrets(explicitDataDir?: string): ResolvedServerSecrets {
  if (cachedSecrets) {
    return cachedSecrets;
  }
  dotenv.config();

  const dataDir = resolveDataDir(explicitDataDir);
  const secretsPath = path.join(dataDir, '.server-secrets.json');
  const existing = readExistingSecrets(secretsPath);

  const envAuthSecret = process.env.AUTH_SECRET?.trim() || '';
  const envPushActionSecret = process.env.PUSH_ACTION_SECRET?.trim() || '';
  const envVapidPublic = process.env.VAPID_PUBLIC_KEY?.trim() || '';
  const envVapidPrivate = process.env.VAPID_PRIVATE_KEY?.trim() || '';

  let needsSave = false;

  const storedAuthSecret =
    typeof existing.authSecret === 'string' && existing.authSecret.trim().length >= 32
      ? existing.authSecret.trim()
      : '';
  const persistedAuthSecret = storedAuthSecret || crypto.randomBytes(32).toString('hex');
  if (!storedAuthSecret) needsSave = true;

  const storedPushActionSecret =
    typeof existing.pushActionSecret === 'string' && existing.pushActionSecret.trim().length >= 32
      ? existing.pushActionSecret.trim()
      : '';
  const persistedPushActionSecret = storedPushActionSecret || crypto.randomBytes(32).toString('hex');
  if (!storedPushActionSecret) needsSave = true;

  const hasStoredVapid =
    typeof existing.vapidPublicKey === 'string' &&
    existing.vapidPublicKey.trim().length > 20 &&
    typeof existing.vapidPrivateKey === 'string' &&
    existing.vapidPrivateKey.trim().length > 20;

  let persistedVapidPublic = hasStoredVapid ? existing.vapidPublicKey!.trim() : '';
  let persistedVapidPrivate = hasStoredVapid ? existing.vapidPrivateKey!.trim() : '';
  if (!hasStoredVapid) {
    const generated = webpush.generateVAPIDKeys();
    persistedVapidPublic = generated.publicKey;
    persistedVapidPrivate = generated.privateKey;
    needsSave = true;
  }

  if (needsSave) {
    try {
      writeSecretsAtomically(secretsPath, {
        authSecret: persistedAuthSecret,
        pushActionSecret: persistedPushActionSecret,
        vapidPublicKey: persistedVapidPublic,
        vapidPrivateKey: persistedVapidPrivate,
        createdAt:
          typeof existing.createdAt === 'string' && existing.createdAt
            ? existing.createdAt
            : new Date().toISOString(),
      });
    } catch {
      // Fallback safely to in-memory keys if filesystem is read-only
    }
  }

  const vapidFromEnv = Boolean(envVapidPublic && envVapidPrivate);
  cachedSecrets = {
    authSecret: envAuthSecret || persistedAuthSecret,
    authSecretFromEnv: Boolean(envAuthSecret),
    pushActionSecret: envPushActionSecret || persistedPushActionSecret,
    vapidPublicKey: vapidFromEnv ? envVapidPublic : persistedVapidPublic,
    vapidPrivateKey: vapidFromEnv ? envVapidPrivate : persistedVapidPrivate,
    vapidFromEnv,
  };

  return cachedSecrets;
}
