import { Check, Forward, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ApiError, forwardMessage } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { ChatSummary, MessageItem } from '../types';
import { Avatar } from './Avatar';

interface ForwardMessageModalProps {
  open: boolean;
  message: MessageItem | null;
  chats: ChatSummary[];
  currentUserId: string;
  t: TranslationDict;
  onClose: () => void;
  onForwardComplete: (createdMessages: MessageItem[]) => void;
}

function getChatTitle(chat: ChatSummary, currentUserId: string, t: TranslationDict): string {
  if (chat.type === 'saved') return t.savedMessagesTitle;
  if (chat.type === 'group') return chat.title || t.groupChatMode;
  if (chat.type === 'channel') return chat.title || t.channelChatMode;
  const peer = chat.participants.find((p) => p.id !== currentUserId) || chat.participants[0];
  return peer?.displayName || t.appName;
}

function getPreviewSnippet(msg: MessageItem | null, t: TranslationDict): string {
  if (!msg) return '';
  if (msg.type === 'voice') return `🎤 ${t.replyVoiceLabel}`;
  if (msg.type === 'video_note') return `🎥 ${t.videoNoteMessage}`;
  if (msg.type === 'image') return msg.text ? `📷 ${msg.text}` : `📷 ${t.replyPhotoLabel}`;
  if (msg.type === 'file') return `📎 ${msg.fileName || msg.text || t.replyFileLabel}`;
  if (msg.type === 'location') return `📍 ${msg.locationName || msg.text || t.replyLocationLabel}`;
  if (msg.type === 'sticker') return `✨ ${msg.text || t.stickerTabLabel}`;
  if (msg.type === 'poll') return `📊 ${msg.poll?.question || t.pollMessageLabel}`;
  return msg.text || '';
}

export function ForwardMessageModal({
  open,
  message,
  chats,
  currentUserId,
  t,
  onClose,
  onForwardComplete,
}: ForwardMessageModalProps) {
  const [query, setQuery] = useState('');
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedChatIds([]);
      setErrorMsg('');
    }
  }, [open, message?.id]);

  const filteredChats = useMemo(() => {
    const writableChats = chats.filter((c) => {
      if (c.type !== 'channel') return true;
      return c.createdBy === currentUserId || (c.adminIds || []).includes(currentUserId);
    });
    const q = query.trim().toLowerCase();
    if (!q) return writableChats;
    return writableChats.filter((c) => getChatTitle(c, currentUserId, t).toLowerCase().includes(q));
  }, [chats, query, currentUserId, t]);

  if (!open || !message) return null;

  function toggleChat(chatId: string) {
    setSelectedChatIds((prev) =>
      prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [...prev, chatId],
    );
  }

  async function handleConfirm() {
    if (!message || selectedChatIds.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await forwardMessage(message.id, message.chatId, selectedChatIds);
      onForwardComplete(res.messages);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONTACT_BLOCKED') {
        setErrorMsg(t.blockedContactStatus);
      } else {
        setErrorMsg(t.errors.GENERIC);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="forward-modal-title"
        className="w-full sm:max-w-md bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Forward className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
            <h2 id="forward-modal-title" className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.forwardModalTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-[var(--tc-border)]">
          <div className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3.5 py-2 text-xs text-[var(--tc-text-muted)] truncate">
            {getPreviewSnippet(message, t)}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.forwardSelectChatsHint}
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
            />
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-200">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--tc-border)] px-2 py-2">
          {filteredChats.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">
              {t.searchNoMatches}
            </div>
          ) : (
            filteredChats.map((c) => {
              const title = getChatTitle(c, currentUserId, t);
              const peer =
                c.type === 'direct'
                  ? c.participants.find((p) => p.id !== currentUserId)
                  : undefined;
              const selected = selectedChatIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => toggleChat(c.id)}
                  className="w-full min-h-[60px] flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left transition-colors cursor-pointer tc-press"
                >
                  <Avatar
                    name={title}
                    imageUrl={peer?.avatarUrl}
                    color={peer?.avatarColor || c.avatarColor}
                    size="md"
                    isOnline={Boolean(peer?.isOnline)}
                    isSaved={c.type === 'saved'}
                    isGroup={c.type === 'group' || c.type === 'channel'}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[var(--tc-text)] truncate">{title}</div>
                    {(c.type === 'group' || c.type === 'channel') && (
                      <div className="text-xs text-[var(--tc-text-muted)]">
                        {c.participants.length} {c.type === 'channel' ? t.channelSubscribersCount : t.membersCount}
                      </div>
                    )}
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                      selected
                        ? 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                        : 'border-[var(--tc-border-strong)] text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-[var(--tc-border)] bg-[var(--tc-surface-elevated)]">
          <button
            type="button"
            disabled={submitting || selectedChatIds.length === 0}
            onClick={() => void handleConfirm()}
            className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-45 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Forward className="w-4 h-4" />
            <span>
              {submitting ? '...' : t.forwardConfirmButton}
              {selectedChatIds.length > 0 ? ` (${selectedChatIds.length})` : ''}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
