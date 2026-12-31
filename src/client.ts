import type {
  AppearanceSettings,
  BroadcastListItem,
  BusinessProfile,
  CallHistoryItem,
  ChatSummary,
  CommunityItem,
  CustomStickerItem,
  DiscoverChannelItem,
  FeedbackCategory,
  FeedbackItem,
  GlobalSearchResult,
  GroupCallState,
  InvitePreview,
  Language,
  MessageItem,
  MessagePoll,
  MessageReactions,
  MessageType,
  NotificationSettings,
  PrivacySettings,
  ScheduledMessageItem,
  SelfUser,
  StarredMessageItem,
  StickerShape,
  MarketRatesData,
  StoryItem,
  TranslationLanguage,
  UserPublic,
  UserSessionItem,
  WeatherCityResult,
  WeatherForecastData,
} from '../types';

const AUTH_TOKEN_STORAGE_KEY = 'tajchat_session_token_v1';
const CACHED_USER_STORAGE_KEY = 'tajchat_cached_user_v1';
const IDB_NAME = 'tajchat_auth_store';
const IDB_STORE = 'kv';

function readStoredTokenSync(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return val && val.trim().length > 10 ? val.trim() : null;
  } catch {
    return null;
  }
}

function readCachedUserSync(): SelfUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHED_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SelfUser | null;
    return parsed && typeof parsed.id === 'string' && typeof parsed.username === 'string'
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function openAuthIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) {
            req.result.createObjectStore(IDB_STORE);
          }
        } catch {
          // Ignore store creation error
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdbString(key: string): Promise<string | null> {
  const db = await openAuthIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(key);
      getReq.onsuccess = () => {
        resolve(typeof getReq.result === 'string' && getReq.result ? getReq.result : null);
      };
      getReq.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdbString(key: string, value: string): Promise<void> {
  const db = await openAuthIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function deleteIdbKey(key: string): Promise<void> {
  const db = await openAuthIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// Keep token in memory AND backed up in localStorage + IndexedDB alongside the HttpOnly cookie
// so closing the browser/PWA/iframe window never drops the signed-in session.
let memoryToken: string | null = readStoredTokenSync();

export function setAuthToken(token: string | null): void {
  const clean = token && token.trim() ? token.trim() : null;
  memoryToken = clean;
  if (typeof window === 'undefined') return;
  if (clean) {
    try {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, clean);
    } catch {
      // Ignore storage quota errors
    }
    void writeIdbString('token', clean);
  } else {
    try {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(CACHED_USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    void deleteIdbKey('token');
    void deleteIdbKey('user');
  }
}

export function setCachedUser(user: SelfUser | null): void {
  if (typeof window === 'undefined') return;
  if (user) {
    try {
      const serialized = JSON.stringify(user);
      window.localStorage.setItem(CACHED_USER_STORAGE_KEY, serialized);
      void writeIdbString('user', serialized);
    } catch {
      // Ignore storage errors
    }
  } else {
    try {
      window.localStorage.removeItem(CACHED_USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    void deleteIdbKey('user');
  }
}

export function getAuthToken(): string | null {
  if (!memoryToken) {
    memoryToken = readStoredTokenSync();
  }
  return memoryToken;
}

export class ApiError extends Error {
  code: string;
  status: number;
  attemptsLeft?: number;
  retryAfterSec?: number;

  constructor(code: string, status: number, extra?: { attemptsLeft?: number; retryAfterSec?: number }) {
    super(code);
    this.code = code;
    this.status = status;
    this.attemptsLeft = extra?.attemptsLeft;
    this.retryAfterSec = extra?.retryAfterSec;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getAuthToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(path, { credentials: 'include', ...options, headers });
  } catch {
    throw new ApiError('NETWORK_ERROR', 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 401 &&
      token &&
      !path.startsWith('/api/auth/login') &&
      !path.startsWith('/api/auth/register') &&
      !path.startsWith('/api/auth/phone/')
    ) {
      setAuthToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tajchat:session-expired'));
      }
    }
    throw new ApiError(typeof data?.error === 'string' ? data.error : 'GENERIC', res.status, {
      attemptsLeft: typeof data?.attemptsLeft === 'number' ? data.attemptsLeft : undefined,
      retryAfterSec: typeof data?.retryAfterSec === 'number' ? data.retryAfterSec : undefined,
    });
  }
  return data as T;
}

export async function registerUser(payload: {
  username?: string;
  displayName: string;
  phone: string;
  secondaryPhone?: string;
  password: string;
  bio?: string;
  birthday?: string;
  acceptedOffer?: boolean;
}): Promise<{ token: string; user: SelfUser }> {
  const res = await request<{ token: string; user: SelfUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  setCachedUser(res.user);
  return res;
}

export async function loginUser(payload: {
  identifier: string;
  password: string;
}): Promise<{ token: string; user: SelfUser }> {
  const res = await request<{ token: string; user: SelfUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  setCachedUser(res.user);
  return res;
}

export async function requestPhoneLoginCode(
  phone: string,
): Promise<{ ok: true; cooldownSec: number; devPreviewCode?: string }> {
  return request('/api/auth/phone/request-code', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyPhoneLoginCode(
  phone: string,
  code: string,
): Promise<
  | { needsProfile: true; signupTicket: string }
  | { needsProfile?: false; token: string; user: SelfUser; isNewUser?: boolean }
> {
  const res = await request<
    | { needsProfile: true; signupTicket: string }
    | { needsProfile?: false; token: string; user: SelfUser; isNewUser?: boolean }
  >('/api/auth/phone/verify-code', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
  if ('token' in res && res.token && res.user) {
    setAuthToken(res.token);
    setCachedUser(res.user);
  }
  return res;
}

export async function completePhoneSignup(payload: {
  signupTicket: string;
  displayName: string;
  acceptedOffer?: boolean;
}): Promise<{ token: string; user: SelfUser; isNewUser?: boolean }> {
  const res = await request<{ token: string; user: SelfUser; isNewUser?: boolean }>(
    '/api/auth/phone/complete-signup',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  setAuthToken(res.token);
  setCachedUser(res.user);
  return res;
}

async function fetchAuthMeRaw(bearerToken?: string | null): Promise<{
  ok: boolean;
  status: number;
  data: { token?: string; user?: SelfUser } | null;
}> {
  const headers: Record<string, string> = {};
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  const res = await fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers,
  });
  const data = res.ok
    ? ((await res.json().catch(() => null)) as { token?: string; user?: SelfUser } | null)
    : null;
  return { ok: res.ok, status: res.status, data };
}

export async function restoreSession(): Promise<{ token: string; user: SelfUser } | null> {
  let savedToken = getAuthToken();
  if (!savedToken) {
    savedToken = await readIdbString('token');
    if (savedToken) {
      setAuthToken(savedToken);
    }
  }

  let cachedUser = readCachedUserSync();
  if (!cachedUser) {
    const rawIdbUser = await readIdbString('user');
    if (rawIdbUser) {
      try {
        const parsed = JSON.parse(rawIdbUser) as SelfUser | null;
        if (parsed && typeof parsed.id === 'string' && typeof parsed.username === 'string') {
          cachedUser = parsed;
        }
      } catch {
        // Ignore malformed IDB user
      }
    }
  }

  try {
    const first = await fetchAuthMeRaw(savedToken);
    if (first.ok && first.data?.token && first.data?.user) {
      setAuthToken(first.data.token);
      setCachedUser(first.data.user);
      return { token: first.data.token, user: first.data.user };
    }

    // If a stored Bearer token was invalidated/stale, also check if a newer HttpOnly cookie is valid
    if (first.status === 401 && savedToken) {
      const cookieOnly = await fetchAuthMeRaw(null);
      if (cookieOnly.ok && cookieOnly.data?.token && cookieOnly.data?.user) {
        setAuthToken(cookieOnly.data.token);
        setCachedUser(cookieOnly.data.user);
        return { token: cookieOnly.data.token, user: cookieOnly.data.user };
      }
      setAuthToken(null);
      return null;
    }

    if (first.status === 401) {
      setAuthToken(null);
      return null;
    }

    // Server temporarily restarting / 5xx: retry once before falling back to cached session
    await new Promise((r) => window.setTimeout(r, 700));
    const retry = await fetchAuthMeRaw(savedToken);
    if (retry.ok && retry.data?.token && retry.data?.user) {
      setAuthToken(retry.data.token);
      setCachedUser(retry.data.user);
      return { token: retry.data.token, user: retry.data.user };
    }
    if (retry.status === 401) {
      setAuthToken(null);
      return null;
    }
  } catch {
    // Transient network / cold-start error: retry once after short pause
    await new Promise((r) => window.setTimeout(r, 700));
    try {
      const retry = await fetchAuthMeRaw(savedToken);
      if (retry.ok && retry.data?.token && retry.data?.user) {
        setAuthToken(retry.data.token);
        setCachedUser(retry.data.user);
        return { token: retry.data.token, user: retry.data.user };
      }
      if (retry.status === 401) {
        setAuthToken(null);
        return null;
      }
    } catch {
      // Still offline / cold starting
    }
  }

  if (savedToken && cachedUser) {
    setAuthToken(savedToken);
    return { token: savedToken, user: cachedUser };
  }
  return null;
}

export async function logoutUser(): Promise<void> {
  const token = getAuthToken();
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch {
    // Ignore network errors on logout
  } finally {
    setAuthToken(null);
  }
}

function notifyTokenRotated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('tajchat:token-rotated'));
  }
}

export async function logoutOtherSessions(): Promise<{ ok: boolean }> {
  const res = await request<{ ok: boolean; token: string }>('/api/auth/logout-all', {
    method: 'POST',
  });
  if (res.token) {
    setAuthToken(res.token);
    notifyTokenRotated();
  }
  return { ok: res.ok };
}

export async function fetchMySessions(): Promise<{ sessions: UserSessionItem[] }> {
  return request('/api/auth/sessions');
}

export async function terminateSession(sessionId: string): Promise<{ ok: boolean }> {
  return request(`/api/auth/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
}

export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: boolean }> {
  const res = await request<{ ok: boolean; token: string }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (res.token) {
    setAuthToken(res.token);
    notifyTokenRotated();
  }
  return { ok: res.ok };
}

export async function deleteMyAccount(password: string): Promise<{ ok: boolean }> {
  const res = await request<{ ok: boolean }>('/api/auth/account', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
  if (res.ok) {
    setAuthToken(null);
  }
  return res;
}

export async function fetchReleaseConfig(): Promise<{
  supportEmail: string;
  appPublicUrl: string;
  androidPackageConfigured: boolean;
}> {
  return request('/api/release/config');
}

export async function updateMyProfile(payload: {
  displayName?: string;
  bio?: string;
  birthday?: string;
  avatarUrl?: string;
  secondaryPhone?: string;
  allowFindByPhone?: boolean;
  notificationSettings?: Partial<NotificationSettings>;
  privacySettings?: Partial<PrivacySettings>;
  appearanceSettings?: Partial<AppearanceSettings>;
  preferredLang?: Language;
}): Promise<{ user: SelfUser }> {
  return request('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchVapidPublicKey(): Promise<{ publicKey: string; configuredFromEnv: boolean }> {
  return request('/api/push/vapid-public-key');
}

export async function subscribePushOnServer(
  subscription: PushSubscriptionJSON,
  lang: Language,
): Promise<{ ok: boolean }> {
  return request('/api/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({ subscription, lang }),
  });
}

export async function unsubscribePushOnServer(endpoint: string): Promise<{ ok: boolean }> {
  return request('/api/push/unsubscribe', {
    method: 'POST',
    body: JSON.stringify({ endpoint }),
  });
}

export async function requestPasswordResetCode(
  phone: string,
): Promise<{ ok: boolean; cooldownSec: number; devPreviewCode?: string }> {
  return request('/api/auth/password-reset/request', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyPasswordResetCode(
  phone: string,
  code: string,
): Promise<{ ok: boolean; resetToken: string }> {
  return request('/api/auth/password-reset/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
}

export async function confirmPasswordReset(resetToken: string, newPassword: string): Promise<{ ok: boolean }> {
  return request('/api/auth/password-reset/confirm', {
    method: 'POST',
    body: JSON.stringify({ resetToken, newPassword }),
  });
}

export async function requestBindPhoneCode(
  phone: string,
): Promise<{ ok: boolean; cooldownSec: number; devPreviewCode?: string }> {
  return request('/api/users/me/phone/request-code', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyBindPhoneCode(phone: string, code: string): Promise<{ user: SelfUser }> {
  return request('/api/users/me/phone/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
}

export async function searchUsers(query: string): Promise<{ users: UserPublic[] }> {
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  return request(`/api/users${qs}`);
}

export async function addUserContact(userId: string): Promise<{ user: SelfUser }> {
  return request('/api/users/me/contacts', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export async function removeUserContact(contactId: string): Promise<{ user: SelfUser }> {
  return request(`/api/users/me/contacts/${encodeURIComponent(contactId)}`, {
    method: 'DELETE',
  });
}

export async function addSavedPhoneContact(payload: {
  name: string;
  phone1: string;
  phone2?: string;
}): Promise<{ user: SelfUser }> {
  return request('/api/users/me/phone-contacts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function removeSavedPhoneContact(entryId: string): Promise<{ user: SelfUser }> {
  return request(`/api/users/me/phone-contacts/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
  });
}

export async function fetchBlockedUsers(): Promise<{ users: UserPublic[] }> {
  return request('/api/users/me/blocked');
}

export async function blockContact(userId: string): Promise<{ user: SelfUser }> {
  return request('/api/users/me/blocked', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export async function unblockContact(userId: string): Promise<{ user: SelfUser }> {
  return request(`/api/users/me/blocked/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

export async function fetchChats(): Promise<{ chats: ChatSummary[] }> {
  return request('/api/chats');
}

export async function hideChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/hide`, {
    method: 'POST',
  });
}

export async function unhideChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/hide`, {
    method: 'DELETE',
  });
}

export async function pinChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/pin-chat`, {
    method: 'POST',
  });
}

export async function unpinChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/pin-chat`, {
    method: 'DELETE',
  });
}

export async function muteChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/mute`, {
    method: 'POST',
  });
}

export async function unmuteChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/mute`, {
    method: 'DELETE',
  });
}

export async function setChatDisappearingTimer(
  chatId: string,
  disappearingTimerSec: 0 | 86400 | 604800,
): Promise<{ chat: ChatSummary }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/disappearing`, {
    method: 'PATCH',
    body: JSON.stringify({ disappearingTimerSec }),
  });
}

export async function fetchGroupCallState(chatId: string): Promise<{ groupCall: GroupCallState }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/group-call`);
}

export async function pinMessageInChat(chatId: string, messageId: string): Promise<{ chat: ChatSummary }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/pin`, {
    method: 'POST',
    body: JSON.stringify({ messageId }),
  });
}

export async function unpinMessageInChat(chatId: string): Promise<{ chat: ChatSummary }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/pin`, {
    method: 'DELETE',
  });
}

export async function updateGroupChat(
  chatId: string,
  payloadOrTitle:
    | string
    | {
        title?: string;
        adminIds?: string[];
        onlyAdminsCanEditInfo?: boolean;
        onlyAdminsCanInvite?: boolean;
        isPublic?: boolean;
        description?: string;
      },
): Promise<{ chat: ChatSummary }> {
  const body =
    typeof payloadOrTitle === 'string' ? { title: payloadOrTitle } : payloadOrTitle;
  return request(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function addGroupMembers(chatId: string, userIds: string[]): Promise<{ chat: ChatSummary }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/members`, {
    method: 'POST',
    body: JSON.stringify({ userIds }),
  });
}

export async function removeGroupMember(
  chatId: string,
  userId: string,
): Promise<{ ok: boolean; left?: boolean; chat?: ChatSummary }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/members/${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
  );
}

export async function fetchCalls(): Promise<{ calls: CallHistoryItem[] }> {
  return request('/api/calls');
}

export async function createChat(payload: {
  type: 'direct' | 'group' | 'channel';
  participantIds: string[];
  title?: string;
  isPublic?: boolean;
  description?: string;
}): Promise<{ chat: ChatSummary }> {
  return request('/api/chats', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMessages(chatId: string): Promise<{ messages: MessageItem[] }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/messages`);
}

export async function sendMessage(
  chatId: string,
  payload: {
    type: MessageType;
    text?: string;
    stickerId?: string;
    stickerShape?: StickerShape;
    mediaUrl?: string;
    mediaMime?: string;
    fileName?: string;
    fileSize?: number;
    latitude?: number;
    longitude?: number;
    locationName?: string;
    liveDurationMin?: number;
    contactUserId?: string;
    viewOnce?: boolean;
    durationSec?: number;
    replyToMessageId?: string;
    poll?: {
      question: string;
      multipleChoice: boolean;
      options: string[];
    };
  },
): Promise<{ message: MessageItem }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchScheduledMessages(
  chatId: string,
): Promise<{ scheduled: ScheduledMessageItem[] }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/scheduled`);
}

export async function scheduleMessage(
  chatId: string,
  payload: {
    type?: 'text' | 'sticker';
    text?: string;
    stickerId?: string;
    scheduledFor: string;
  },
): Promise<{ scheduled: ScheduledMessageItem }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/scheduled`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelScheduledMessage(
  chatId: string,
  scheduledId: string,
): Promise<{ ok: boolean }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/scheduled/${encodeURIComponent(scheduledId)}`,
    { method: 'DELETE' },
  );
}

export async function summarizeChat(
  chatId: string,
  payload: { targetLang: TranslationLanguage; onlyUnread?: boolean },
): Promise<{ summary: string; messageCount: number; usedUnreadOnly: boolean }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/summarize`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function voteMessagePoll(
  chatId: string,
  messageId: string,
  optionIds: string[],
): Promise<{ messageId: string; poll: MessagePoll; message: MessageItem | null }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/vote`,
    {
      method: 'POST',
      body: JSON.stringify({ optionIds }),
    },
  );
}

export async function fetchStories(): Promise<{ stories: StoryItem[] }> {
  return request('/api/stories');
}

export async function createStory(payload: {
  type: 'text' | 'image' | 'video';
  text?: string;
  mediaUrl?: string;
  mediaMime?: string;
  bgColor?: string;
}): Promise<{ story: StoryItem }> {
  return request('/api/stories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function viewStory(storyId: string): Promise<{ story: StoryItem }> {
  return request(`/api/stories/${encodeURIComponent(storyId)}/view`, {
    method: 'POST',
  });
}

export async function deleteStory(storyId: string): Promise<{ ok: boolean }> {
  return request(`/api/stories/${encodeURIComponent(storyId)}`, {
    method: 'DELETE',
  });
}

export async function editMessage(
  chatId: string,
  messageId: string,
  text: string,
): Promise<{ message: MessageItem }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ text }),
    },
  );
}

export async function forwardMessage(
  messageId: string,
  sourceChatId: string,
  targetChatIds: string[],
): Promise<{ messages: MessageItem[] }> {
  return request(`/api/messages/${encodeURIComponent(messageId)}/forward`, {
    method: 'POST',
    body: JSON.stringify({ sourceChatId, targetChatIds }),
  });
}

export async function transcribeVoiceMessage(
  messageId: string,
  chatId: string,
): Promise<{ message: MessageItem }> {
  return request(`/api/messages/${encodeURIComponent(messageId)}/transcribe`, {
    method: 'POST',
    body: JSON.stringify({ chatId }),
  });
}

export async function deleteMessage(chatId: string, messageId: string): Promise<void> {
  await request(`/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`, {
    method: 'DELETE',
  });
}

export async function toggleMessageReaction(
  chatId: string,
  messageId: string,
  emoji: string,
): Promise<{ messageId: string; reactions: MessageReactions }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/reactions`,
    {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    },
  );
}

export async function uploadMediaDataUrl(
  dataUrl: string,
  purpose?: 'image' | 'voice' | 'video_note',
): Promise<{ url: string; mime: string }> {
  return request('/api/media', {
    method: 'POST',
    body: JSON.stringify(purpose ? { dataUrl, purpose } : { dataUrl }),
  });
}

export async function uploadRawMediaFile(file: File): Promise<{
  url: string;
  mime: string;
  fileName: string;
  size: number;
  kind: 'image' | 'video' | 'document';
}> {
  const headers = new Headers();
  headers.set('Content-Type', 'application/octet-stream');
  if (file.type) {
    headers.set('X-File-Mime', file.type);
  }
  headers.set('X-File-Name', encodeURIComponent(file.name || 'file'));
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  let res: Response;
  try {
    res = await fetch('/api/media/file', {
      method: 'POST',
      headers,
      body: file,
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(typeof data?.error === 'string' ? data.error : 'UPLOAD_FAILED', res.status, {
      retryAfterSec: typeof data?.retryAfterSec === 'number' ? data.retryAfterSec : undefined,
    });
  }
  return data as {
    url: string;
    mime: string;
    fileName: string;
    size: number;
    kind: 'image' | 'video' | 'document';
  };
}

export async function fetchRtcConfig(): Promise<{ iceServers: RTCIceServer[] }> {
  return request('/api/rtc/config');
}

export async function translateMessageText(
  text: string,
  target: TranslationLanguage,
): Promise<{ translatedText: string }> {
  return request('/api/translate', {
    method: 'POST',
    body: JSON.stringify({
      text,
      target,
    }),
  });
}

export async function synthesizeTranslationSpeech(
  text: string,
  target: TranslationLanguage,
): Promise<{ audioBase64: string; mimeType: string }> {
  return request('/api/translate/tts', {
    method: 'POST',
    body: JSON.stringify({
      text,
      target,
    }),
  });
}

export async function fetchCustomStickers(): Promise<{ stickers: CustomStickerItem[] }> {
  return request('/api/stickers');
}

export async function createCustomSticker(payload: {
  imageDataUrl: string;
  label?: string;
  shape?: StickerShape;
}): Promise<{ sticker: CustomStickerItem }> {
  return request('/api/stickers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteCustomSticker(stickerId: string): Promise<{ ok: boolean }> {
  return request(`/api/stickers/${encodeURIComponent(stickerId)}`, {
    method: 'DELETE',
  });
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number,
  lang: Language,
): Promise<{ placeName: string | null; mapUrl: string }> {
  const apiLang = lang === 'tj' ? 'tg' : lang === 'zh' ? 'zh-CN' : lang;
  return request(
    `/api/location/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}&lang=${encodeURIComponent(apiLang)}`,
  );
}

export async function fetchMyFeedback(): Promise<{ items: FeedbackItem[] }> {
  return request('/api/feedback');
}

export async function submitFeedback(payload: {
  category: FeedbackCategory;
  subject: string;
  message: string;
  rating?: number;
}): Promise<{ item: FeedbackItem }> {
  return request('/api/feedback', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function generateChatInvite(
  chatId: string,
  reset = false,
): Promise<{ inviteCode: string; chat: ChatSummary }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/invite`, {
    method: 'POST',
    body: JSON.stringify({ reset }),
  });
}

export async function revokeChatInvite(chatId: string): Promise<{ ok: boolean; chat: ChatSummary }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/invite`, {
    method: 'DELETE',
  });
}

export async function fetchInvitePreview(code: string): Promise<{ preview: InvitePreview }> {
  return request(`/api/join/${encodeURIComponent(code)}`);
}

export async function joinChatByInvite(code: string): Promise<{ chat: ChatSummary }> {
  return request(`/api/join/${encodeURIComponent(code)}`, {
    method: 'POST',
  });
}

export async function lookupUserByUsername(username: string): Promise<{ user: UserPublic }> {
  return request(`/api/users/by-username/${encodeURIComponent(username)}`);
}

export async function lookupPublicUserByQr(query: string): Promise<{ user: UserPublic }> {
  return request(`/api/public/users/qr-lookup?q=${encodeURIComponent(query.trim())}`);
}

export async function searchGlobalMessages(
  query: string,
  limit = 30,
): Promise<{ results: GlobalSearchResult[] }> {
  return request(
    `/api/search?q=${encodeURIComponent(query.trim())}&limit=${encodeURIComponent(String(limit))}`,
  );
}

// 1. View Once
export async function consumeViewOnceMessage(
  chatId: string,
  messageId: string,
): Promise<{
  mediaUrl: string;
  mediaMime: string;
  type: MessageType;
  text: string;
  message: MessageItem;
}> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/view-once`,
    { method: 'POST' },
  );
}

// 2. Chat Lock
export async function lockChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/lock`, {
    method: 'POST',
  });
}

export async function unlockChat(chatId: string): Promise<{ user: SelfUser }> {
  return request(`/api/chats/${encodeURIComponent(chatId)}/lock`, {
    method: 'DELETE',
  });
}

// 3. Starred Messages
export async function starMessage(
  chatId: string,
  messageId: string,
): Promise<{ message: MessageItem }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/star`,
    { method: 'POST' },
  );
}

export async function unstarMessage(
  chatId: string,
  messageId: string,
): Promise<{ message: MessageItem }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/star`,
    { method: 'DELETE' },
  );
}

export async function fetchStarredMessages(): Promise<{ items: StarredMessageItem[] }> {
  return request('/api/messages/starred');
}

// 5. Broadcast Lists
export async function fetchBroadcastLists(): Promise<{ lists: BroadcastListItem[] }> {
  return request('/api/broadcasts');
}

export async function createBroadcastList(payload: {
  title: string;
  recipientIds: string[];
}): Promise<{ list: BroadcastListItem }> {
  return request('/api/broadcasts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBroadcastList(
  listId: string,
  payload: { title?: string; recipientIds?: string[] },
): Promise<{ list: BroadcastListItem }> {
  return request(`/api/broadcasts/${encodeURIComponent(listId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteBroadcastList(listId: string): Promise<{ ok: boolean }> {
  return request(`/api/broadcasts/${encodeURIComponent(listId)}`, {
    method: 'DELETE',
  });
}

export async function sendBroadcastMessage(
  listId: string,
  payload: {
    type?: 'text' | 'image' | 'location';
    text?: string;
    mediaUrl?: string;
    mediaMime?: string;
    latitude?: number;
    longitude?: number;
    locationName?: string;
  },
): Promise<{ deliveredCount: number; skippedCount: number }> {
  return request(`/api/broadcasts/${encodeURIComponent(listId)}/send`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// 7. Live Location
export async function updateLiveLocationMessage(
  chatId: string,
  messageId: string,
  payload: { latitude?: number; longitude?: number; locationName?: string; stop?: boolean },
): Promise<{ message: MessageItem }> {
  return request(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/live-location`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

// 8. Public Channels & Communities
export async function discoverPublicChannels(
  query = '',
): Promise<{ channels: DiscoverChannelItem[] }> {
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  return request(`/api/channels/discover${qs}`);
}

export async function subscribePublicChannel(chatId: string): Promise<{ chat: ChatSummary }> {
  return request(`/api/channels/${encodeURIComponent(chatId)}/subscribe`, {
    method: 'POST',
  });
}

export async function fetchCommunities(): Promise<{ communities: CommunityItem[] }> {
  return request('/api/communities');
}

export async function createCommunity(payload: {
  title: string;
  description?: string;
  groupIds?: string[];
}): Promise<{ community: CommunityItem }> {
  return request('/api/communities', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function addGroupToCommunity(
  communityId: string,
  chatId: string,
): Promise<{ community: CommunityItem }> {
  return request(`/api/communities/${encodeURIComponent(communityId)}/groups`, {
    method: 'POST',
    body: JSON.stringify({ chatId }),
  });
}

export async function joinCommunity(communityId: string): Promise<{ community: CommunityItem }> {
  return request(`/api/communities/${encodeURIComponent(communityId)}/join`, {
    method: 'POST',
  });
}

export async function deleteCommunity(communityId: string): Promise<{ ok: boolean }> {
  return request(`/api/communities/${encodeURIComponent(communityId)}`, {
    method: 'DELETE',
  });
}

// 9. QR Linked Devices
export async function createQrLinkChallenge(): Promise<{
  challengeId: string;
  secret: string;
  qrPayload: string;
  expiresAt: string;
}> {
  return request('/api/auth/qr-link/create', { method: 'POST' });
}

export async function pollQrLinkChallenge(
  challengeId: string,
  secret: string,
): Promise<{ status: 'pending' | 'approved' | 'expired'; token?: string; user?: SelfUser }> {
  const res = await request<{ status: 'pending' | 'approved' | 'expired'; token?: string; user?: SelfUser }>(
    `/api/auth/qr-link/${encodeURIComponent(challengeId)}?secret=${encodeURIComponent(secret)}`,
  );
  if (res.status === 'approved' && res.token) {
    setAuthToken(res.token);
    if (res.user) {
      setCachedUser(res.user);
    }
  }
  return res;
}

export async function approveQrLinkChallenge(payload: {
  qrPayload?: string;
  challengeId?: string;
  secret?: string;
  deviceLabel?: string;
}): Promise<{ ok: boolean }> {
  return request('/api/auth/qr-link/approve', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// 10. Business Tools
export async function updateBusinessProfile(
  payload: Partial<BusinessProfile>,
): Promise<{ user: SelfUser }> {
  return request('/api/users/me/business', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchUserBusinessProfile(
  userId: string,
): Promise<{ user: UserPublic; businessProfile: BusinessProfile | null }> {
  return request(`/api/users/${encodeURIComponent(userId)}/business`);
}

// 11. Online Weather Forecast
export async function fetchWeatherForecast(params?: {
  lat?: number;
  lon?: number;
  city?: string;
  lang?: Language;
}): Promise<{ weather: WeatherForecastData }> {
  const qs = new URLSearchParams();
  if (typeof params?.lat === 'number' && typeof params?.lon === 'number') {
    qs.set('lat', String(params.lat));
    qs.set('lon', String(params.lon));
  }
  if (params?.city) {
    qs.set('city', params.city);
  }
  if (params?.lang) {
    qs.set('lang', params.lang);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return request(`/api/weather${suffix}`);
}

export async function searchWeatherCities(
  query: string,
  lang?: Language,
): Promise<{ results: WeatherCityResult[] }> {
  const qs = new URLSearchParams({ q: query });
  if (lang) qs.set('lang', lang);
  return request(`/api/weather/search?${qs.toString()}`);
}

export async function fetchMarketRates(): Promise<{ rates: MarketRatesData }> {
  return request('/api/rates');
}

export interface AssistantHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

export async function sendAssistantMessage(payload: {
  message: string;
  history?: AssistantHistoryEntry[];
  lang?: Language;
}): Promise<{ reply: string }> {
  return request('/api/assistant/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
