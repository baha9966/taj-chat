import { Loader2, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, summarizeChat } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { Language, TranslationLanguage } from '../types';

interface ChatSummaryModalProps {
  open: boolean;
  chatId: string;
  chatTitle: string;
  hasUnread: boolean;
  lang: Language;
  t: TranslationDict;
  onClose: () => void;
}

function mapUiLangToTranslationLang(lang: Language): TranslationLanguage {
  if (lang === 'tj') return 'tg';
  if (lang === 'en') return 'en';
  if (lang === 'zh') return 'zh-CN';
  return 'ru';
}

export function ChatSummaryModal({
  open,
  chatId,
  chatTitle,
  hasUnread,
  lang,
  t,
  onClose,
}: ChatSummaryModalProps) {
  const [onlyUnread, setOnlyUnread] = useState(hasUnread);
  const [loading, setLoading] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [messageCount, setMessageCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setOnlyUnread(hasUnread);
  }, [open, hasUnread, chatId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setSummaryText('');
    setErrorMsg('');

    summarizeChat(chatId, {
      targetLang: mapUiLangToTranslationLang(lang),
      onlyUnread,
    })
      .then((res) => {
        if (!cancelled) {
          setSummaryText(res.summary);
          setMessageCount(res.messageCount);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.code === 'NO_MESSAGES_TO_SUMMARIZE') {
            setErrorMsg(t.aiSummaryEmpty);
          } else {
            setErrorMsg(t.aiSummaryUnavailable);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, chatId, onlyUnread, lang, t]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.aiSummaryTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[85vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl tc-gradient-bg text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
                {t.aiSummaryTitle}
              </h2>
              <p className="text-xs text-[var(--tc-text-muted)] truncate">{chatTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 pt-3 pb-2 border-b border-[var(--tc-border)]">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
            <button
              type="button"
              onClick={() => setOnlyUnread(false)}
              className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all cursor-pointer tc-press ${
                !onlyUnread
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              {t.aiSummaryRecentTab}
            </button>
            <button
              type="button"
              onClick={() => setOnlyUnread(true)}
              className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all cursor-pointer tc-press ${
                onlyUnread
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              {t.aiSummaryUnreadTab}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-[var(--tc-accent-cyan)]" />
              <p className="text-sm font-medium text-[var(--tc-text-muted)]">
                {t.aiSummaryLoading}
              </p>
            </div>
          ) : errorMsg ? (
            <div className="rounded-2xl bg-amber-500/12 border border-amber-500/35 p-4 text-sm text-amber-800 dark:text-amber-200 leading-relaxed">
              {errorMsg}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-4 text-sm text-[var(--tc-text)] leading-relaxed whitespace-pre-wrap">
                {summaryText}
              </div>
              {messageCount > 0 && (
                <div className="text-xs text-[var(--tc-text-muted)]">
                  {t.aiSummaryMessagesCount}{' '}
                  <span className="font-mono-tabular font-semibold">{messageCount}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
