import { BellRing, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';

interface NotificationPermissionModalProps {
  open: boolean;
  loading?: boolean;
  t: TranslationDict;
  onEnable: () => void;
  onLater: () => void;
}

export function NotificationPermissionModal({
  open,
  loading = false,
  t,
  onEnable,
  onLater,
}: NotificationPermissionModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tc-notif-modal-title"
    >
      <div className="w-full max-w-sm rounded-[26px] bg-[var(--tc-surface)] border border-[var(--tc-border-strong)] p-6 tc-shadow-card space-y-5 tc-screen-enter">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center shrink-0">
            <BellRing className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onLater}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
            aria-label={t.notifLaterButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <h2 id="tc-notif-modal-title" className="text-lg font-extrabold text-[var(--tc-text)]">
            {t.notifPromptTitle}
          </h2>
          <p className="text-sm text-[var(--tc-text-muted)] leading-relaxed">
            {t.notifPromptBody}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onLater}
            disabled={loading}
            className="flex-1 min-h-[46px] rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:opacity-90 text-sm font-semibold text-[var(--tc-text)] transition-opacity cursor-pointer tc-press"
          >
            {t.notifLaterButton}
          </button>
          <button
            type="button"
            onClick={onEnable}
            disabled={loading}
            className="flex-1 min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow text-sm font-bold text-white disabled:opacity-60 cursor-pointer tc-press"
          >
            {loading ? '...' : t.notifEnableButton}
          </button>
        </div>
      </div>
    </div>
  );
}
