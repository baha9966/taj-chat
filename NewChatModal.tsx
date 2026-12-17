import { Check, Megaphone, Phone, Search, Share, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, createChat, searchUsers } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { ChatSummary, UserPublic } from '../types';
import { isPhoneSearchQuery } from '../utils/phone';
import { getPublicShareOrigin } from '../utils/publicOrigin';
import { Avatar } from './Avatar';

interface NewChatModalProps {
  open: boolean;
  onClose: () => void;
  t: TranslationDict;
  onChatCreated: (chat: ChatSummary) => void;
  directoryVersion?: number;
}

export function NewChatModal({ open, onClose, t, onChatCreated, directoryVersion = 0 }: NewChatModalProps) {
  const [mode, setMode] = useState<'direct' | 'group' | 'channel'>('direct');
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [isPublicChannel, setIsPublicChannel] = useState(false);
  const [channelDescription, setChannelDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    searchUsers(query)
      .then((res) => {
        if (!cancelled) setUsers(res.users);
      })
      .catch(() => {
        if (!cancelled) setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, query, directoryVersion]);

  if (!open) return null;

  async function handleStartDirect(userId: string) {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await createChat({ type: 'direct', participantIds: [userId] });
      onChatCreated(res.chat);
      onClose();
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateMultiChat() {
    if (submitting || !groupTitle.trim()) return;
    if (mode === 'group' && selectedIds.length === 0) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await createChat({
        type: mode === 'channel' ? 'channel' : 'group',
        participantIds: selectedIds,
        title: groupTitle.trim(),
        isPublic: mode === 'channel' ? isPublicChannel : undefined,
        description: mode === 'channel' ? channelDescription.trim() : undefined,
      });
      onChatCreated(res.chat);
      setGroupTitle('');
      setIsPublicChannel(false);
      setChannelDescription('');
      setSelectedIds([]);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'GROUP_INVITE_PRIVACY_RESTRICTED') {
        setErrorMsg(t.groupInvitePrivacyError);
      } else {
        setErrorMsg(t.errors.GENERIC);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function toggleParticipant(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const isMulti = mode === 'group' || mode === 'channel';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <h2 className="text-base font-extrabold text-[var(--tc-text)]">{t.newChatModalTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-[var(--tc-border)]">
          <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
            <button
              type="button"
              onClick={() => {
                setMode('direct');
                setSelectedIds([]);
              }}
              className={`min-h-[44px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer tc-press ${
                mode === 'direct'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              {t.directChatMode}
            </button>
            <button
              type="button"
              onClick={() => setMode('group')}
              className={`min-h-[44px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer tc-press ${
                mode === 'group'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              {t.groupChatMode}
            </button>
            <button
              type="button"
              onClick={() => setMode('channel')}
              className={`min-h-[44px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer tc-press ${
                mode === 'channel'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              {t.channelChatMode}
            </button>
          </div>

          {isMulti && (
            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                  {mode === 'channel' ? t.channelChatMode : t.groupNameLabel}
                </label>
                <div className="relative">
                  {mode === 'channel' ? (
                    <Megaphone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  ) : (
                    <Users className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  )}
                  <input
                    type="text"
                    value={groupTitle}
                    onChange={(e) => setGroupTitle(e.target.value)}
                    placeholder={mode === 'channel' ? t.channelNamePlaceholder : t.groupNamePlaceholder}
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                </div>
              </div>
              {mode === 'channel' && (
                <>
                  <input
                    type="text"
                    maxLength={240}
                    value={channelDescription}
                    onChange={(e) => setChannelDescription(e.target.value)}
                    placeholder={t.channelDescriptionPlaceholder}
                    className="w-full min-h-[42px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                  <label className="flex items-center justify-between gap-3 px-1 py-1 cursor-pointer">
                    <span className="text-xs font-semibold text-[var(--tc-text-muted)]">
                      {t.publicChannelToggle}
                    </span>
                    <input
                      type="checkbox"
                      checked={isPublicChannel}
                      onChange={(e) => setIsPublicChannel(e.target.checked)}
                      className="w-4 h-4 accent-teal-600 rounded"
                    />
                  </label>
                </>
              )}
            </div>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchContactsPlaceholder}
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
          {loading ? (
            <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
          ) : users.length === 0 ? (
            isPhoneSearchQuery(query) ? (
              <div className="py-10 text-center px-5 flex flex-col items-center">
                <p className="text-sm font-semibold text-[var(--tc-text)] leading-relaxed max-w-xs">
                  {t.phoneNotFoundTitle}
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const url = getPublicShareOrigin();
                    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                      try {
                        await navigator.share({ title: t.appName, text: t.inviteShareText, url });
                        return;
                      } catch {
                        // Fallback to clipboard copy
                      }
                    }
                    try {
                      await navigator.clipboard.writeText(`${t.inviteShareText} ${url}`.trim());
                    } catch {
                      // Ignore
                    }
                  }}
                  className="mt-4 min-h-[44px] px-5 rounded-full tc-gradient-bg tc-shadow-glow tc-press text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Share className="w-4 h-4 shrink-0" />
                  <span>{t.inviteToTajChatButton}</span>
                </button>
              </div>
            ) : (
              <div className="py-10 text-center px-4">
                <p className="text-sm font-semibold text-[var(--tc-text)]">{t.noContactsTitle}</p>
                <p className="text-xs text-[var(--tc-text-muted)] mt-1">{t.noContactsSubtitle}</p>
              </div>
            )
          ) : (
            users.map((u) => {
              const selected = selectedIds.includes(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => (mode === 'direct' ? handleStartDirect(u.id) : toggleParticipant(u.id))}
                  className="w-full min-h-[64px] flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left transition-colors cursor-pointer tc-press"
                >
                  <Avatar
                    name={u.displayName}
                    imageUrl={u.avatarUrl}
                    color={u.avatarColor}
                    size="md"
                    isOnline={u.isOnline}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[var(--tc-text)] truncate">{u.displayName}</div>
                    <div className="text-xs text-[var(--tc-text-muted)] truncate">
                      @{u.username}
                      {u.bio && !u.maskedPhone ? ` · ${u.bio}` : ''}
                    </div>
                    {(u.maskedPhones?.length ? u.maskedPhones : u.maskedPhone ? [u.maskedPhone] : []).length > 0 && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
                        {(u.maskedPhones?.length ? u.maskedPhones : [u.maskedPhone!]).map((mp) => (
                          <span key={mp} className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{mp}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {isMulti && (
                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                        selected
                          ? 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                          : 'border-[var(--tc-border-strong)] text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {isMulti && (
          <div className="p-4 border-t border-[var(--tc-border)] bg-[var(--tc-surface-elevated)]">
            <button
              type="button"
              disabled={
                submitting ||
                !groupTitle.trim() ||
                (mode === 'group' && selectedIds.length === 0)
              }
              onClick={handleCreateMultiChat}
              className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
            >
              {mode === 'channel' ? t.createChannelButton : t.createGroupButton}{' '}
              {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
