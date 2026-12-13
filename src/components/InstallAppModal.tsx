import { Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { TajChatLogo } from './TajChatLogo';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  t: TranslationDict;
  isIOS: boolean;
  isAndroid: boolean;
  canInstallNative: boolean;
  onPromptInstall: () => Promise<boolean>;
}

export function InstallAppModal({
  open,
  onClose,
  t,
  isIOS,
  isAndroid,
  canInstallNative,
  onPromptInstall,
}: InstallAppModalProps) {
  if (!open) return null;

  const deviceInstruction = isIOS
    ? t.installIosSteps
    : isAndroid
      ? t.installModalAndroidSteps
      : t.installModalDesktopSteps;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 sm:p-6 space-y-4 tc-shadow-card tc-screen-enter"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TajChatLogo
              size={44}
              className="rounded-2xl tc-shadow-glow shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[var(--tc-text)] truncate">
                {t.installModalTitle}
              </h3>
              <p className="text-xs text-[var(--tc-text-muted)] leading-snug mt-0.5">
                {t.installSectionHint}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeButton}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {canInstallNative && (
          <button
            type="button"
            onClick={async () => {
              const accepted = await onPromptInstall();
              if (accepted) onClose();
            }}
            className="w-full min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{t.installAppButton}</span>
          </button>
        )}

        <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-4 flex items-start gap-3">
          {isIOS ? (
            <Share className="w-5 h-5 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
          ) : isAndroid ? (
            <Smartphone className="w-5 h-5 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
          ) : (
            <Monitor className="w-5 h-5 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1.5 min-w-0">
            {isIOS && (
              <div className="text-xs font-bold text-[var(--tc-text)]">
                {t.installIosHint}
              </div>
            )}
            <p className="text-xs text-[var(--tc-text)] leading-relaxed">
              {deviceInstruction}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[var(--tc-text-muted)] leading-relaxed px-1">
          {t.installModalOpenInBrowserNote}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 text-xs font-semibold text-[var(--tc-text)] cursor-pointer tc-press"
        >
          {t.closeButton}
        </button>
      </div>
    </div>
  );
}
