import { useMemo } from 'react';
import type { TranslationDict } from '../i18n/translations';
import type { ChatType, UserPublic } from '../types';

export interface UseTypingIndicatorParams {
  typingUserIds?: string[];
  participants?: UserPublic[];
  currentUserId?: string;
  chatType?: ChatType;
  t?: TranslationDict;
}

export interface TypingIndicatorState {
  typingUsers: UserPublic[];
  isTyping: boolean;
  label: string;
}

function getShortTypingName(user: UserPublic): string {
  const base = (user.displayName || user.username || '').trim();
  if (!base) return '';
  const firstToken = base.split(/\s+/)[0];
  return firstToken || base;
}

export function formatTypingIndicatorLabel({
  typingUsers,
  totalTypingCount,
  chatType,
  t,
}: {
  typingUsers: UserPublic[];
  totalTypingCount: number;
  chatType?: ChatType;
  t?: TranslationDict;
}): string {
  if (!t || totalTypingCount === 0) return '';
  if (chatType !== 'group' && chatType !== 'channel') {
    return t.typing;
  }
  const names = typingUsers.map(getShortTypingName).filter(Boolean);
  if (names.length === 0) {
    return t.typing;
  }
  if (names.length === 1 && totalTypingCount === 1) {
    return t.typingOne.replace('{a}', names[0]);
  }
  if (names.length === 2 && totalTypingCount === 2) {
    return t.typingTwo.replace('{a}', names[0]).replace('{b}', names[1]);
  }
  const first = names[0];
  const second = names[1] || '';
  const remaining = Math.max(1, totalTypingCount - (second ? 2 : 1));
  if (!second) {
    return t.typingOne.replace('{a}', first);
  }
  return t.typingMany
    .replace('{a}', first)
    .replace('{b}', second)
    .replace('{count}', String(remaining));
}

export function useTypingIndicator({
  typingUserIds = [],
  participants = [],
  currentUserId,
  chatType,
  t,
}: UseTypingIndicatorParams): TypingIndicatorState {
  return useMemo(() => {
    const filteredIds = typingUserIds.filter((id) => id && id !== currentUserId);
    if (filteredIds.length === 0) {
      return { typingUsers: [], isTyping: false, label: '' };
    }
    const byId = new Map(participants.map((p) => [p.id, p]));
    const resolved = filteredIds
      .map((id) => byId.get(id))
      .filter((u): u is UserPublic => Boolean(u));
    const label = formatTypingIndicatorLabel({
      typingUsers: resolved,
      totalTypingCount: filteredIds.length,
      chatType,
      t,
    });
    return {
      typingUsers: resolved,
      isTyping: true,
      label,
    };
  }, [typingUserIds, participants, currentUserId, chatType, t]);
}

interface TypingIndicatorProps extends UseTypingIndicatorParams {
  label?: string;
  compact?: boolean;
  showAvatars?: boolean;
  className?: string;
}

export function TypingIndicator({
  label,
  compact = false,
  showAvatars = false,
  className = '',
  typingUserIds,
  participants,
  currentUserId,
  chatType,
  t,
}: TypingIndicatorProps) {
  const { typingUsers, label: resolvedLabel } = useTypingIndicator({
    typingUserIds,
    participants,
    currentUserId,
    chatType,
    t,
  });

  const displayLabel = label ?? resolvedLabel;
  const visibleAvatars = showAvatars ? typingUsers.slice(0, 3) : [];

  return (
    <span className={`inline-flex items-center gap-1.5 min-w-0 ${className}`}>
      {visibleAvatars.length > 0 && (
        <span className="inline-flex items-center -space-x-1.5 shrink-0 mr-0.5" aria-hidden="true">
          {visibleAvatars.map((u) => {
            const initial = Array.from((u.displayName || u.username || 'T').trim())[0]?.toUpperCase() || 'T';
            return u.avatarUrl ? (
              <img
                key={u.id}
                src={u.avatarUrl}
                alt=""
                className="w-5 h-5 rounded-full object-cover ring-2 ring-[var(--tc-incoming-bg)] shrink-0"
              />
            ) : (
              <span
                key={u.id}
                style={{ background: u.avatarColor || 'linear-gradient(135deg, #0F766E, #059669)' }}
                className="w-5 h-5 rounded-full ring-2 ring-[var(--tc-incoming-bg)] text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0"
              >
                {initial}
              </span>
            );
          })}
        </span>
      )}
      <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
        <span
          className={`${
            compact ? 'w-1.5 h-1.5' : 'w-2 h-2'
          } rounded-full bg-teal-400 tc-typing-dot`}
          style={{ animationDelay: '0ms' }}
        />
        <span
          className={`${
            compact ? 'w-1.5 h-1.5' : 'w-2 h-2'
          } rounded-full bg-emerald-500 tc-typing-dot`}
          style={{ animationDelay: '150ms' }}
        />
        <span
          className={`${
            compact ? 'w-1.5 h-1.5' : 'w-2 h-2'
          } rounded-full bg-sky-400 tc-typing-dot`}
          style={{ animationDelay: '300ms' }}
        />
      </span>
      {displayLabel && <span className="truncate">{displayLabel}</span>}
    </span>
  );
}
