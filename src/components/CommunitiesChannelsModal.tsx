import { Check, Compass, Layers, Megaphone, Plus, Search, Users, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  addGroupToCommunity,
  createCommunity,
  discoverPublicChannels,
  fetchCommunities,
  joinCommunity,
  subscribePublicChannel,
} from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { ChatSummary, CommunityItem, DiscoverChannelItem } from '../types';

interface CommunitiesChannelsModalProps {
  open: boolean;
  currentUserId: string;
  myChats: ChatSummary[];
  t: TranslationDict;
  onClose: () => void;
  onOpenChat: (chat: ChatSummary) => void;
}

export function CommunitiesChannelsModal({
  open,
  currentUserId,
  myChats,
  t,
  onClose,
  onOpenChat,
}: CommunitiesChannelsModalProps) {
  const [tab, setTab] = useState<'channels' | 'communities'>('channels');
  const [query, setQuery] = useState('');
  const [channels, setChannels] = useState<DiscoverChannelItem[]>([]);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [commTitle, setCommTitle] = useState('');
  const [commDesc, setCommDesc] = useState('');
  const [addingGroupCommunityId, setAddingGroupCommunityId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    Promise.all([discoverPublicChannels(query), fetchCommunities()])
      .then(([chRes, cmRes]) => {
        if (!active) return;
        setChannels(chRes.channels || []);
        setCommunities(cmRes.communities || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, query]);

  if (!open) return null;

  const adminGroups = myChats.filter(
    (c) =>
      (c.type === 'group' || c.type === 'channel') &&
      (c.createdBy === currentUserId || (c.adminIds || []).includes(currentUserId)),
  );

  async function handleSubscribe(channelId: string) {
    if (busyId) return;
    setBusyId(channelId);
    try {
      const res = await subscribePublicChannel(channelId);
      setChannels((prev) =>
        prev.map((c) =>
          c.id === channelId
            ? { ...c, isSubscribed: true, subscriberCount: res.chat.participantIds.length }
            : c,
        ),
      );
      onOpenChat(res.chat);
      onClose();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateCommunity(e: FormEvent) {
    e.preventDefault();
    if (busyId || !commTitle.trim()) return;
    setBusyId('create');
    try {
      const res = await createCommunity({
        title: commTitle.trim(),
        description: commDesc.trim(),
      });
      setCommunities((prev) => [res.community, ...prev]);
      setCommTitle('');
      setCommDesc('');
      setCreateOpen(false);
    } finally {
      setBusyId(null);
    }
  }

  async function handleJoinCommunity(communityId: string) {
    if (busyId) return;
    setBusyId(communityId);
    try {
      const res = await joinCommunity(communityId);
      setCommunities((prev) => prev.map((c) => (c.id === communityId ? res.community : c)));
    } finally {
      setBusyId(null);
    }
  }

  async function handleLinkGroup(communityId: string, chatId: string) {
    if (busyId) return;
    setBusyId(chatId);
    try {
      const res = await addGroupToCommunity(communityId, chatId);
      setCommunities((prev) => prev.map((c) => (c.id === communityId ? res.community : c)));
      setAddingGroupCommunityId(null);
    } finally {
      setBusyId(null);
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
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.discoverTitle}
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

        <div className="p-4 space-y-3 border-b border-[var(--tc-border)]">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
            <button
              type="button"
              onClick={() => setTab('channels')}
              className={`min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'channels'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)]'
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>{t.channelsCatalogTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('communities')}
              className={`min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'communities'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>{t.communitiesTab}</span>
            </button>
          </div>

          {tab === 'channels' ? (
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchChatsPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreateOpen((prev) => !prev)}
              className="w-full min-h-[44px] rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.communityCreateButton}</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'channels' ? (
            loading ? (
              <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
            ) : channels.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">
                {t.discoverEmpty}
              </div>
            ) : (
              channels.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[var(--tc-text)] truncate">{ch.title}</div>
                    {ch.description && (
                      <div className="text-xs text-[var(--tc-text-muted)] line-clamp-2 mt-0.5">
                        {ch.description}
                      </div>
                    )}
                    <div className="text-[11px] text-[var(--tc-text-subtle)] mt-1">
                      {ch.subscriberCount} {t.channelSubscribersCount}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === ch.id}
                    onClick={() => void handleSubscribe(ch.id)}
                    className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                      ch.isSubscribed
                        ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
                        : 'tc-gradient-bg text-white tc-shadow-glow'
                    }`}
                  >
                    {ch.isSubscribed && <Check className="w-3.5 h-3.5" />}
                    <span>{ch.isSubscribed ? t.subscribedBadge : t.subscribeChannelAction}</span>
                  </button>
                </div>
              ))
            )
          ) : (
            <>
              {createOpen && (
                <form
                  onSubmit={handleCreateCommunity}
                  className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-4 space-y-2.5"
                >
                  <input
                    type="text"
                    required
                    value={commTitle}
                    onChange={(e) => setCommTitle(e.target.value)}
                    placeholder={t.communityNamePlaceholder}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={commDesc}
                    onChange={(e) => setCommDesc(e.target.value)}
                    placeholder={t.channelDescriptionPlaceholder}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyId === 'create' || !commTitle.trim()}
                    className="w-full min-h-[44px] rounded-xl tc-gradient-bg text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {busyId === 'create' ? '...' : t.communityCreateButton}
                  </button>
                </form>
              )}

              {loading ? (
                <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
              ) : communities.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">
                  {t.discoverEmpty}
                </div>
              ) : (
                communities.map((cm) => (
                  <div
                    key={cm.id}
                    className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                          {cm.title}
                        </div>
                        {cm.description && (
                          <div className="text-xs text-[var(--tc-text-muted)] mt-0.5">
                            {cm.description}
                          </div>
                        )}
                        <div className="text-[11px] text-[var(--tc-text-subtle)] mt-1">
                          {cm.memberIds.length} {t.communityMembersCount} · {cm.groups.length}{' '}
                          {t.communityGroupsCount}
                        </div>
                      </div>
                      {!cm.isMember && (
                        <button
                          type="button"
                          disabled={busyId === cm.id}
                          onClick={() => void handleJoinCommunity(cm.id)}
                          className="min-h-[44px] px-3.5 rounded-xl tc-gradient-bg text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {t.communityJoinAction}
                        </button>
                      )}
                    </div>

                    {cm.groups.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-[var(--tc-border)]">
                        {cm.groups.map((grp) => (
                          <div
                            key={grp.id}
                            className="flex items-center justify-between gap-2 text-xs py-1"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Users className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                              <span className="font-semibold text-[var(--tc-text)] truncate">
                                {grp.title}
                              </span>
                            </div>
                            <span className="text-[11px] text-[var(--tc-text-subtle)] shrink-0">
                              {grp.participantCount}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {cm.isAdmin && adminGroups.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setAddingGroupCommunityId((prev) => (prev === cm.id ? null : cm.id))
                          }
                          className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-surface-2)] text-xs font-semibold text-[var(--tc-accent-cyan)] cursor-pointer"
                        >
                          + {t.communityAddGroupAction}
                        </button>
                        {addingGroupCommunityId === cm.id && (
                          <div className="mt-2 space-y-1">
                            {adminGroups
                              .filter((g) => !cm.groupIds.includes(g.id))
                              .map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  disabled={busyId === g.id}
                                  onClick={() => void handleLinkGroup(cm.id, g.id)}
                                  className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--tc-input)] hover:bg-[var(--tc-surface-2)] text-left text-xs font-semibold text-[var(--tc-text)] flex items-center justify-between cursor-pointer"
                                >
                                  <span className="truncate">{g.title}</span>
                                  <Plus className="w-4 h-4 shrink-0" />
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
