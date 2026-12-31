import { ArrowUpRight, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchStarredMessages, unstarMessage } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { StarredMessageItem } from '../types';

interface StarredMessagesModalProps {
  open: boolean;
  t: TranslationDict;
  onClose: () => void;
  onJumpToMessage: (chatId: string, messageId: string) => void;
  onMessageUnstarred?: (chatId: string, messageId: string) => void;
}

function formatMessageSummary(item: StarredMessageItem, t: TranslationDict): string {
  const m = item.message;
  if (m.viewOnce) {
    return m.type === 'video_note' ? t.viewOnceVideoLabel : t.viewOncePhotoLabel;
  }
  if (m.type === 'voice') return t.voiceMessage;
  if (m.type === 'video_note') return t.videoNoteMessage;
  if (m.type === 'image') return m.text || t.photoMessage;
  if (m.type === 'file') return m.fileName || m.text || t.fileMessageLabel;
  if (m.type === 'location') return m.locationName || m.text || t.locationMessageLabel;
  if (m.type === 'contact') return m.contactCard?.displayName || t.contactCardMessageLabel;
  if (m.type === 'poll') return m.poll?.question || t.pollMessageLabel;
  if (m.type === 'sticker') return m.text || t.stickerMessageLabel;
  return m.text;
}

export function StarredMessagesModal({
  open,
  t,
  onClose,
  onJumpToMessage,
  onMessageUnstarred,
}: StarredMessagesModalProps) {
  const [items, setItems] = useState<StarredMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    fetchStarredMessages()
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-500/80" />
            </div>
            <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.starredMessagesTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeButton}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center px-4">
              <Star className="w-10 h-10 text-amber-500/45 mx-auto mb-3" />
              <p className="text-sm text-[var(--tc-text-muted)]">{t.starredEmpty}</p>
            </div>
          ) : (
            items.map((item) => {
              const isBusy = busyId === item.message.id;
              return (
                <div
                  key={item.message.id}
                  className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex items-center gap-1.5 font-semibold text-[var(--tc-accent-cyan)] truncate">
                      <span className="truncate">{item.chatTitle}</span>
                      <span className="text-[var(--tc-text-subtle)]">·</span>
                      <span className="text-[var(--tc-text-muted)] truncate">{item.senderName}</span>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-[var(--tc-text-subtle)] shrink-0">
                      {new Date(item.message.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--tc-text)] break-words line-clamp-3">
                    {formatMessageSummary(item, t)}
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        if (isBusy) return;
                        setBusyId(item.message.id);
                        try {
                          await unstarMessage(item.chatId, item.message.id);
                          setItems((prev) => prev.filter((x) => x.message.id !== item.message.id));
                          onMessageUnstarred?.(item.chatId, item.message.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="min-h-[44px] px-3 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text-muted)] hover:text-amber-500 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {t.unstarMessageAction}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToMessage(item.chatId, item.message.id);
                        onClose();
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl tc-gradient-bg text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 tc-press"
                    >
                      <span>{t.jumpToMessageAction}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
