import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Link2, QrCode, RefreshCw, Share2, Trash2, X } from 'lucide-react';
import { generateChatInvite, revokeChatInvite } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { ChatSummary } from '../types';
import { getPublicShareOrigin } from '../utils/publicOrigin';

interface QrInviteModalProps {
  open: boolean;
  mode: 'profile' | 'chat';
  username?: string;
  displayName: string;
  chat?: ChatSummary | null;
  canManageInvite?: boolean;
  t: TranslationDict;
  onChatUpdated?: (chat: ChatSummary) => void;
  onClose: () => void;
}

export const QrInviteModal: React.FC<QrInviteModalProps> = ({
  open,
  mode,
  username,
  displayName,
  chat,
  canManageInvite = false,
  t,
  onChatUpdated,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const inviteUrl = useMemo(() => {
    const origin = getPublicShareOrigin();
    if (!origin) return '';
    if (mode === 'profile') {
      const clean = (username || '').trim();
      return clean ? `${origin}/?u=${encodeURIComponent(clean)}` : '';
    }
    if (chat?.inviteCode) {
      return `${origin}/?join=${encodeURIComponent(chat.inviteCode)}`;
    }
    return '';
  }, [mode, username, chat?.inviteCode]);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (mode === 'chat' && chat && !chat.inviteCode && canManageInvite) {
      let cancelled = false;
      setBusy(true);
      generateChatInvite(chat.id, false)
        .then((res) => {
          if (!cancelled) {
            onChatUpdated?.(res.chat);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setErrorMsg(t.errors.GENERIC);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setBusy(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }
  }, [open, mode, chat?.id, chat?.inviteCode, canManageInvite]);

  useEffect(() => {
    if (!open || !inviteUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(inviteUrl, {
      width: 260,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, inviteUrl]);

  if (!open) return null;

  const title = mode === 'profile' ? t.myQrCodeTitle : t.groupInviteTitle;
  const hint = mode === 'profile' ? t.myQrCodeHint : t.groupInviteHint;
  const subtitle = mode === 'profile' ? `@${username || ''}` : chat?.title || displayName;

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleNativeShare = async () => {
    if (!inviteUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: subtitle,
        text: hint,
        url: inviteUrl,
      });
    } catch {
      // Cancelled
    }
  };

  const handleGenerateOrReset = async (reset: boolean) => {
    if (!chat) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await generateChatInvite(chat.id, reset);
      onChatUpdated?.(res.chat);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    if (!chat) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await revokeChatInvite(chat.id);
      onChatUpdated?.(res.chat);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--tc-border)] bg-[var(--tc-surface)] text-[var(--tc-text)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[var(--tc-accent-soft)] text-[var(--tc-accent)] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </span>
            <h3 className="text-base font-bold truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeButton}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-soft)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">{hint}</p>

          <div className="flex flex-col items-center justify-center py-2">
            {qrDataUrl ? (
              <div className="bg-white p-4 rounded-3xl shadow-md border border-slate-200 flex flex-col items-center">
                <img
                  src={qrDataUrl}
                  alt={subtitle}
                  className="w-52 h-52 sm:w-56 sm:h-56 object-contain rounded-xl"
                />
                <div className="mt-2.5 text-center max-w-[220px]">
                  <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
                  <p className="text-xs font-medium text-slate-500 truncate">{subtitle}</p>
                </div>
              </div>
            ) : (
              <div className="w-60 h-60 rounded-3xl border border-dashed border-[var(--tc-border)] bg-[var(--tc-surface-soft)] flex flex-col items-center justify-center p-4 text-center">
                <Link2 className="w-8 h-8 text-[var(--tc-text-muted)] mb-2" />
                <p className="text-xs text-[var(--tc-text-muted)]">
                  {busy ? '...' : t.inviteInvalidNotice}
                </p>
                {mode === 'chat' && canManageInvite && chat && !chat.inviteCode && !busy && (
                  <button
                    type="button"
                    onClick={() => handleGenerateOrReset(false)}
                    className="mt-3 min-h-[44px] px-4 rounded-xl bg-[var(--tc-accent)] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {t.generateInviteButton}
                  </button>
                )}
              </div>
            )}
          </div>

          {inviteUrl && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-input-bg)] px-3 py-2">
                <Link2 className="w-4 h-4 text-[var(--tc-text-muted)] shrink-0" />
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full bg-transparent text-xs text-[var(--tc-text)] outline-none font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--tc-accent)] hover:bg-[var(--tc-accent-hover)] text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? t.linkCopiedNotice : t.copyLinkButton}</span>
                </button>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    aria-label="Share"
                    className="min-h-[44px] px-4 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] hover:opacity-90 text-[var(--tc-text)] text-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === 'chat' && canManageInvite && chat && chat.inviteCode && (
            <div className="pt-2 border-t border-[var(--tc-border)] flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleGenerateOrReset(true)}
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] hover:opacity-90 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                <span>{t.resetInviteButton}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleRevoke}
                className="min-h-[44px] px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/15 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.revokeInviteButton}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-400 text-center">{errorMsg}</p>
          )}
        </div>
      </div>
    </div>
  );
};
