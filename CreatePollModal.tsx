import { BarChart3, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { TranslationDict } from '../i18n/translations';

interface CreatePollModalProps {
  open: boolean;
  t: TranslationDict;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: { question: string; multipleChoice: boolean; options: string[] }) => Promise<void>;
}

export function CreatePollModal({ open, t, submitting, onClose, onSubmit }: CreatePollModalProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [multipleChoice, setMultipleChoice] = useState(false);

  if (!open) return null;

  const validOptions = options.map((o) => o.trim()).filter(Boolean);
  const canSubmit = question.trim().length > 0 && validOptions.length >= 2 && !submitting;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    await onSubmit({
      question: question.trim(),
      multipleChoice,
      options: validOptions,
    });
    setQuestion('');
    setOptions(['', '']);
    setMultipleChoice(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.createPollTitle}
    >
      <div className="w-full max-w-md rounded-[26px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[var(--tc-text)] truncate">{t.createPollTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
            aria-label={t.closeButton}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
              {t.pollQuestionLabel}
            </label>
            <input
              type="text"
              required
              maxLength={280}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.pollQuestionPlaceholder}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--tc-text-muted)]">
              {t.pollOptionsLabel}
            </label>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={120}
                    value={opt}
                    onChange={(e) =>
                      setOptions((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                    }
                    placeholder={`${t.pollOptionPlaceholder} ${idx + 1}`}
                    className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                      className="min-w-[44px] min-h-[44px] rounded-2xl text-red-500 hover:bg-red-500/12 flex items-center justify-center cursor-pointer"
                      aria-label={t.deleteMessage}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {options.length < 8 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => [...prev, ''])}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan-soft)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.pollAddOption}</span>
              </button>
            )}
          </div>

          <label className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-3 cursor-pointer">
            <span className="text-xs font-semibold text-[var(--tc-text)]">{t.pollMultiChoiceLabel}</span>
            <input
              type="checkbox"
              checked={multipleChoice}
              onChange={(e) => setMultipleChoice(e.target.checked)}
              className="w-4 h-4 accent-teal-600 cursor-pointer"
            />
          </label>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-2xl bg-[var(--tc-surface-2)] text-sm font-semibold text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer whitespace-nowrap"
            >
              {t.cancelButton}
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap tc-press"
            >
              {submitting ? '...' : t.pollCreateButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
