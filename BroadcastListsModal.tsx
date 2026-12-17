import { Check, Megaphone, Plus, Send, Trash2, Users, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  createBroadcastList,
  deleteBroadcastList,
  fetchBroadcastLists,
  searchUsers,
  sendBroadcastMessage,
} from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { BroadcastListItem, UserPublic } from '../types';
import { Avatar } from './Avatar';

interface BroadcastListsModalProps {
  open: boolean;
  t: TranslationDict;
  onClose: () => void;
  onBroadcastSent?: () => void;
}

export function BroadcastListsModal({
  open,
  t,
  onClose,
  onBroadcastSent,
}: BroadcastListsModalProps) {
  const [lists, setLists] = useState<BroadcastListItem[]>([]);
  const [contacts, setContacts] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(false);

  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setNotice('');
    setErrorMsg('');
    Promise.all([fetchBroadcastLists(), searchUsers('')])
      .then(([listsRes, usersRes]) => {
        if (!active) return;
        const loaded = listsRes.lists || [];
        setLists(loaded);
        setContacts(usersRes.users || []);
        if (loaded.length > 0 && !activeListId) {
          setActiveListId(loaded[0].id);
        }
      })
      .catch(() => {
        if (active) setErrorMsg(t.errors.NETWORK_ERROR);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const activeList = lists.find((l) => l.id === activeListId) || null;

  function toggleRecipient(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleCreateList(e: FormEvent) {
    e.preventDefault();
    if (busy || !newTitle.trim() || selectedIds.length === 0) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await createBroadcastList({
        title: newTitle.trim(),
        recipientIds: selectedIds,
      });
      setLists((prev) => [res.list, ...prev]);
      setActiveListId(res.list.id);
      setCreating(false);
      setNewTitle('');
      setSelectedIds([]);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteList(listId: string) {
    if (busy) return;
    setBusy(true);
    try {
      await deleteBroadcastList(listId);
      setLists((prev) => prev.filter((l) => l.id !== listId));
      if (activeListId === listId) setActiveListId(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendBroadcast(e: FormEvent) {
    e.preventDefault();
    if (!activeList || busy || !messageText.trim()) return;
    setBusy(true);
    setNotice('');
    setErrorMsg('');
    try {
      const res = await sendBroadcastMessage(activeList.id, {
        type: 'text',
        text: messageText.trim(),
      });
      setMessageText('');
      setNotice(`${t.broadcastSentNotice} (${res.deliveredCount})`);
      onBroadcastSent?.();
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setBusy(false);
    }
  }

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
            <div className="w-9 h-9 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.broadcastsTitle}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCreating((prev) => !prev);
                setErrorMsg('');
                setNotice('');
              }}
              className="min-h-[44px] px-3 rounded-xl tc-gradient-bg text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 tc-press"
            >
              <Plus className="w-4 h-4" />
              <span>{t.broadcastNewButton}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeButton}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {notice && (
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
              <Check className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200">
              {errorMsg}
            </div>
          )}

          {creating && (
            <form
              onSubmit={handleCreateList}
              className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-4 space-y-3"
            >
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t.broadcastListNamePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
              <div className="text-xs font-semibold text-[var(--tc-text-muted)]">
                {t.broadcastRecipientsLabel} ({selectedIds.length})
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                {contacts.map((u) => {
                  const selected = selectedIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleRecipient(u.id)}
                      className="w-full min-h-[44px] px-2.5 py-1.5 rounded-xl hover:bg-[var(--tc-surface-2)] flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <Avatar
                        name={u.displayName}
                        imageUrl={u.avatarUrl}
                        color={u.avatarColor}
                        size="sm"
                      />
                      <span className="flex-1 text-xs font-semibold text-[var(--tc-text)] truncate">
                        {u.displayName}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'tc-gradient-bg border-transparent text-white'
                            : 'border-[var(--tc-border-strong)] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[var(--tc-surface-2)] text-xs font-semibold text-[var(--tc-text-muted)] cursor-pointer"
                >
                  {t.cancelButton}
                </button>
                <button
                  type="submit"
                  disabled={busy || !newTitle.trim() || selectedIds.length === 0}
                  className="flex-1 min-h-[44px] rounded-xl tc-gradient-bg text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {busy ? '...' : t.broadcastNewButton}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
          ) : lists.length === 0 && !creating ? (
            <div className="py-10 text-center px-4">
              <Users className="w-10 h-10 text-[var(--tc-text-subtle)] mx-auto mb-3" />
              <p className="text-sm text-[var(--tc-text-muted)] leading-relaxed">{t.broadcastEmpty}</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {lists.map((list) => {
                const isSelected = activeList?.id === list.id;
                return (
                  <div
                    key={list.id}
                    onClick={() => setActiveListId(list.id)}
                    className={`rounded-2xl border p-3.5 cursor-pointer transition-all ${
                      isSelected
                        ? 'tc-gradient-soft border-[var(--tc-accent-cyan)]'
                        : 'bg-[var(--tc-surface)] border-[var(--tc-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                          {list.title}
                        </div>
                        <div className="text-xs text-[var(--tc-text-muted)] truncate">
                          {list.recipients.map((r) => r.displayName).join(', ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteList(list.id);
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                        aria-label={t.deleteMessage}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeList && (
            <form
              onSubmit={handleSendBroadcast}
              className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3.5 space-y-2.5"
            >
              <div className="text-xs font-bold text-[var(--tc-accent-cyan)] truncate">
                {activeList.title} · {activeList.recipientIds.length}
              </div>
              <textarea
                rows={3}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={t.broadcastSendPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)] resize-none"
              />
              <button
                type="submit"
                disabled={busy || !messageText.trim()}
                className="w-full min-h-[44px] rounded-xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer tc-press"
              >
                <Send className="w-4 h-4" />
                <span>{busy ? '...' : t.broadcastSendButton}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
