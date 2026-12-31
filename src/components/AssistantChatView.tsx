import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sendAssistantMessage } from '../api/client';
import type { Language } from '../types';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  error?: boolean;
  retryPrompt?: string;
}

interface AssistantCopy {
  name: string;
  subtitle: string;
  listPreview: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  inputPlaceholder: string;
  clearTitle: string;
  copyTitle: string;
  copiedLabel: string;
  retryLabel: string;
  thinkingLabel: string;
  genericError: string;
  suggestions: string[];
}

export const ASSISTANT_COPY: Record<Language, AssistantCopy> = {
  ru: {
    name: 'Помощник',
    subtitle: 'Умный помощник в Taj Chat',
    listPreview: 'Задайте любой вопрос — отвечу сразу',
    welcomeTitle: 'Привет! Я Помощник',
    welcomeSubtitle:
      'Спросите что угодно: помогу с текстом, переводом, идеями, рецептами, кодом или просто отвечу на любой вопрос.',
    inputPlaceholder: 'Спросите Помощника...',
    clearTitle: 'Очистить историю',
    copyTitle: 'Скопировать ответ',
    copiedLabel: 'Скопировано',
    retryLabel: 'Повторить',
    thinkingLabel: 'Думает...',
    genericError: 'Не удалось получить ответ. Попробуйте ещё раз.',
    suggestions: [
      'Составь короткое поздравление с днём рождения',
      'Переведи «Как дела?» на таджикский, английский и китайский',
      'Что приготовить на быстрый ужин из курицы и риса?',
      'Объясни простыми словами, как работает инфляция',
    ],
  },
  tj: {
    name: 'Ёвар',
    subtitle: 'Ёвари ҳушманд дар Taj Chat',
    listPreview: 'Ҳар савол дошта бошед, пурсед',
    welcomeTitle: 'Салом! Ман Ёвар ҳастам',
    welcomeSubtitle:
      'Ҳар чизеро пурсед: дар навиштани матн, тарҷума, ғояҳо, пухтупаз ва ҳар саволи дигар кӯмак мекунам.',
    inputPlaceholder: 'Аз Ёвар пурсед...',
    clearTitle: 'Тоза кардани таърих',
    copyTitle: 'Нусхабардории ҷавоб',
    copiedLabel: 'Нусхабардорӣ шуд',
    retryLabel: 'Такрор',
    thinkingLabel: 'Фикр мекунад...',
    genericError: 'Ҷавоб гирифта нашуд. Боз кӯшиш кунед.',
    suggestions: [
      'Табрики кӯтоҳ барои рӯзи таваллуд навис',
      '«Чӣ хел ҳастӣ?»-ро ба русӣ ва англисӣ тарҷума кун',
      'Барои шом аз мурғу биринҷ чӣ пухтан мумкин?',
      'Маслиҳат деҳ, чӣ тавр забони англисиро зуд омӯзам',
    ],
  },
  en: {
    name: 'Assistant',
    subtitle: 'Smart assistant in Taj Chat',
    listPreview: 'Ask any question for an instant answer',
    welcomeTitle: 'Hi! I’m Assistant',
    welcomeSubtitle:
      'Ask anything — writing, translation, ideas, recipes, coding, or everyday questions.',
    inputPlaceholder: 'Ask Assistant...',
    clearTitle: 'Clear history',
    copyTitle: 'Copy reply',
    copiedLabel: 'Copied',
    retryLabel: 'Retry',
    thinkingLabel: 'Thinking...',
    genericError: 'Could not get a reply. Please try again.',
    suggestions: [
      'Write a short friendly birthday message',
      'Translate "How are you?" to Tajik and Russian',
      'Give me a quick dinner idea with chicken and rice',
      'Explain how inflation works in simple words',
    ],
  },
  zh: {
    name: '助手',
    subtitle: 'Taj Chat 智能助手',
    listPreview: '随时提问，即时回答',
    welcomeTitle: '你好！我是助手',
    welcomeSubtitle: '可以问我任何问题：写作、翻译、创意、食谱、编程或日常解答。',
    inputPlaceholder: '向助手提问...',
    clearTitle: '清空记录',
    copyTitle: '复制回答',
    copiedLabel: '已复制',
    retryLabel: '重试',
    thinkingLabel: '正在思考...',
    genericError: '暂时无法获取回复，请重试。',
    suggestions: [
      '帮我写一句简短的生日祝福',
      '把“你好吗？”翻译成俄语和塔吉克语',
      '鸡肉和米饭可以做什么快手晚餐？',
      '用简单的话解释什么是通货膨胀',
    ],
  },
};

const STORAGE_PREFIX = 'tajchat_assistant_history_v1:';
const MAX_STORED_MESSAGES = 60;

function loadHistory(userId: string): AssistantMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is AssistantMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          typeof m.createdAt === 'string',
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function saveHistory(userId: string, messages: AssistantMessage[]) {
  if (typeof window === 'undefined') return;
  try {
    const clean = messages.filter((m) => !m.error).slice(-MAX_STORED_MESSAGES);
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(clean));
  } catch {
    // Ignore storage quota issues
  }
}

function formatTimeShort(iso: string, lang: Language): string {
  try {
    const d = new Date(iso);
    const locale = lang === 'tj' ? 'tg-TJ' : lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en-US' : 'ru-RU';
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export interface AssistantChatViewProps {
  userId: string;
  lang: Language;
  onBack?: () => void;
  showMobileBack?: boolean;
}

export function AssistantChatView({
  userId,
  lang,
  onBack,
  showMobileBack = true,
}: AssistantChatViewProps) {
  const copy = ASSISTANT_COPY[lang] || ASSISTANT_COPY.ru;
  const [messages, setMessages] = useState<AssistantMessage[]>(() => loadHistory(userId));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastUserMsgRef = useRef<HTMLDivElement | null>(null);
  const lastReplyRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastMessageCountRef = useRef(0);

  useEffect(() => {
    setMessages(loadHistory(userId));
    lastMessageCountRef.current = 0;
  }, [userId]);

  useEffect(() => {
    saveHistory(userId, messages);
  }, [userId, messages]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const prevCount = lastMessageCountRef.current;
    lastMessageCountRef.current = messages.length;

    if (messages.length === 0) return;

    const lastMsg = messages[messages.length - 1];
    // On user send or thinking indicator, scroll cleanly to bottom inside the container only
    if (sending || lastMsg.role === 'user') {
      container.scrollTo({ top: container.scrollHeight, behavior: prevCount === 0 ? 'auto' : 'smooth' });
      return;
    }

    // When a new assistant reply arrives, keep the reply top (and the question if both fit) visible
    if (lastMsg.role === 'assistant' && prevCount > 0 && lastReplyRef.current) {
      const containerRect = container.getBoundingClientRect();
      const targetEl = lastUserMsgRef.current || lastReplyRef.current;
      const targetRect = targetEl.getBoundingClientRect();
      const replyRect = lastReplyRef.current.getBoundingClientRect();
      const combinedHeight = replyRect.bottom - targetRect.top;

      if (combinedHeight + 24 <= containerRect.height) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      } else {
        const replyOffset =
          lastReplyRef.current.getBoundingClientRect().top -
          containerRect.top +
          container.scrollTop -
          16;
        container.scrollTo({ top: Math.max(0, replyOffset), behavior: 'smooth' });
      }
      return;
    }

    // Initial load of saved history: jump to bottom
    container.scrollTo({ top: container.scrollHeight, behavior: 'auto' });
  }, [messages, sending]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  async function submitPrompt(rawText: string, options?: { skipUserBubble?: boolean; replaceErrorId?: string }) {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const historySnapshot = messages
      .filter((m) => !m.error && m.id !== options?.replaceErrorId)
      .slice(-16)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: AssistantMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    setInput('');
    setSending(true);
    setMessages((prev) => {
      const base = options?.replaceErrorId
        ? prev.filter((m) => m.id !== options.replaceErrorId)
        : prev;
      return options?.skipUserBubble ? base : [...base, userMsg];
    });

    try {
      const res = await sendAssistantMessage({
        message: trimmed,
        history: historySnapshot,
        lang,
      });
      const replyMsg: AssistantMessage = {
        id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        text: res.reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch (err) {
      const serverMessage =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : '';
      const errMsg: AssistantMessage = {
        id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        text: serverMessage || copy.genericError,
        createdAt: new Date().toISOString(),
        error: true,
        retryPrompt: trimmed,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt(input);
    }
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleClear() {
    setMessages([]);
    saveHistory(userId, []);
  }

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden bg-[var(--tc-bg)]">
      {/* Header */}
      <header className="relative z-20 shrink-0 min-h-[54px] px-3 py-2 bg-[var(--tc-surface)] border-b border-[var(--tc-border)] shadow-sm flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {showMobileBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] tc-press cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="w-10 h-10 rounded-full tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-[var(--tc-text)] truncate leading-tight">
              {copy.name}
            </div>
            <div className="text-[11.5px] font-medium text-[var(--tc-accent-cyan)] truncate leading-tight mt-0.5">
              {sending ? copy.thinkingLabel : copy.subtitle}
            </div>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            title={copy.clearTitle}
            aria-label={copy.clearTitle}
            className="w-9 h-9 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-2)] text-[var(--tc-text-muted)] hover:text-red-500 hover:border-red-500/40 flex items-center justify-center tc-press cursor-pointer shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </header>

      {/* Message stream */}
      <div
        ref={scrollContainerRef}
        className="relative z-0 flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-5 py-4 space-y-3"
      >
        {messages.length === 0 ? (
          <div className="max-w-md mx-auto py-6 sm:py-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-3xl tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--tc-text)]">
              {copy.welcomeTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--tc-text-muted)] mt-1.5 leading-relaxed max-w-sm">
              {copy.welcomeSubtitle}
            </p>

            <div className="mt-6 w-full grid grid-cols-1 gap-2 text-left">
              {copy.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={sending}
                  onClick={() => void submitPrompt(suggestion)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)] text-[13px] font-medium text-[var(--tc-text)] transition-colors cursor-pointer tc-press flex items-center gap-2.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="min-w-0 leading-snug">{suggestion}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-3">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLastReply = idx === messages.length - 1 && !isUser;
              const isLastUser =
                isUser &&
                (idx === messages.length - 1 ||
                  (idx === messages.length - 2 && messages[messages.length - 1].role === 'assistant'));
              return (
                <div
                  key={msg.id}
                  ref={isLastReply ? lastReplyRef : isLastUser ? lastUserMsgRef : undefined}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      isUser
                        ? 'tc-gradient-bg text-white rounded-br-md'
                        : msg.error
                          ? 'bg-red-500/10 border border-red-500/35 text-red-700 dark:text-red-200 rounded-bl-md'
                          : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text)] rounded-bl-md'
                    }`}
                  >
                    {msg.error && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.name}</span>
                      </div>
                    )}
                    <div className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </div>
                    <div
                      className={`mt-1.5 flex items-center justify-between gap-3 text-[10px] ${
                        isUser ? 'text-white/75' : 'text-[var(--tc-text-subtle)]'
                      }`}
                    >
                      <span className="font-mono-tabular">
                        {formatTimeShort(msg.createdAt, lang)}
                      </span>
                      {!isUser && !msg.error && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.id, msg.text)}
                          title={copy.copyTitle}
                          className="inline-flex items-center gap-1 hover:text-[var(--tc-accent-cyan)] cursor-pointer tc-press font-semibold"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{copy.copiedLabel}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{copy.copyTitle}</span>
                            </>
                          )}
                        </button>
                      )}
                      {msg.error && msg.retryPrompt && (
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() =>
                            void submitPrompt(msg.retryPrompt!, {
                              skipUserBubble: true,
                              replaceErrorId: msg.id,
                            })
                          }
                          className="inline-flex items-center gap-1 font-bold underline cursor-pointer tc-press"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{copy.retryLabel}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md bg-[var(--tc-surface)] border border-[var(--tc-border)] px-3.5 py-2.5 inline-flex items-center gap-2 text-xs font-medium text-[var(--tc-text-muted)]">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] animate-pulse" />
                  <span>{copy.thinkingLabel}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="relative z-20 shrink-0 px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] bg-[var(--tc-surface)] border-t border-[var(--tc-border)]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPrompt(input);
          }}
          className="max-w-2xl mx-auto flex items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={copy.inputPlaceholder}
            disabled={sending}
            className="flex-1 min-h-[42px] max-h-[128px] px-4 py-2.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-[14px] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] resize-none leading-snug"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            aria-label="Send"
            className="w-[42px] h-[42px] rounded-full tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center shrink-0 cursor-pointer tc-press disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
