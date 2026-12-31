import crypto from 'crypto';
import { createOtpDigest, verifyOtpDigest } from './auth.ts';

export type OtpPurpose = 'reset' | 'bind' | 'login';

export interface SmsSendResult {
  deliveredExternally: boolean;
  devPreviewCode?: string;
}

/**
 * Pluggable SMS Provider interface.
 * Supports Twilio, Eskiz, SMS.ru via environment variables or DevConsoleSmsProvider fallback.
 */
export interface SmsProvider {
  sendCode(phone: string, code: string, purpose: OtpPurpose): Promise<SmsSendResult>;
}

function buildSmsText(code: string, purpose: OtpPurpose): string {
  if (purpose === 'reset') {
    return `Taj Chat: код для сброса пароля — ${code}. Никому не сообщайте код.`;
  }
  if (purpose === 'login') {
    return `Taj Chat: код для входа — ${code}. Никому не сообщайте код.`;
  }
  return `Taj Chat: код подтверждения номера — ${code}. Никому не сообщайте код.`;
}

export class DevConsoleSmsProvider implements SmsProvider {
  async sendCode(phone: string, code: string, purpose: OtpPurpose): Promise<SmsSendResult> {
    const label =
      purpose === 'reset'
        ? 'Password Reset'
        : purpose === 'login'
          ? 'Phone Login'
          : 'Phone Verification';
    const isProduction = process.env.NODE_ENV === 'production';
    if (isProduction) {
      console.log(`[Taj Chat SMS | ${label}] Dispatched to ${phone.slice(0, 4)}*** (valid 5 min)`);
    } else {
      console.log(`[Taj Chat SMS | ${label}] To: ${phone} | Code: ${code} (valid 5 min)`);
    }
    return {
      deliveredExternally: false,
      devPreviewCode: isProduction ? undefined : code,
    };
  }
}

export class TwilioSmsProvider implements SmsProvider {
  private readonly accountSid: string;
  private readonly authToken: string;
  private readonly fromNumber: string;
  private readonly messagingServiceSid: string;

  constructor(params: {
    accountSid: string;
    authToken: string;
    fromNumber?: string;
    messagingServiceSid?: string;
  }) {
    this.accountSid = params.accountSid;
    this.authToken = params.authToken;
    this.fromNumber = params.fromNumber || '';
    this.messagingServiceSid = params.messagingServiceSid || '';
  }

  async sendCode(phone: string, code: string, purpose: OtpPurpose): Promise<SmsSendResult> {
    const body = new URLSearchParams({
      To: phone,
      Body: buildSmsText(code, purpose),
    });
    if (this.messagingServiceSid) {
      body.set('MessagingServiceSid', this.messagingServiceSid);
    } else {
      body.set('From', this.fromNumber);
    }

    const auth = Buffer.from(`${this.accountSid}:${this.authToken}`, 'utf8').toString('base64');
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(this.accountSid)}/Messages.json`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`TWILIO_SMS_FAILED_${res.status}`);
    }
    return { deliveredExternally: true };
  }
}

export class EskizSmsProvider implements SmsProvider {
  private readonly email: string;
  private readonly password: string;
  private readonly from: string;
  private readonly baseUrl: string;
  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor(params: { email: string; password: string; from?: string; baseUrl?: string }) {
    this.email = params.email;
    this.password = params.password;
    this.from = params.from || '4546';
    this.baseUrl = (params.baseUrl || 'https://notify.eskiz.uz/api').replace(/\/+$/, '');
  }

  private async authenticate(forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }
    const form = new URLSearchParams({
      email: this.email,
      password: this.password,
    });
    const res = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error(`ESKIZ_AUTH_FAILED_${res.status}`);
    }
    const json = (await res.json()) as { data?: { token?: string } };
    const token = json?.data?.token?.trim();
    if (!token) {
      throw new Error('ESKIZ_AUTH_NO_TOKEN');
    }
    this.cachedToken = token;
    this.tokenExpiresAt = Date.now() + 20 * 24 * 60 * 60 * 1000;
    return token;
  }

  async sendCode(phone: string, code: string, purpose: OtpPurpose): Promise<SmsSendResult> {
    const mobilePhone = phone.replace(/^\+/, '');
    const sendWithToken = async (token: string) => {
      const form = new URLSearchParams({
        mobile_phone: mobilePhone,
        message: buildSmsText(code, purpose),
        from: this.from,
      });
      return fetch(`${this.baseUrl}/message/sms/send`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
        signal: AbortSignal.timeout(10_000),
      });
    };

    let token = await this.authenticate(false);
    let res = await sendWithToken(token);
    if (res.status === 401) {
      token = await this.authenticate(true);
      res = await sendWithToken(token);
    }
    if (!res.ok) {
      throw new Error(`ESKIZ_SMS_FAILED_${res.status}`);
    }
    return { deliveredExternally: true };
  }
}

export class SmsRuProvider implements SmsProvider {
  private readonly apiId: string;
  private readonly from?: string;

  constructor(params: { apiId: string; from?: string }) {
    this.apiId = params.apiId;
    this.from = params.from?.trim() || undefined;
  }

  async sendCode(phone: string, code: string, purpose: OtpPurpose): Promise<SmsSendResult> {
    const form = new URLSearchParams({
      api_id: this.apiId,
      to: phone.replace(/^\+/, ''),
      msg: buildSmsText(code, purpose),
      json: '1',
    });
    if (this.from) {
      form.set('from', this.from);
    }
    const res = await fetch('https://sms.ru/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error(`SMSRU_HTTP_FAILED_${res.status}`);
    }
    const json = (await res.json()) as { status?: string };
    if (json?.status !== 'OK') {
      throw new Error('SMSRU_REJECTED');
    }
    return { deliveredExternally: true };
  }
}

export class TelegramGatewayProvider implements SmsProvider {
  private readonly token: string;
  private readonly senderUsername?: string;

  constructor(params: { token: string; senderUsername?: string }) {
    this.token = params.token;
    this.senderUsername = params.senderUsername?.trim().replace(/^@+/, '') || undefined;
  }

  async sendCode(phone: string, code: string, _purpose: OtpPurpose): Promise<SmsSendResult> {
    const payload: Record<string, unknown> = {
      phone_number: phone,
      code,
      ttl: 300,
    };
    if (this.senderUsername) {
      payload.sender_username = this.senderUsername;
    }

    const res = await fetch('https://gatewayapi.telegram.org/sendVerificationMessage', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`TELEGRAM_GATEWAY_HTTP_${res.status}`);
    }
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!json?.ok) {
      throw new Error(`TELEGRAM_GATEWAY_ERR_${json?.error || 'UNKNOWN'}`);
    }
    return { deliveredExternally: true };
  }
}

export class FallbackSmsProvider implements SmsProvider {
  private readonly providers: Array<{ name: string; provider: SmsProvider }>;

  constructor(providers: Array<{ name: string; provider: SmsProvider }>) {
    this.providers = providers;
  }

  async sendCode(phone: string, code: string, purpose: OtpPurpose): Promise<SmsSendResult> {
    let lastError: unknown = new Error('NO_SMS_PROVIDER');
    for (const entry of this.providers) {
      try {
        return await entry.provider.sendCode(phone, code, purpose);
      } catch (err) {
        lastError = err;
        console.warn(`[Taj Chat] SMS provider "${entry.name}" failed:`, err instanceof Error ? err.message : err);
      }
    }
    throw lastError;
  }
}

export function createSmsProviderFromEnv(): SmsProvider {
  const mode = (process.env.SMS_PROVIDER || '').trim().toLowerCase();

  const telegramToken = process.env.TELEGRAM_GATEWAY_TOKEN?.trim() || '';
  const hasTelegram = Boolean(telegramToken);

  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim() || '';
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim() || '';
  const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim() || '';
  const twilioService = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim() || '';
  const hasTwilio = Boolean(twilioSid && twilioToken && (twilioFrom || twilioService));

  const eskizEmail = process.env.ESKIZ_EMAIL?.trim() || '';
  const eskizPassword = process.env.ESKIZ_PASSWORD?.trim() || '';
  const hasEskiz = Boolean(eskizEmail && eskizPassword);

  const smsRuId = process.env.SMS_RU_API_ID?.trim() || '';
  const hasSmsRu = Boolean(smsRuId);

  if (mode === 'dev') {
    return new DevConsoleSmsProvider();
  }

  const makeTelegram = () =>
    new TelegramGatewayProvider({
      token: telegramToken,
      senderUsername: process.env.TELEGRAM_GATEWAY_SENDER?.trim(),
    });
  const makeTwilio = () =>
    new TwilioSmsProvider({
      accountSid: twilioSid,
      authToken: twilioToken,
      fromNumber: twilioFrom,
      messagingServiceSid: twilioService,
    });
  const makeSmsRu = () =>
    new SmsRuProvider({
      apiId: smsRuId,
      from: process.env.SMS_RU_FROM?.trim(),
    });
  const makeEskiz = () =>
    new EskizSmsProvider({
      email: eskizEmail,
      password: eskizPassword,
      from: process.env.ESKIZ_FROM?.trim(),
      baseUrl: process.env.ESKIZ_API_URL?.trim(),
    });

  if (mode === 'telegram' && hasTelegram) {
    console.info('[Taj Chat] SMS/OTP gateway configured: Telegram Gateway');
    return makeTelegram();
  }
  if (mode === 'twilio' && hasTwilio) {
    console.info('[Taj Chat] SMS gateway configured: Twilio');
    return makeTwilio();
  }
  if ((mode === 'smsru' || mode === 'sms.ru') && hasSmsRu) {
    console.info('[Taj Chat] SMS gateway configured: SMS.ru');
    return makeSmsRu();
  }
  if (mode === 'eskiz' && hasEskiz) {
    console.info('[Taj Chat] SMS gateway configured: Eskiz');
    return makeEskiz();
  }

  const autoChain: Array<{ name: string; provider: SmsProvider }> = [];
  if (hasTelegram) autoChain.push({ name: 'telegram', provider: makeTelegram() });
  if (hasTwilio) autoChain.push({ name: 'twilio', provider: makeTwilio() });
  if (hasSmsRu) autoChain.push({ name: 'smsru', provider: makeSmsRu() });
  if (hasEskiz) autoChain.push({ name: 'eskiz', provider: makeEskiz() });

  if (autoChain.length === 1) {
    console.info(`[Taj Chat] SMS/OTP gateway configured: ${autoChain[0].name}`);
    return autoChain[0].provider;
  }
  if (autoChain.length > 1) {
    console.info(
      `[Taj Chat] SMS/OTP gateways configured (fallback chain): ${autoChain.map((p) => p.name).join(' -> ')}`,
    );
    return new FallbackSmsProvider(autoChain);
  }

  return new DevConsoleSmsProvider();
}

interface ActiveChallenge {
  digest: string;
  expiresAt: number;
  attemptsLeft: number;
  cooldownUntil: number;
  userId?: string;
}

interface ResetTicket {
  userId: string;
  phone: string;
  expiresAt: number;
}

const CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const HOUR_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_REQUESTS_PER_HOUR = 5;
const MAX_VERIFY_ATTEMPTS = 5;
const RESET_TICKET_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_MAP_ENTRIES = 5000;

interface SignupTicket {
  phone: string;
  expiresAt: number;
}

export class OtpManager {
  private readonly provider: SmsProvider;
  private readonly challenges = new Map<string, ActiveChallenge>();
  private readonly hourlyRequests = new Map<string, number[]>();
  private readonly resetTickets = new Map<string, ResetTicket>();
  private readonly signupTickets = new Map<string, SignupTicket>();

  constructor(provider: SmsProvider = new DevConsoleSmsProvider()) {
    this.provider = provider;
  }

  isExternalSmsConfigured(): boolean {
    return !(this.provider instanceof DevConsoleSmsProvider);
  }

  private pruneExpired(now = Date.now()): void {
    for (const [k, item] of this.challenges) {
      if (now > item.expiresAt && now > item.cooldownUntil) {
        this.challenges.delete(k);
      }
    }
    for (const [phone, hits] of this.hourlyRequests) {
      const fresh = hits.filter((ts) => now - ts < HOUR_WINDOW_MS);
      if (fresh.length === 0) {
        this.hourlyRequests.delete(phone);
      } else if (fresh.length !== hits.length) {
        this.hourlyRequests.set(phone, fresh);
      }
    }
    for (const [token, ticket] of this.resetTickets) {
      if (now > ticket.expiresAt) {
        this.resetTickets.delete(token);
      }
    }
    for (const [token, ticket] of this.signupTickets) {
      if (now > ticket.expiresAt) {
        this.signupTickets.delete(token);
      }
    }

    while (this.challenges.size > MAX_OTP_MAP_ENTRIES) {
      const oldest = this.challenges.keys().next().value;
      if (oldest === undefined) break;
      this.challenges.delete(oldest);
    }
    while (this.hourlyRequests.size > MAX_OTP_MAP_ENTRIES) {
      const oldest = this.hourlyRequests.keys().next().value;
      if (oldest === undefined) break;
      this.hourlyRequests.delete(oldest);
    }
    while (this.resetTickets.size > MAX_OTP_MAP_ENTRIES) {
      const oldest = this.resetTickets.keys().next().value;
      if (oldest === undefined) break;
      this.resetTickets.delete(oldest);
    }
    while (this.signupTickets.size > MAX_OTP_MAP_ENTRIES) {
      const oldest = this.signupTickets.keys().next().value;
      if (oldest === undefined) break;
      this.signupTickets.delete(oldest);
    }
  }

  private key(purpose: OtpPurpose, phone: string): string {
    return `${purpose}:${phone}`;
  }

  checkCanRequest(purpose: OtpPurpose, phone: string): { allowed: true } | { allowed: false; code: 'COOLDOWN_ACTIVE' | 'RATE_LIMIT_EXCEEDED'; retryAfterSec: number } {
    const now = Date.now();
    this.pruneExpired(now);
    const existing = this.challenges.get(this.key(purpose, phone));
    if (existing && now < existing.cooldownUntil) {
      return {
        allowed: false,
        code: 'COOLDOWN_ACTIVE',
        retryAfterSec: Math.ceil((existing.cooldownUntil - now) / 1000),
      };
    }

    const recent = (this.hourlyRequests.get(phone) || []).filter((ts) => now - ts < HOUR_WINDOW_MS);
    this.hourlyRequests.set(phone, recent);
    if (recent.length >= MAX_REQUESTS_PER_HOUR) {
      const oldest = recent[0];
      return {
        allowed: false,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSec: Math.max(60, Math.ceil((HOUR_WINDOW_MS - (now - oldest)) / 1000)),
      };
    }

    return { allowed: true };
  }

  recordAttemptRateLimit(phone: string): void {
    const now = Date.now();
    const recent = (this.hourlyRequests.get(phone) || []).filter((ts) => now - ts < HOUR_WINDOW_MS);
    recent.push(now);
    this.hourlyRequests.set(phone, recent);
  }

  setCooldownOnly(purpose: OtpPurpose, phone: string): void {
    const now = Date.now();
    const k = this.key(purpose, phone);
    this.challenges.set(k, {
      digest: '',
      expiresAt: now,
      attemptsLeft: 0,
      cooldownUntil: now + RESEND_COOLDOWN_MS,
    });
  }

  async issueCode(
    purpose: OtpPurpose,
    phone: string,
    userId?: string,
  ): Promise<{ cooldownSec: number; devPreviewCode?: string }> {
    const now = Date.now();
    this.pruneExpired(now);
    this.recordAttemptRateLimit(phone);

    const code = String(crypto.randomInt(100000, 1000000));
    const digest = createOtpDigest(purpose, phone, code);

    const challengeKey = this.key(purpose, phone);
    this.challenges.set(challengeKey, {
      digest,
      expiresAt: now + CODE_TTL_MS,
      attemptsLeft: MAX_VERIFY_ATTEMPTS,
      cooldownUntil: now + RESEND_COOLDOWN_MS,
      userId,
    });

    try {
      const smsResult = await this.provider.sendCode(phone, code, purpose);
      return {
        cooldownSec: Math.round(RESEND_COOLDOWN_MS / 1000),
        devPreviewCode: smsResult.devPreviewCode,
      };
    } catch (err) {
      this.challenges.delete(challengeKey);
      throw err;
    }
  }

  verifyCode(
    purpose: OtpPurpose,
    phone: string,
    codeInput: string,
    expectedUserId?: string,
  ):
    | { ok: true; userId?: string }
    | { ok: false; error: 'CODE_NOT_FOUND' | 'CODE_EXPIRED' | 'CODE_INVALIDATED' | 'INVALID_CODE'; attemptsLeft?: number } {
    const k = this.key(purpose, phone);
    const challenge = this.challenges.get(k);
    const cleanCode = codeInput.trim();

    if (!challenge || !challenge.digest) {
      return { ok: false, error: 'CODE_NOT_FOUND' };
    }
    if (expectedUserId && challenge.userId !== expectedUserId) {
      return { ok: false, error: 'CODE_NOT_FOUND' };
    }
    if (Date.now() > challenge.expiresAt) {
      this.challenges.delete(k);
      return { ok: false, error: 'CODE_EXPIRED' };
    }
    if (challenge.attemptsLeft <= 0) {
      this.challenges.delete(k);
      return { ok: false, error: 'CODE_INVALIDATED' };
    }

    const validFormat = /^\d{6}$/.test(cleanCode);
    const matches = validFormat && verifyOtpDigest(purpose, phone, cleanCode, challenge.digest);

    if (!matches) {
      challenge.attemptsLeft -= 1;
      if (challenge.attemptsLeft <= 0) {
        this.challenges.delete(k);
        return { ok: false, error: 'CODE_INVALIDATED', attemptsLeft: 0 };
      }
      return { ok: false, error: 'INVALID_CODE', attemptsLeft: challenge.attemptsLeft };
    }

    const userId = challenge.userId;
    this.challenges.delete(k);
    return { ok: true, userId };
  }

  issueResetTicket(userId: string, phone: string): string {
    const now = Date.now();
    this.pruneExpired(now);
    const token = crypto.randomBytes(24).toString('base64url');
    this.resetTickets.set(token, {
      userId,
      phone,
      expiresAt: now + RESET_TICKET_TTL_MS,
    });
    return token;
  }

  consumeResetTicket(token: string): ResetTicket | null {
    const ticket = this.resetTickets.get(token);
    if (!ticket) return null;
    this.resetTickets.delete(token);
    if (Date.now() > ticket.expiresAt) return null;
    return ticket;
  }

  issueSignupTicket(phone: string): string {
    const now = Date.now();
    this.pruneExpired(now);
    const token = crypto.randomBytes(24).toString('base64url');
    this.signupTickets.set(token, {
      phone,
      expiresAt: now + RESET_TICKET_TTL_MS,
    });
    return token;
  }

  consumeSignupTicket(token: string): SignupTicket | null {
    const ticket = this.signupTickets.get(token);
    if (!ticket) return null;
    this.signupTickets.delete(token);
    if (Date.now() > ticket.expiresAt) return null;
    return ticket;
  }
}
