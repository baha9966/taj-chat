import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { TranslationTarget } from './translate.ts';

const PRIMARY_SUMMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_SUMMARY_MODEL = 'gemini-3.1-flash-lite';
const SUMMARY_TIMEOUT_MS = 20_000;

let cachedAi: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getSummaryAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedApiKey = apiKey;
  }
  return cachedAi;
}

function getSummaryLanguageLabel(target: TranslationTarget): string {
  if (target === 'tg') return 'Tajik (Тоҷикӣ)';
  if (target === 'en') return 'English';
  if (target === 'zh-CN') return 'Simplified Chinese (简体中文)';
  return 'Russian (Русский)';
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label}_TIMEOUT`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function isRetryableUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (status === 503 || status === 429 || status === 500) return true;
  return /\b(503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand|try again)\b/i.test(msg);
}

export interface SummaryTranscriptEntry {
  senderName: string;
  text: string;
  timestamp: string;
}

export async function summarizeChatWithGemini(
  chatTitle: string,
  entries: SummaryTranscriptEntry[],
  targetLang: TranslationTarget,
): Promise<string> {
  const ai = getSummaryAi();
  if (!ai) {
    throw new Error('SUMMARY_NOT_CONFIGURED');
  }

  if (entries.length === 0) {
    throw new Error('NO_MESSAGES_TO_SUMMARIZE');
  }

  const targetLanguage = getSummaryLanguageLabel(targetLang);
  const formattedTranscript = entries
    .slice(-80)
    .map((e) => `[${e.timestamp.slice(11, 16)}] ${e.senderName}: ${e.text}`)
    .join('\n')
    .slice(0, 14_000);

  const systemInstruction =
    `You summarize messenger conversations for a user catching up on chat history.\n` +
    `Write a clear, concise summary in ${targetLanguage}.\n` +
    `Format as 3 to 6 concise bullet points starting with "• ".\n` +
    `Highlight key topics, decisions, questions asked, and any next steps or plans.\n` +
    `Do not invent facts not present in the transcript. Keep it crisp and scannable.`;

  const prompt = `Chat: ${chatTitle || 'Conversation'}\n\nMessages:\n${formattedTranscript}`;

  const tryModel = async (model: string, thinkingLevel: ThinkingLevel) => {
    return withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
        },
      }),
      SUMMARY_TIMEOUT_MS,
      'SUMMARY',
    );
  };

  let response;
  try {
    try {
      response = await tryModel(PRIMARY_SUMMARY_MODEL, ThinkingLevel.LOW);
    } catch (err) {
      if (isRetryableUpstreamError(err)) {
        await new Promise((r) => setTimeout(r, 900));
        try {
          response = await tryModel(PRIMARY_SUMMARY_MODEL, ThinkingLevel.LOW);
        } catch {
          response = await tryModel(FALLBACK_SUMMARY_MODEL, ThinkingLevel.MINIMAL);
        }
      } else {
        throw err;
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`SUMMARY_UPSTREAM_FAILED:${message}`);
  }

  const out = (response?.text ?? '').trim();
  if (!out) {
    throw new Error('SUMMARY_EMPTY_RESPONSE');
  }
  return out;
}
