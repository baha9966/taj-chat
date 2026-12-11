import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface S3StorageConfig {
  bucket: string;
  region: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle: boolean;
  keyPrefix: string;
}

export interface MediaStorageAdapter {
  readonly mode: 's3' | 'local';
  getLocalPathIfPresent(filename: string): string | null;
  saveObject(filename: string, data: Buffer, contentType: string): Promise<void>;
  getObject(filename: string): Promise<Buffer | null>;
  deleteObject(filename: string): Promise<void>;
}

function validateSafeFilename(filename: string): string {
  const safe = path.basename(filename);
  if (!safe || safe !== filename || !/^[a-zA-Z0-9._-]+$/.test(safe) || safe.includes('..')) {
    throw new Error('INVALID_FILENAME');
  }
  return safe;
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function encodeS3KeyPath(key: string): string {
  return key
    .split('/')
    .filter((seg) => seg.length > 0)
    .map(encodeRfc3986)
    .join('/');
}

function hmacSha256(key: crypto.BinaryLike, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function buildS3ObjectUrlAndHeaders(params: {
  method: 'GET' | 'PUT' | 'DELETE' | 'HEAD';
  config: S3StorageConfig;
  key: string;
  body?: Buffer;
  contentType?: string;
  now?: Date;
}): { url: string; headers: Record<string, string> } {
  const { method, config, key, body, contentType, now = new Date() } = params;
  const endpointUrl = new URL(config.endpoint);
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const cleanKey = key.replace(/^\/+/, '');
  const encodedKey = encodeS3KeyPath(cleanKey);

  let targetUrl: URL;
  if (config.forcePathStyle) {
    targetUrl = new URL(endpointUrl.toString());
    const basePath = targetUrl.pathname.replace(/\/+$/, '');
    targetUrl.pathname = `${basePath}/${encodeRfc3986(config.bucket)}/${encodedKey}`.replace(/\/{2,}/g, '/');
  } else {
    targetUrl = new URL(endpointUrl.toString());
    targetUrl.hostname = `${config.bucket}.${endpointUrl.hostname}`;
    const basePath = targetUrl.pathname.replace(/\/+$/, '');
    targetUrl.pathname = `${basePath}/${encodedKey}`.replace(/\/{2,}/g, '/');
  }

  const payloadHash = sha256Hex(body ?? Buffer.alloc(0));
  const hostHeader = targetUrl.host;

  const headerPairs: Array<[string, string]> = [
    ['host', hostHeader],
    ['x-amz-content-sha256', payloadHash],
    ['x-amz-date', amzDate],
  ];
  if (contentType) {
    headerPairs.push(['content-type', contentType]);
  }
  headerPairs.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalHeaders = headerPairs.map(([k, v]) => `${k}:${v.trim()}\n`).join('');
  const signedHeaders = headerPairs.map(([k]) => k).join(';');
  const canonicalRequest = [
    method,
    targetUrl.pathname || '/',
    targetUrl.search ? targetUrl.search.slice(1) : '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${config.region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, config.region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto
    .createHmac('sha256', kSigning)
    .update(stringToSign, 'utf8')
    .digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outHeaders: Record<string, string> = {
    Authorization: authorization,
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
  };
  if (contentType) {
    outHeaders['Content-Type'] = contentType;
  }

  return {
    url: targetUrl.toString(),
    headers: outHeaders,
  };
}

class LocalMediaStorage implements MediaStorageAdapter {
  readonly mode = 'local' as const;
  private readonly uploadsDir: string;

  constructor(uploadsDir: string) {
    this.uploadsDir = path.resolve(uploadsDir);
    fs.mkdirSync(this.uploadsDir, { recursive: true });
  }

  private resolveTarget(filename: string): string {
    const safe = validateSafeFilename(filename);
    const resolved = path.resolve(this.uploadsDir, safe);
    if (!resolved.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('INVALID_PATH');
    }
    return resolved;
  }

  getLocalPathIfPresent(filename: string): string | null {
    try {
      const resolved = this.resolveTarget(filename);
      return fs.existsSync(resolved) ? resolved : null;
    } catch {
      return null;
    }
  }

  async saveObject(filename: string, data: Buffer): Promise<void> {
    const resolved = this.resolveTarget(filename);
    fs.writeFileSync(resolved, data);
  }

  async getObject(filename: string): Promise<Buffer | null> {
    const resolved = this.getLocalPathIfPresent(filename);
    if (!resolved) return null;
    return fs.readFileSync(resolved);
  }

  async deleteObject(filename: string): Promise<void> {
    const resolved = this.getLocalPathIfPresent(filename);
    if (resolved) {
      fs.unlinkSync(resolved);
    }
  }
}

class S3MediaStorage implements MediaStorageAdapter {
  readonly mode = 's3' as const;
  private readonly config: S3StorageConfig;
  private readonly localFallback: LocalMediaStorage;

  constructor(config: S3StorageConfig, uploadsDir: string) {
    this.config = config;
    this.localFallback = new LocalMediaStorage(uploadsDir);
  }

  private buildKey(filename: string): string {
    const safe = validateSafeFilename(filename);
    return this.config.keyPrefix ? `${this.config.keyPrefix}/${safe}` : safe;
  }

  getLocalPathIfPresent(filename: string): string | null {
    return this.localFallback.getLocalPathIfPresent(filename);
  }

  async saveObject(filename: string, data: Buffer, contentType: string): Promise<void> {
    const key = this.buildKey(filename);
    const { url, headers } = buildS3ObjectUrlAndHeaders({
      method: 'PUT',
      config: this.config,
      key,
      body: data,
      contentType: contentType || 'application/octet-stream',
    });
    const res = await fetch(url, {
      method: 'PUT',
      headers,
      body: new Uint8Array(data),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      throw new Error(`S3_PUT_FAILED_${res.status}`);
    }
  }

  async getObject(filename: string): Promise<Buffer | null> {
    const key = this.buildKey(filename);
    const { url, headers } = buildS3ObjectUrlAndHeaders({
      method: 'GET',
      config: this.config,
      key,
    });
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(30_000),
    });
    if (res.status === 404) {
      return this.localFallback.getObject(filename);
    }
    if (!res.ok) {
      throw new Error(`S3_GET_FAILED_${res.status}`);
    }
    const ab = await res.arrayBuffer();
    return Buffer.from(ab);
  }

  async deleteObject(filename: string): Promise<void> {
    const key = this.buildKey(filename);
    const { url, headers } = buildS3ObjectUrlAndHeaders({
      method: 'DELETE',
      config: this.config,
      key,
    });
    await fetch(url, {
      method: 'DELETE',
      headers,
      signal: AbortSignal.timeout(15_000),
    }).catch(() => undefined);
    await this.localFallback.deleteObject(filename).catch(() => undefined);
  }
}

export function createMediaStorageFromEnv(uploadsDir: string): MediaStorageAdapter {
  const bucket = process.env.S3_BUCKET?.trim() || '';
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim() || '';
  const customEndpoint = process.env.S3_ENDPOINT?.trim() || '';
  const region = process.env.S3_REGION?.trim() || (customEndpoint ? 'auto' : 'us-east-1');
  const keyPrefix = (process.env.S3_KEY_PREFIX?.trim() || 'media').replace(/^\/+|\/+$/g, '');

  if (bucket && accessKeyId && secretAccessKey) {
    const endpoint = customEndpoint || `https://s3.${region}.amazonaws.com`;
    const forcePathStyleRaw = process.env.S3_FORCE_PATH_STYLE?.trim().toLowerCase();
    const forcePathStyle =
      forcePathStyleRaw === 'true'
        ? true
        : forcePathStyleRaw === 'false'
          ? false
          : Boolean(customEndpoint);

    return new S3MediaStorage(
      {
        bucket,
        region,
        endpoint,
        accessKeyId,
        secretAccessKey,
        forcePathStyle,
        keyPrefix,
      },
      uploadsDir,
    );
  }

  return new LocalMediaStorage(uploadsDir);
}
