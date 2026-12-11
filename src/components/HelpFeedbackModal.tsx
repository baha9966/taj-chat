import {
  Check,
  ChevronDown,
  HelpCircle,
  Mail,
  MessageSquareHeart,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ApiError,
  fetchMyFeedback,
  fetchReleaseConfig,
  submitFeedback,
} from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { FeedbackCategory, FeedbackItem, Language } from '../types';

interface HelpFeedbackModalProps {
  open: boolean;
  lang: Language;
  t: TranslationDict;
  onClose: () => void;
}

function getLocale(lang: Language): string {
  if (lang === 'tj') return 'tg-TJ';
  if (lang === 'en') return 'en-US';
  if (lang === 'zh') return 'zh-CN';
  return 'ru-RU';
}

export function HelpFeedbackModal({ open, lang, t, onClose }: HelpFeedbackModalProps) {
  const [tab, setTab] = useState<'faq' | 'feedback'>('faq');
  const [expandedFaqIdx, setExpandedFaqIdx] = useState<number | null>(0);
  const [supportEmail, setSupportEmail] = useState<string>('');

  const [category, setCategory] = useState<FeedbackCategory>('idea');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState<FeedbackItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setSubmittedNotice(false);

    void fetchReleaseConfig()
      .then((cfg) => {
        if (cfg.supportEmail) setSupportEmail(cfg.supportEmail);
      })
      .catch(() => {});

    setHistoryLoading(true);
    void fetchMyFeedback()
      .then((res) => {
        setHistory(res.items || []);
      })
      .catch(() => {})
      .finally(() => {
        setHistoryLoading(false);
      });
  }, [open]);

  if (!open) return null;

  const faqs = [
    { q: t.faq1Q, a: t.faq1A },
    { q: t.faq2Q, a: t.faq2A },
    { q: t.faq3Q, a: t.faq3A },
    { q: t.faq4Q, a: t.faq4A },
    { q: t.faq5Q, a: t.faq5A },
  ];

  const categories: Array<{ id: FeedbackCategory; label: string }> = [
    { id: 'bug', label: t.feedbackCatBug },
    { id: 'idea', label: t.feedbackCatIdea },
    { id: 'question', label: t.feedbackCatQuestion },
    { id: 'other', label: t.feedbackCatOther },
  ];

  const categoryLabel = (cat: FeedbackCategory): string => {
    if (cat === 'bug') return t.feedbackCatBug;
    if (cat === 'idea') return t.feedbackCatIdea;
    if (cat === 'question') return t.feedbackCatQuestion;
    return t.feedbackCatOther;
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedNotice(false);
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 5) {
      setErrorMsg(t.errors.GENERIC);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitFeedback({
        category,
        subject: subject.trim() || categoryLabel(category),
        message: trimmedMessage,
        rating,
      });
      setHistory((prev) => [res.item, ...prev]);
      setSubject('');
      setMessage('');
      setSubmittedNotice(true);
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = (t.errors as Record<string, string>)[err.code];
        setErrorMsg(mapped || t.errors.GENERIC);
      } else {
        setErrorMsg(t.errors.NETWORK_ERROR);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const locale = getLocale(lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-feedback-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] tc-shadow-card tc-screen-enter overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[var(--tc-border)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <h2
              id="help-feedback-modal-title"
              className="text-base font-extrabold text-[var(--tc-text)] truncate"
            >
              {t.helpFeedbackTitle}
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

        {/* Mode Switcher Tabs */}
        <div className="px-5 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
            <button
              type="button"
              onClick={() => setTab('faq')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all tc-press ${
                tab === 'faq'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.helpFaqTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('feedback')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all tc-press ${
                tab === 'feedback'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              <MessageSquareHeart className="w-3.5 h-3.5 shrink-0" />
              <span>{t.helpFeedbackTab}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4">
          {tab === 'faq' ? (
            <>
              <div className="space-y-2">
                {faqs.map((item, idx) => {
                  const isOpen = expandedFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--tc-surface-2)] transition-colors"
                      >
                        <span className="text-xs sm:text-sm font-bold text-[var(--tc-text)] leading-snug">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--tc-text-muted)] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[var(--tc-accent-cyan)]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 pt-1 text-xs text-[var(--tc-text-muted)] leading-relaxed border-t border-[var(--tc-border)]/70">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {supportEmail && /^[^\s<>@/?#]+@[^\s<>@/?#]+\.[^\s<>@/?#]+$/.test(supportEmail) && (
                <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
                        {t.feedbackSupportEmailLabel}
                      </div>
                      <a
                        href={`mailto:${supportEmail}`}
                        className="text-xs font-bold text-[var(--tc-accent-cyan)] hover:underline truncate block"
                      >
                        {supportEmail}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)]">
                    {t.feedbackCategoryLabel}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {categories.map((cat) => {
                      const active = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap truncate tc-press ${
                            active
                              ? 'tc-gradient-bg text-white border-transparent tc-shadow-glow'
                              : 'bg-[var(--tc-input)] border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[var(--tc-text-muted)]">
                    {t.feedbackRatingLabel}
                  </span>
                  <div className="flex items-center gap-1" role="group" aria-label={t.feedbackRatingLabel}>
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= rating;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
                          aria-label={`${star}`}
                        >
                          <Star
                            className={`w-4 h-4 transition-colors ${
                              active
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-[var(--tc-text-subtle)]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1">
                    {t.feedbackSubjectLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={t.feedbackSubjectPlaceholder}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1">
                    {t.feedbackMessageLabel}
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t.feedbackMessagePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] resize-none"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                    {errorMsg}
                  </div>
                )}

                {submittedNotice && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{t.feedbackSubmittedNotice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{submitting ? '...' : t.feedbackSubmitButton}</span>
                </button>
              </form>

              {/* Submitted History */}
              {(historyLoading || history.length > 0) && (
                <div className="pt-3 border-t border-[var(--tc-border)] space-y-2">
                  <div className="text-xs font-bold text-[var(--tc-text-muted)]">
                    {t.feedbackHistoryTitle}
                  </div>
                  {historyLoading ? (
                    <div className="py-4 text-center text-xs text-[var(--tc-text-subtle)]">...</div>
                  ) : (
                    <div className="space-y-2">
                      {history.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[var(--tc-accent-cyan)]">
                              {categoryLabel(item.category)}
                            </span>
                            <span className="text-[var(--tc-text-subtle)] font-mono-tabular">
                              {new Date(item.createdAt).toLocaleDateString(locale, {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          {item.subject && (
                            <div className="text-xs font-bold text-[var(--tc-text)]">
                              {item.subject}
                            </div>
                          )}
                          <div className="text-xs text-[var(--tc-text-muted)] leading-relaxed break-words">
                            {item.message}
                          </div>
                          {typeof item.rating === 'number' && (
                            <div className="flex items-center gap-0.5 pt-0.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`w-3 h-3 ${
                                    n <= item.rating!
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-[var(--tc-text-subtle)]'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
