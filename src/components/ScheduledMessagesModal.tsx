import { CalendarClock, Clock, Send, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  cancelScheduledMessage,
  fetchScheduledMessages,
  scheduleMessage,
} from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { Language, ScheduledMessageItem } from '../types';

interface ScheduledMessagesModalProps {
  open: boolean;
  chatId: string;
  draftText: string;
  canPost: boolean;
  lang: Language;
  t: TranslationDict;
  onClose: () => void;
  onScheduledCreated: () => void;
}

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function ScheduledMessagesModal({
  open,
  chatId,
  draftText,
  canPost,
  lang,
  t,
  onClose,
  onScheduledCreated,
}: ScheduledMessagesModalProps) {
  const [items, setItems] = useState<ScheduledMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [messageText, setMessageText] = useState(draftText);
  const [dateTimeValue, setDateTimeValue] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 15 * 60_000)),
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setMessageText(draftText);
    setDateTimeValue(toLocalDateTimeInputValue(new Date(Date.now() + 15 * 60_000)));
    setErrorMsg('');
    let cancelled = false;
    setLoading(true);
    fetchScheduledMessages(chatId)
      .then((res) => {
        if (!cancelled) setItems(res.scheduled);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, chatId, draftText]);

  if (!open) return null;

  const locale = lang === 'tj' ? 'tg-TJ' : lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'ru-RU';

  function applyPreset(minutesFromNow?: number, tomorrowNineAm?: boolean) {
    const target = new Date();
    if (tomorrowNineAm) {
      target.setDate(target.getDate() + 1);
      target.setHours(9, 0, 0, 0);
    } else if (minutesFromNow) {
      target.setTime(Date.now() + minutesFromNow * 60_000);
    }
    setDateTimeValue(toLocalDateTimeInputValue(target));
    setErrorMsg('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canPost || submitting) return;
    const cleanText = messageText.trim();
    if (!cleanText) return;
    const parsedMs = new Date(dateTimeValue).getTime();
    if (!Number.isFinite(parsedMs) || parsedMs < Date.now() + 20_000) {
      setErrorMsg(t.scheduledInvalidTimeNotice);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await scheduleMessage(chatId, {
        type: 'text',
        text: cleanText,
        scheduledFor: new Date(parsedMs).toISOString(),
      });
      setItems((prev) =>
        [...prev, res.scheduled].sort(
          (a, b) => Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor),
        ),
      );
      setMessageText('');
      onScheduledCreated();
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelItem(id: string) {
    try {
      await cancelScheduledMessage(chatId, id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setErrorMsg(t.errors.GENERIC);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.scheduledModalTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="w-5 h-5 text-[var(--tc-accent-cyan)]" />
            <h2 className="text-base font-extrabold text-[var(--tc-text)]">
              {t.scheduledModalTitle}
            </h2>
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

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {canPost && (
            <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-3.5">
              <textarea
                rows={2}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={t.messagePlaceholder}
                className="w-full rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3 py-2 text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] resize-none"
              />

              <div>
                <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1">
                  {t.scheduleDateTimeLabel}
                </label>
                <input
                  type="datetime-local"
                  value={dateTimeValue}
                  onChange={(e) => setDateTimeValue(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs sm:text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset(15)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[11px] font-semibold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                >
                  {t.schedulePreset15m}
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(60)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[11px] font-semibold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                >
                  {t.schedulePreset1h}
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(undefined, true)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[11px] font-semibold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                >
                  {t.schedulePresetTomorrow}
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !messageText.trim()}
                className="w-full min-h-[44px] rounded-xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? '...' : t.scheduleConfirmButton}</span>
              </button>
            </form>
          )}

          <div className="space-y-2">
            {loading ? (
              <div className="py-8 text-center text-sm text-[var(--tc-text-muted)]">...</div>
            ) : items.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--tc-text-muted)]">
                {t.scheduledEmpty}
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--tc-accent-cyan)]">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{new Date(item.scheduledFor).toLocaleString(locale)}</span>
                    </div>
                    <p className="text-sm text-[var(--tc-text)] mt-1 break-words">{item.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCancelItem(item.id)}
                    className="min-w-[36px] min-h-[36px] rounded-xl text-rose-500 hover:bg-rose-500/12 flex items-center justify-center shrink-0 cursor-pointer tc-press"
                    aria-label={t.deleteMessage}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
