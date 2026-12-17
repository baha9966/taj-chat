import { Check, Crown, LogOut, Megaphone, QrCode, Search, Shield, ShieldOff, UserMinus, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ApiError,
  addGroupMembers,
  removeGroupMember,
  searchUsers,
  updateGroupChat,
} from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { ChatSummary, UserPublic } from '../types';
import { Avatar } from './Avatar';
import { QrInviteModal } from './QrInviteModal';

interface GroupManagementSectionProps {
  chat: ChatSummary;
  currentUserId: string;
  t: TranslationDict;
  onChatUpdated: (chat: ChatSummary) => void;
  onChatRemoved: (chatId: string) => void;
}

export function GroupManagementSection({
  chat,
  currentUserId,
  t,
  onChatUpdated,
  onChatRemoved,
}: GroupManagementSectionProps) {
  const adminSet = useMemo(
    () => new Set([chat.createdBy, ...(chat.adminIds || [])]),
    [chat.createdBy, chat.adminIds],
  );
  const isCreator = chat.createdBy === currentUserId;
  const isAdmin = adminSet.has(currentUserId);
  const isChannel = chat.type === 'channel';
  const canEditInfo = isChannel ? isAdmin : chat.onlyAdminsCanEditInfo ? isAdmin : true;
  const canInviteMembers = isChannel ? isAdmin : chat.onlyAdminsCanInvite ? isAdmin : true;

  const [titleInput, setTitleInput] = useState(chat.title || '');
  const [channelDescInput, setChannelDescInput] = useState(chat.description || '');
  const [savingTitle, setSavingTitle] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [savingPerms, setSavingPerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Add members modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [candidates, setCandidates] = useState<UserPublic[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addingMembers, setAddingMembers] = useState(false);

  // Leave group confirmation modal
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leavingGroup, setLeavingGroup] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  useEffect(() => {
    setTitleInput(chat.title || '');
    setChannelDescInput(chat.description || '');
    setErrorMsg('');
    setSavedNotice(false);
  }, [chat.id, chat.title, chat.description]);

  useEffect(() => {
    if (!addModalOpen) return;
    let cancelled = false;
    setLoadingCandidates(true);
    searchUsers(searchQuery)
      .then((res) => {
        if (!cancelled) {
          const existingSet = new Set(chat.participantIds);
          setCandidates(res.users.filter((u) => !existingSet.has(u.id)));
        }
      })
      .catch(() => {
        if (!cancelled) setCandidates([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCandidates(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addModalOpen, searchQuery, chat.participantIds]);

  const sortedParticipants = useMemo(() => {
    return [...chat.participants].sort((a, b) => {
      if (a.id === chat.createdBy) return -1;
      if (b.id === chat.createdBy) return 1;
      const aAdm = adminSet.has(a.id);
      const bAdm = adminSet.has(b.id);
      if (aAdm !== bAdm) return aAdm ? -1 : 1;
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [chat.participants, chat.createdBy, currentUserId, adminSet]);

  async function handleSaveTitle(e: FormEvent) {
    e.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed || trimmed === chat.title || savingTitle || !canEditInfo) return;
    setSavingTitle(true);
    setErrorMsg('');
    setSavedNotice(false);
    try {
      const res = await updateGroupChat(chat.id, { title: trimmed });
      onChatUpdated(res.chat);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setSavingTitle(false);
    }
  }

  async function handleToggleAdmin(memberId: string) {
    if (!isAdmin || memberId === chat.createdBy || busyMemberId) return;
    setBusyMemberId(memberId);
    setErrorMsg('');
    try {
      const currentAdmins = Array.from(adminSet);
      const nextAdmins = currentAdmins.includes(memberId)
        ? currentAdmins.filter((id) => id !== memberId)
        : [...currentAdmins, memberId];
      const res = await updateGroupChat(chat.id, { adminIds: nextAdmins });
      onChatUpdated(res.chat);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleTogglePermission(field: 'onlyAdminsCanEditInfo' | 'onlyAdminsCanInvite' | 'isPublic') {
    if (!isAdmin || savingPerms) return;
    setSavingPerms(true);
    setErrorMsg('');
    try {
      const nextVal = !Boolean(chat[field]);
      const res = await updateGroupChat(chat.id, { [field]: nextVal });
      onChatUpdated(res.chat);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setSavingPerms(false);
    }
  }

  async function handleSaveChannelDesc(e: FormEvent) {
    e.preventDefault();
    if (!isChannel || !isAdmin || savingTitle) return;
    setSavingTitle(true);
    setErrorMsg('');
    try {
      const res = await updateGroupChat(chat.id, { description: channelDescInput.trim() });
      onChatUpdated(res.chat);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setSavingTitle(false);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (busyMemberId) return;
    setBusyMemberId(memberId);
    setErrorMsg('');
    try {
      const res = await removeGroupMember(chat.id, memberId);
      if (res.left || !res.chat) {
        onChatRemoved(chat.id);
      } else {
        onChatUpdated(res.chat);
      }
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleAddMembers() {
    if (selectedIds.length === 0 || addingMembers) return;
    setAddingMembers(true);
    setErrorMsg('');
    try {
      const res = await addGroupMembers(chat.id, selectedIds);
      onChatUpdated(res.chat);
      setSelectedIds([]);
      setAddModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'GROUP_INVITE_PRIVACY_RESTRICTED') {
        setErrorMsg(t.groupInvitePrivacyError);
      } else {
        setErrorMsg(t.errors.GENERIC);
      }
    } finally {
      setAddingMembers(false);
    }
  }

  async function handleLeaveGroup() {
    if (leavingGroup) return;
    setLeavingGroup(true);
    setErrorMsg('');
    try {
      await removeGroupMember(chat.id, currentUserId);
      setLeaveConfirmOpen(false);
      onChatRemoved(chat.id);
    } catch {
      setErrorMsg(t.errors.GENERIC);
    } finally {
      setLeavingGroup(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--tc-text-subtle)]">
          {isChannel ? (
            <Megaphone className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
          ) : (
            <Users className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
          )}
          <span>{isChannel ? t.channelBadge : t.groupManageTitle}</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {(canInviteMembers || Boolean(chat.inviteCode)) && (
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-xs font-bold text-[var(--tc-text)] flex items-center gap-1.5 cursor-pointer tc-press whitespace-nowrap shrink-0"
            >
              <QrCode className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
              <span>{t.qrOpenButton}</span>
            </button>
          )}
          {canInviteMembers && (
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setSearchQuery('');
                setErrorMsg('');
                setAddModalOpen(true);
              }}
              className="min-h-[36px] px-3 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center gap-1.5 cursor-pointer tc-press whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{t.addMembersAction}</span>
            </button>
          )}
        </div>
      </div>

      {/* Group / Channel Title Editor */}
      {canEditInfo && (
        <form onSubmit={handleSaveTitle} className="flex items-center gap-2">
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder={isChannel ? t.channelNamePlaceholder : t.groupNamePlaceholder}
            maxLength={80}
            aria-label={t.groupTitleLabel}
            className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
          />
          <button
            type="submit"
            disabled={savingTitle || !titleInput.trim() || titleInput.trim() === chat.title}
            className="min-h-[40px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold disabled:opacity-45 cursor-pointer tc-press whitespace-nowrap"
          >
            {savingTitle ? '...' : savedNotice ? '✓' : t.saveGroupTitleButton}
          </button>
        </form>
      )}

      {/* Public Channel settings for channel admins */}
      {isAdmin && isChannel && (
        <div className="rounded-xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] px-3 py-2.5 space-y-2.5">
          <button
            type="button"
            disabled={savingPerms}
            onClick={() => void handleTogglePermission('isPublic')}
            className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--tc-text)] cursor-pointer"
          >
            <span>{t.publicChannelToggle}</span>
            <span
              className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                chat.isPublic ? 'tc-gradient-bg' : 'bg-[var(--tc-surface)] border border-[var(--tc-border-strong)]'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  chat.isPublic ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
          <form onSubmit={handleSaveChannelDesc} className="flex items-center gap-2">
            <input
              type="text"
              value={channelDescInput}
              onChange={(e) => setChannelDescInput(e.target.value)}
              placeholder={t.channelDescriptionPlaceholder}
              maxLength={240}
              className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
            />
            <button
              type="submit"
              disabled={savingTitle || channelDescInput.trim() === (chat.description || '')}
              className="min-h-[38px] px-3 rounded-xl tc-gradient-bg text-white text-xs font-bold disabled:opacity-45 cursor-pointer tc-press whitespace-nowrap"
            >
              {t.saveChanges}
            </button>
          </form>
        </div>
      )}

      {/* Admin RBAC toggles (for group admins) */}
      {isAdmin && !isChannel && (
        <div className="rounded-xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] px-3 py-2 space-y-2">
          <button
            type="button"
            disabled={savingPerms}
            onClick={() => void handleTogglePermission('onlyAdminsCanEditInfo')}
            className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--tc-text)] cursor-pointer"
          >
            <span>{t.onlyAdminsEditToggle}</span>
            <span
              className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                chat.onlyAdminsCanEditInfo ? 'tc-gradient-bg' : 'bg-[var(--tc-surface)] border border-[var(--tc-border-strong)]'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  chat.onlyAdminsCanEditInfo ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
          <button
            type="button"
            disabled={savingPerms}
            onClick={() => void handleTogglePermission('onlyAdminsCanInvite')}
            className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--tc-text)] cursor-pointer"
          >
            <span>{t.onlyAdminsInviteToggle}</span>
            <span
              className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                chat.onlyAdminsCanInvite ? 'tc-gradient-bg' : 'bg-[var(--tc-surface)] border border-[var(--tc-border-strong)]'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  chat.onlyAdminsCanInvite ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      {/* Participant List */}
      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
        {sortedParticipants.map((member) => {
          const memberIsCreator = member.id === chat.createdBy;
          const memberIsAdmin = adminSet.has(member.id);
          const canManageMember = isAdmin && !memberIsCreator && member.id !== currentUserId;
          const busy = busyMemberId === member.id;
          return (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2.5 rounded-xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] px-2.5 py-2"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Avatar
                  name={member.displayName}
                  imageUrl={member.avatarUrl}
                  color={member.avatarColor}
                  size="sm"
                  isOnline={member.isOnline}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-semibold text-[var(--tc-text)] truncate">
                      {member.displayName}
                    </span>
                    {memberIsCreator ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md tc-gradient-soft border border-[var(--tc-border-strong)] text-[10px] font-bold text-[var(--tc-accent-cyan)] shrink-0">
                        <Crown className="w-2.5 h-2.5" />
                        <span>{t.groupCreatorBadge}</span>
                      </span>
                    ) : memberIsAdmin ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-500/12 border border-sky-500/30 text-[10px] font-bold text-sky-600 dark:text-sky-300 shrink-0">
                        <Shield className="w-2.5 h-2.5" />
                        <span>{t.adminBadge}</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[11px] text-[var(--tc-text-muted)] font-mono-tabular truncate">
                    @{member.username}
                  </div>
                </div>
              </div>

              {canManageMember && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleAdmin(member.id)}
                    className={`min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center cursor-pointer tc-press disabled:opacity-50 ${
                      memberIsAdmin
                        ? 'text-amber-500 hover:bg-amber-500/12'
                        : 'text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan-soft)]'
                    }`}
                    aria-label={memberIsAdmin ? t.demoteAdminAction : t.promoteAdminAction}
                    title={memberIsAdmin ? t.demoteAdminAction : t.promoteAdminAction}
                  >
                    {memberIsAdmin ? (
                      <ShieldOff className="w-4 h-4" />
                    ) : (
                      <Shield className="w-4 h-4" />
                    )}
                  </button>
                  {(isCreator || !memberIsAdmin) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveMember(member.id)}
                      className="min-w-[34px] min-h-[34px] rounded-xl text-rose-500 hover:bg-rose-500/12 flex items-center justify-center cursor-pointer tc-press disabled:opacity-50"
                      aria-label={t.removeMemberAction}
                      title={t.removeMemberAction}
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Leave Group/Channel Button */}
      <button
        type="button"
        onClick={() => setLeaveConfirmOpen(true)}
        className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:bg-rose-500/12 border border-[var(--tc-border)] hover:border-rose-500/35 text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2.5 transition-colors cursor-pointer tc-press"
      >
        <LogOut className="w-4 h-4 shrink-0" />
        <span>{t.leaveGroupAction}</span>
      </button>

      {/* Add Members Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => {
            if (!addingMembers) setAddModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-md bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[85vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
              <h3 className="text-base font-extrabold text-[var(--tc-text)]">
                {t.addMembersModalTitle}
              </h3>
              <button
                type="button"
                disabled={addingMembers}
                onClick={() => setAddModalOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
                aria-label={t.closeButton}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-[var(--tc-border)] space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchContactsPlaceholder}
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                />
              </div>
              {errorMsg && (
                <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                  {errorMsg}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--tc-border)] px-2 py-2">
              {loadingCandidates ? (
                <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
              ) : candidates.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">
                  {t.noAvailableMembers}
                </div>
              ) : (
                candidates.map((u) => {
                  const selected = selectedIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={addingMembers}
                      onClick={() =>
                        setSelectedIds((prev) =>
                          prev.includes(u.id) ? prev.filter((x) => x !== u.id) : [...prev, u.id],
                        )
                      }
                      className="w-full min-h-[60px] flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left transition-colors cursor-pointer tc-press"
                    >
                      <Avatar
                        name={u.displayName}
                        imageUrl={u.avatarUrl}
                        color={u.avatarColor}
                        size="md"
                        isOnline={u.isOnline}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--tc-text)] truncate">
                          {u.displayName}
                        </div>
                        <div className="text-xs text-[var(--tc-text-muted)] truncate">
                          @{u.username}
                        </div>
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
                disabled={addingMembers || selectedIds.length === 0}
                onClick={() => void handleAddMembers()}
                className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
              >
                {addingMembers
                  ? '...'
                  : `${t.addMembersAction}${selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Group Confirmation Modal */}
      {leaveConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!leavingGroup) setLeaveConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-[var(--tc-text)]">
                {t.leaveGroupAction}
              </h3>
            </div>
            <p className="text-sm text-[var(--tc-text-muted)] leading-relaxed">
              {t.leaveGroupConfirm}
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={leavingGroup}
                onClick={() => setLeaveConfirmOpen(false)}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] cursor-pointer tc-press disabled:opacity-50"
              >
                {t.cancelButton}
              </button>
              <button
                type="button"
                disabled={leavingGroup}
                onClick={() => void handleLeaveGroup()}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold cursor-pointer tc-press disabled:opacity-60"
              >
                {leavingGroup ? '...' : t.leaveGroupAction}
              </button>
            </div>
          </div>
        </div>
      )}

      <QrInviteModal
        open={qrModalOpen}
        mode="chat"
        displayName={chat.title}
        chat={chat}
        canManageInvite={canInviteMembers}
        t={t}
        onChatUpdated={onChatUpdated}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
}
