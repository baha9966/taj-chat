import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type TranslationTarget = 'ru' | 'tg' | 'en' | 'zh-CN';

export const PRIMARY_TRANSLATION_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_TRANSLATION_MODEL = 'gemini-3.1-flash-lite';
export const TRANSLATION_RETRY_DELAYS_MS = [1000, 2000] as const;

export function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isUnavailableOr503Error(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    const str = String(err ?? '');
    return /\b(502|503|504|429)\b/.test(str) || /UNAVAILABLE|RESOURCE_EXHAUSTED|UPSTREAM_TIMEOUT|overloaded/i.test(str);
  }

  const record = err as Record<string, unknown>;
  if (
    record.status === 503 ||
    record.statusCode === 503 ||
    record.code === 503 ||
    record.status === 429 ||
    record.statusCode === 429 ||
    record.code === 429 ||
    record.status === 504 ||
    record.statusCode === 504
  ) {
    return true;
  }

  const nestedError =
    record.error && typeof record.error === 'object'
      ? (record.error as Record<string, unknown>)
      : null;
  if (
    nestedError &&
    (nestedError.code === 503 ||
      nestedError.status === 503 ||
      nestedError.code === 429 ||
      nestedError.status === 429)
  ) {
    return true;
  }

  const textSignals = [
    record.status,
    record.code,
    record.message,
    record.statusText,
    nestedError?.status,
    nestedError?.code,
    nestedError?.message,
  ]
    .filter((val) => val !== undefined && val !== null)
    .map((val) => String(val))
    .join(' ');

  if (
    /\b(502|503|504|429)\b/.test(textSignals) ||
    /UNAVAILABLE|RESOURCE_EXHAUSTED|UPSTREAM_TIMEOUT|overloaded/i.test(textSignals)
  ) {
    return true;
  }

  return false;
}

function formatErrorBrief(err: unknown): string {
  if (err instanceof Error) return err.message.slice(0, 200);
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (rec.message) return String(rec.message).slice(0, 200);
    if (rec.status) return `status=${String(rec.status)}`;
  }
  return String(err ?? 'unknown').slice(0, 200);
}

async function withTimeout<T>(promise: Promise<T>, ms: number, errorCode: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(errorCode)), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function runWith503RetriesAndFallback<T>(options: {
  runPrimary: () => Promise<T>;
  runFallback: () => Promise<T>;
  retryDelaysMs?: readonly number[];
  fallbackRetryDelaysMs?: readonly number[];
  sleep?: (ms: number) => Promise<void>;
}): Promise<{ result: T; source: 'primary' | 'fallback'; primaryAttempts: number }> {
  const delays = options.retryDelaysMs ?? TRANSLATION_RETRY_DELAYS_MS;
  const fallbackDelays = options.fallbackRetryDelaysMs ?? [];
  const wait = options.sleep ?? sleepMs;

  let primaryAttempts = 0;
  let lastPrimaryErr: unknown;

  while (true) {
    primaryAttempts += 1;
    try {
      const result = await options.runPrimary();
      return { result, source: 'primary', primaryAttempts };
    } catch (err) {
      lastPrimaryErr = err;
      const retryIndex = primaryAttempts - 1;
      if (isUnavailableOr503Error(err) && retryIndex < delays.length) {
        await wait(delays[retryIndex]);
        continue;
      }
      break;
    }
  }

  let fallbackAttempts = 0;
  let lastFallbackErr: unknown;
  while (true) {
    fallbackAttempts += 1;
    try {
      const result = await options.runFallback();
      return { result, source: 'fallback', primaryAttempts };
    } catch (err) {
      lastFallbackErr = err;
      const retryIndex = fallbackAttempts - 1;
      if (isUnavailableOr503Error(err) && retryIndex < fallbackDelays.length) {
        await wait(fallbackDelays[retryIndex]);
        continue;
      }
      console.warn(
        `[TajChat] Translation/TTS primary & fallback failed (primary: ${formatErrorBrief(lastPrimaryErr)}; fallback: ${formatErrorBrief(lastFallbackErr)})`,
      );
      throw new Error('TRANSLATION_UNAVAILABLE');
    }
  }
}

export function getTranslationTargetName(target: TranslationTarget): string {
  switch (target) {
    case 'tg':
      return 'Tajik (Тоҷикӣ)';
    case 'ru':
      return 'Russian';
    case 'zh-CN':
      return 'Simplified Chinese (中文（简体）)';
    case 'en':
    default:
      return 'English';
  }
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match ? match[1].trim() : trimmed;
}

async function callGeminiTranslationModel(params: {
  ai: GoogleGenAI;
  model: string;
  thinkingLevel: ThinkingLevel;
  text: string;
  target: TranslationTarget;
}): Promise<string> {
  const targetName = getTranslationTargetName(params.target);
  const response = await withTimeout(
    params.ai.models.generateContent({
      model: params.model,
      contents: params.text,
      config: {
        thinkingConfig: { thinkingLevel: params.thinkingLevel },
        systemInstruction:
          `You are a precise messenger translator. Translate the user's message naturally into ${targetName}. ` +
          `Preserve emojis, names, URLs, numbers, and line breaks. ` +
          `If the message is already primarily in ${targetName}, set sameLanguage=true and return the original text unchanged in translatedText.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sameLanguage: {
              type: Type.BOOLEAN,
              description: `True if the input message is already written in ${targetName}.`,
            },
            translatedText: {
              type: Type.STRING,
              description: `The message translated into ${targetName}, or the original text unchanged if sameLanguage is true.`,
            },
          },
          required: ['sameLanguage', 'translatedText'],
        },
      },
    }),
    15_000,
    'UPSTREAM_TIMEOUT',
  );

  const rawJson = stripJsonFences(response.text ?? '');
  if (!rawJson) {
    throw new Error('TRANSLATION_INVALID_RESPONSE');
  }
  try {
    const parsed = JSON.parse(rawJson) as { sameLanguage?: boolean; translatedText?: string };
    if (parsed.sameLanguage) {
      return params.text;
    }
    if (typeof parsed.translatedText === 'string' && parsed.translatedText.trim().length > 0) {
      return parsed.translatedText;
    }
  } catch {
    // If model returned plain text despite JSON mode, accept non-JSON plain output safely
    if (!rawJson.startsWith('{') && !rawJson.startsWith('[')) {
      return rawJson;
    }
  }
  throw new Error('TRANSLATION_INVALID_RESPONSE');
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&amp;/g, '&');
}

async function callGoogleCloudTranslate(
  apiKey: string,
  text: string,
  target: TranslationTarget,
): Promise<string> {
  const apiUrl = new URL('https://translation.googleapis.com/language/translate/v2');
  apiUrl.searchParams.set('key', apiKey);
  const upstream = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: text, target, format: 'text' }),
  });
  const result = (await upstream.json().catch(() => ({}))) as {
    data?: { translations?: Array<{ translatedText?: unknown }> };
    error?: { code?: number; status?: string; message?: string };
  };
  if (!upstream.ok) {
    const err = new Error(
      `CLOUD_TRANSLATE_${result.error?.status || upstream.status}`,
    ) as Error & { status?: number; code?: unknown };
    err.status = upstream.status;
    err.code = result.error?.status || upstream.status;
    throw err;
  }
  const rawTranslated = result.data?.translations?.[0]?.translatedText;
  if (typeof rawTranslated !== 'string') {
    throw new Error('TRANSLATION_INVALID_RESPONSE');
  }
  return decodeHtmlEntities(rawTranslated);
}

export async function translateTextWithFallback(params: {
  text: string;
  target: TranslationTarget;
  ai: GoogleGenAI | null;
  googleTranslateKey?: string;
}): Promise<string> {
  const { text, target, ai, googleTranslateKey } = params;
  const rawKey = googleTranslateKey?.trim() || '';
  const trimmedKey =
    rawKey && rawKey !== 'ваш_ключ' && !rawKey.startsWith('MY_') ? rawKey : '';

  if (trimmedKey) {
    const { result } = await runWith503RetriesAndFallback({
      runPrimary: () => callGoogleCloudTranslate(trimmedKey, text, target),
      runFallback: () => {
        if (!ai) {
          throw new Error('TRANSLATION_UNAVAILABLE');
        }
        return callGeminiTranslationModel({
          ai,
          model: FALLBACK_TRANSLATION_MODEL,
          thinkingLevel: ThinkingLevel.MINIMAL,
          text,
          target,
        });
      },
      fallbackRetryDelaysMs: [1000],
    });
    return result;
  }

  if (!ai) {
    throw new Error('TRANSLATION_NOT_CONFIGURED');
  }

  const { result } = await runWith503RetriesAndFallback({
    runPrimary: () =>
      callGeminiTranslationModel({
        ai,
        model: PRIMARY_TRANSLATION_MODEL,
        thinkingLevel: ThinkingLevel.LOW,
        text,
        target,
      }),
    runFallback: () =>
      callGeminiTranslationModel({
        ai,
        model: FALLBACK_TRANSLATION_MODEL,
        thinkingLevel: ThinkingLevel.MINIMAL,
        text,
        target,
      }),
    fallbackRetryDelaysMs: [1000],
  });

  return result;
}

export const PRIMARY_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const FALLBACK_TTS_MODEL = 'gemini-3.8-flash-tts';

async function callGeminiTtsModel(params: {
  ai: GoogleGenAI;
  model: string;
  text: string;
  target: TranslationTarget;
}): Promise<{ audioBase64: string; mimeType: string }> {
  const targetName = getTranslationTargetName(params.target);
  const response = await withTimeout(
    params.ai.models.generateContent({
      model: params.model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: params.text,
              speechMetadata: {
                style: `Speak clearly, naturally, and expressively in ${targetName}.`,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    }),
    20_000,
    'UPSTREAM_TIMEOUT',
  );

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const audioPart = parts.find((p) => typeof p.inlineData?.data === 'string' && p.inlineData.data.length > 0);
  const audioBase64 = audioPart?.inlineData?.data;
  if (!audioBase64) {
    throw new Error('TTS_INVALID_RESPONSE');
  }
  const mimeType = audioPart?.inlineData?.mimeType || 'audio/wav';
  return { audioBase64, mimeType };
}

export async function synthesizeSpeechWithFallback(params: {
  text: string;
  target: TranslationTarget;
  ai: GoogleGenAI | null;
}): Promise<{ audioBase64: string; mimeType: string }> {
  const { text, target, ai } = params;
  if (!ai) {
    throw new Error('TTS_NOT_CONFIGURED');
  }

  try {
    const { result } = await runWith503RetriesAndFallback({
      runPrimary: () =>
        callGeminiTtsModel({
          ai,
          model: PRIMARY_TTS_MODEL,
          text,
          target,
        }),
      runFallback: () =>
        callGeminiTtsModel({
          ai,
          model: FALLBACK_TTS_MODEL,
          text,
          target,
        }),
      fallbackRetryDelaysMs: [1000],
    });
    return result;
  } catch (err) {
    if (err instanceof Error && err.message === 'TRANSLATION_UNAVAILABLE') {
      throw new Error('TTS_UNAVAILABLE');
    }
    throw err;
  }
}

export const PRIMARY_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
export const FALLBACK_TRANSCRIBE_MODEL = 'gemini-3.1-flash-lite';

async function callGeminiTranscribeModel(params: {
  ai: GoogleGenAI;
  model: string;
  audioBase64: string;
  mimeType: string;
}): Promise<string> {
  const response = await withTimeout(
    params.ai.models.generateContent({
      model: params.model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.audioBase64,
              },
            },
            {
              text:
                'Transcribe the speech in this voice message accurately in the original spoken language. ' +
                'Return only the plain transcript text without timestamps, speaker labels, quotes, or commentary. ' +
                'If the audio contains no intelligible speech, return an empty string.',
            },
          ],
        },
      ],
    }),
    25_000,
    'UPSTREAM_TIMEOUT',
  );

  return (response.text ?? '').trim();
}

export async function transcribeAudioWithGemini(params: {
  audioBase64: string;
  mimeType: string;
  ai: GoogleGenAI | null;
}): Promise<string> {
  const { audioBase64, mimeType, ai } = params;
  if (!ai) {
    throw new Error('TRANSCRIBE_NOT_CONFIGURED');
  }

  try {
    const { result } = await runWith503RetriesAndFallback({
      runPrimary: () =>
        callGeminiTranscribeModel({
          ai,
          model: PRIMARY_TRANSCRIBE_MODEL,
          audioBase64,
          mimeType,
        }),
      runFallback: () =>
        callGeminiTranscribeModel({
          ai,
          model: FALLBACK_TRANSCRIBE_MODEL,
          audioBase64,
          mimeType,
        }),
      fallbackRetryDelaysMs: [1000],
    });
    return result;
  } catch (err) {
    if (err instanceof Error && err.message === 'TRANSLATION_UNAVAILABLE') {
      throw new Error('TRANSCRIBE_UNAVAILABLE');
    }
    throw err;
  }
}

