export type NotificationLanguage = 'ru' | 'tj' | 'en' | 'zh';
export type PrivacyLevel = 'everyone' | 'contacts' | 'nobody';
export type ChatWallpaperId = 'default' | 'aurora' | 'midnight' | 'emerald' | 'warm';
export type MessageFontSize = 'small' | 'medium' | 'large';
export type AppIconVariant = 'default' | '1' | '2' | '3' | '4' | '5' | '6' | '7';

export interface NotificationSettings {
  messages: boolean;
  calls: boolean;
  sound: boolean;
  showMessageText: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  messages: true,
  calls: true,
  sound: true,
  showMessageText: true,
};

export interface PrivacySettings {
  showLastSeen: PrivacyLevel;
  allowCallsFrom: PrivacyLevel;
  allowGroupInvitesFrom: PrivacyLevel;
  readReceipts: boolean;
  showAvatar: PrivacyLevel;
  showBio: PrivacyLevel;
}

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  showLastSeen: 'everyone',
  allowCallsFrom: 'everyone',
  allowGroupInvitesFrom: 'everyone',
  readReceipts: true,
  showAvatar: 'everyone',
  showBio: 'everyone',
};

export interface BusinessQuickReply {
  id: string;
  shortcut: string;
  text: string;
}

export interface BusinessCatalogItem {
  id: string;
  title: string;
  price: string;
  description?: string;
  imageUrl?: string;
}

export interface BusinessProfile {
  enabled: boolean;
  category: string;
  address: string;
  workingHours: string;
  greetingMessage: string;
  awayMessage: string;
  awayEnabled: boolean;
  quickReplies: BusinessQuickReply[];
  catalog: BusinessCatalogItem[];
}

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  enabled: false,
  category: '',
  address: '',
  workingHours: '',
  greetingMessage: '',
  awayMessage: '',
  awayEnabled: false,
  quickReplies: [],
  catalog: [],
};

export interface AppearanceSettings {
  wallpaper: ChatWallpaperId;
  fontSize: MessageFontSize;
  showContactPhotoWatermark: boolean;
  appIconVariant: AppIconVariant;
}

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  wallpaper: 'default',
  fontSize: 'medium',
  showContactPhotoWatermark: true,
  appIconVariant: 'default',
};

export interface PushSubscriptionRecord {
  id: string;
  userId: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  lang: NotificationLanguage;
  userAgent?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPhoneContact {
  id: string;
  name: string;
  phone1: string;
  phone2?: string;
  createdAt: string;
}

export interface SavedPhoneContact extends StoredPhoneContact {
  linkedUser?: PublicUser & { isOnline?: boolean };
}

export interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  phone?: string;
  secondaryPhone?: string;
  phoneVerified?: boolean;
  allowFindByPhone?: boolean;
  notificationSettings?: NotificationSettings;
  privacySettings?: PrivacySettings;
  appearanceSettings?: AppearanceSettings;
  preferredLang?: NotificationLanguage;
  bio: string;
  birthday?: string;
  avatarUrl: string;
  avatarColor: string;
  passwordHash: string;
  passwordUpdatedAt?: string;
  sessionsRevokedAt?: string;
  contactIds?: string[];
  savedPhoneContacts?: StoredPhoneContact[];
  hiddenChatIds?: string[];
  pinnedChatIds?: string[];
  mutedChatIds?: string[];
  lockedChatIds?: string[];
  blockedUserIds?: string[];
  businessProfile?: BusinessProfile;
  isDirectoryOnly?: boolean;
  acceptedOfferAt?: string;
  acceptedOfferVersion?: string;
  createdAt: string;
  lastSeenAt: string;
}

export const CURRENT_OFFER_VERSION = '2026-12-31';

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  birthday?: string;
  avatarUrl: string;
  avatarColor: string;
  maskedPhone?: string;
  maskedPhones?: string[];
  isDirectoryOnly?: boolean;
  hasBusinessProfile?: boolean;
  createdAt: string;
  lastSeenAt: string;
}

export interface SelfUser extends PublicUser {
  phone: string;
  secondaryPhone: string;
  phoneVerified: boolean;
  allowFindByPhone: boolean;
  notificationSettings: NotificationSettings;
  privacySettings: PrivacySettings;
  appearanceSettings: AppearanceSettings;
  preferredLang?: NotificationLanguage;
  contactIds: string[];
  savedPhoneContacts: SavedPhoneContact[];
  hiddenChatIds: string[];
  pinnedChatIds: string[];
  mutedChatIds: string[];
  lockedChatIds: string[];
  blockedUserIds: string[];
  businessProfile: BusinessProfile;
  acceptedOfferAt?: string;
  acceptedOfferVersion?: string;
}

export type ChatType = 'direct' | 'group' | 'channel' | 'saved';

export interface StoredChat {
  id: string;
  type: ChatType;
  title: string;
  avatarColor: string;
  participantIds: string[];
  adminIds?: string[];
  onlyAdminsCanEditInfo?: boolean;
  onlyAdminsCanInvite?: boolean;
  pinnedMessageId?: string;
  disappearingTimerSec?: number;
  inviteCode?: string;
  isPublic?: boolean;
  description?: string;
  communityId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type MessageType =
  | 'text'
  | 'image'
  | 'voice'
  | 'video_note'
  | 'file'
  | 'location'
  | 'call'
  | 'poll'
  | 'sticker'
  | 'contact';

export type StickerShape = 'square' | 'circle' | 'heart' | 'star';

export type CallMediaType = 'audio' | 'video';
export type CallRecordStatus = 'completed' | 'missed';

export type MessageReactions = Record<string, string[]>;

export interface MessageReplyRef {
  messageId: string;
  senderId: string;
  senderName: string;
  type: MessageType;
  text: string;
  fileName?: string;
}

export interface MessageForwardRef {
  senderId: string;
  senderName: string;
}

export interface MessagePollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface MessagePoll {
  question: string;
  multipleChoice: boolean;
  options: MessagePollOption[];
}

export interface MessageContactCard {
  userId: string;
  displayName: string;
  username: string;
  bio?: string;
  avatarColor: string;
  avatarUrl?: string;
}

export interface StoredMessage {
  id: string;
  chatId: string;
  senderId: string;
  type: MessageType;
  text: string;
  mediaUrl?: string;
  mediaMime?: string;
  stickerId?: string;
  stickerShape?: StickerShape;
  fileName?: string;
  fileSize?: number;
  latitude?: number;
  longitude?: number;
  locationName?: string;
  mapUrl?: string;
  liveUntil?: string;
  durationSec?: number;
  callType?: CallMediaType;
  callStatus?: CallRecordStatus;
  poll?: MessagePoll;
  contactCard?: MessageContactCard;
  viewOnce?: boolean;
  viewOnceConsumed?: boolean;
  viewOnceViewedBy?: string[];
  expiresAt?: string;
  reactions?: MessageReactions;
  replyTo?: MessageReplyRef;
  forwardedFrom?: MessageForwardRef;
  editedAt?: string;
  transcript?: string;
  mentionUserIds?: string[];
  readBy: string[];
  silentReadBy?: string[];
  starredByUserIds?: string[];
  hiddenForUserIds?: string[];
  isAutoReply?: boolean;
  createdAt: string;
}

export interface StoredScheduledMessage {
  id: string;
  chatId: string;
  senderId: string;
  type: 'text' | 'sticker';
  text: string;
  stickerId?: string;
  mediaUrl?: string;
  mediaMime?: string;
  stickerShape?: StickerShape;
  scheduledFor: string;
  createdAt: string;
}

export interface StoredCustomSticker {
  id: string;
  ownerId: string;
  label: string;
  imageUrl: string;
  mediaMime?: string;
  shape?: StickerShape;
  createdAt: string;
}

export interface StoredStory {
  id: string;
  userId: string;
  type: 'text' | 'image' | 'video';
  text: string;
  mediaUrl?: string;
  mediaMime?: string;
  bgColor?: string;
  createdAt: string;
  expiresAt: string;
  viewerIds: string[];
}

export interface StoredBroadcastList {
  id: string;
  ownerId: string;
  title: string;
  recipientIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredCommunity {
  id: string;
  title: string;
  description: string;
  avatarColor: string;
  ownerId: string;
  adminIds: string[];
  groupIds: string[];
  memberIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredUserSession {
  id: string;
  userId: string;
  deviceLabel: string;
  ipHint: string;
  createdAt: string;
  lastActiveAt: string;
}

export type FeedbackCategory = 'bug' | 'idea' | 'question' | 'other';

export interface StoredFeedbackItem {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  rating?: number;
  createdAt: string;
}

export interface DatabaseAdapter {
  init(): Promise<void>;
  getUserById(id: string): Promise<StoredUser | null>;
  getUserByUsername(username: string): Promise<StoredUser | null>;
  getUserByPhone(phone: string): Promise<StoredUser | null>;
  searchUsers(query: string, excludeUserId?: string): Promise<PublicUser[]>;
  createUser(user: StoredUser): Promise<StoredUser>;
  updateUser(
    id: string,
    patch: Partial<
      Pick<
        StoredUser,
        | 'displayName'
        | 'bio'
        | 'birthday'
        | 'avatarUrl'
        | 'lastSeenAt'
        | 'phone'
        | 'secondaryPhone'
        | 'phoneVerified'
        | 'allowFindByPhone'
        | 'notificationSettings'
        | 'privacySettings'
        | 'appearanceSettings'
        | 'preferredLang'
        | 'contactIds'
        | 'savedPhoneContacts'
        | 'hiddenChatIds'
        | 'pinnedChatIds'
        | 'mutedChatIds'
        | 'lockedChatIds'
        | 'blockedUserIds'
        | 'businessProfile'
      >
    >,
  ): Promise<StoredUser | null>;
  addUserContact(userId: string, contactId: string): Promise<StoredUser | null>;
  removeUserContact(userId: string, contactId: string): Promise<StoredUser | null>;
  addSavedPhoneContact(
    userId: string,
    contact: { name: string; phone1: string; phone2?: string },
  ): Promise<StoredUser | null>;
  removeSavedPhoneContact(userId: string, entryId: string): Promise<StoredUser | null>;
  blockUserContact(userId: string, targetUserId: string): Promise<StoredUser | null>;
  unblockUserContact(userId: string, targetUserId: string): Promise<StoredUser | null>;
  hideChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  unhideChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  pinChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  unpinChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  muteChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  unmuteChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  lockChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  unlockChatForUser(userId: string, chatId: string): Promise<StoredUser | null>;
  updateUserPassword(id: string, passwordHash: string, updatedAt: string): Promise<boolean>;
  revokeAllUserSessions(id: string, revokedAt: string): Promise<boolean>;
  deleteUserAccount(
    userId: string,
  ): Promise<{ removedChatIds: string[]; updatedChats: StoredChat[] } | null>;

  getChatById(chatId: string): Promise<StoredChat | null>;
  getChatByInviteCode(inviteCode: string): Promise<StoredChat | null>;
  findDirectChat(userA: string, userB: string): Promise<StoredChat | null>;
  getChatsForUser(userId: string): Promise<StoredChat[]>;
  discoverPublicChannels(query?: string): Promise<StoredChat[]>;
  createChat(chat: StoredChat): Promise<StoredChat>;
  updateChat(
    chatId: string,
    patch: {
      title?: string;
      pinnedMessageId?: string | null;
      disappearingTimerSec?: number;
      adminIds?: string[];
      onlyAdminsCanEditInfo?: boolean;
      onlyAdminsCanInvite?: boolean;
      inviteCode?: string | null;
      isPublic?: boolean;
      description?: string;
      communityId?: string | null;
    },
  ): Promise<StoredChat | null>;
  addChatParticipants(chatId: string, userIds: string[]): Promise<StoredChat | null>;
  removeChatParticipant(chatId: string, userId: string): Promise<StoredChat | null>;
  touchChat(chatId: string, updatedAt: string): Promise<void>;

  getMessagesForChat(chatId: string, viewerId?: string): Promise<StoredMessage[]>;
  getMessageById(chatId: string, messageId: string): Promise<StoredMessage | null>;
  searchMessagesForUser(userId: string, query: string, limit?: number): Promise<StoredMessage[]>;
  getStarredMessagesForUser(userId: string): Promise<StoredMessage[]>;
  getCallMessagesForUser(userId: string): Promise<StoredMessage[]>;
  getLastMessageForChat(chatId: string, viewerId?: string): Promise<StoredMessage | null>;
  getUnreadCount(chatId: string, userId: string): Promise<number>;
  getTotalUnreadCountForUser(userId: string): Promise<number>;
  addMessage(message: StoredMessage): Promise<StoredMessage>;
  updateMessage(
    chatId: string,
    messageId: string,
    patch: { text?: string; editedAt?: string; transcript?: string },
  ): Promise<StoredMessage | null>;
  consumeViewOnceMessage(
    chatId: string,
    messageId: string,
    viewerId: string,
  ): Promise<StoredMessage | null>;
  updateLiveLocationMessage(
    chatId: string,
    messageId: string,
    senderId: string,
    patch: {
      latitude?: number;
      longitude?: number;
      locationName?: string;
      mapUrl?: string;
      liveUntil?: string;
    },
  ): Promise<StoredMessage | null>;
  toggleStarMessage(
    chatId: string,
    messageId: string,
    userId: string,
    star?: boolean,
  ): Promise<string[] | null>;
  deleteMessage(
    chatId: string,
    messageId: string,
    requesterId: string,
    allowModerator?: boolean,
  ): Promise<boolean>;
  hideMessageForUser(
    chatId: string,
    messageId: string,
    userId: string,
  ): Promise<boolean>;
  toggleMessageReaction(
    chatId: string,
    messageId: string,
    userId: string,
    emoji: string,
  ): Promise<MessageReactions | null>;
  voteMessagePoll(
    chatId: string,
    messageId: string,
    userId: string,
    optionIds: string[],
  ): Promise<MessagePoll | null>;
  pruneExpiredMessages(): Promise<Array<{ chatId: string; messageId: string }>>;
  markChatRead(
    chatId: string,
    userId: string,
    options?: { silent?: boolean },
  ): Promise<string[]>;

  getScheduledMessagesForChat(chatId: string, senderId: string): Promise<StoredScheduledMessage[]>;
  addScheduledMessage(item: StoredScheduledMessage): Promise<StoredScheduledMessage>;
  deleteScheduledMessage(
    chatId: string,
    scheduledId: string,
    requesterId: string,
    allowModerator?: boolean,
  ): Promise<boolean>;
  popDueScheduledMessages(nowIso: string): Promise<StoredScheduledMessage[]>;

  getStoryById(storyId: string): Promise<StoredStory | null>;
  getActiveStoriesForUsers(userIds: string[]): Promise<StoredStory[]>;
  createStory(story: StoredStory): Promise<StoredStory>;
  markStoryViewed(storyId: string, userId: string): Promise<StoredStory | null>;
  deleteStory(storyId: string, userId: string): Promise<boolean>;

  savePushSubscription(
    sub: Omit<PushSubscriptionRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<PushSubscriptionRecord>;
  deletePushSubscriptionByEndpoint(endpoint: string, userId?: string): Promise<boolean>;
  getPushSubscriptionsForUser(userId: string): Promise<PushSubscriptionRecord[]>;

  getCustomStickersForUser(ownerId: string): Promise<StoredCustomSticker[]>;
  getCustomStickerById(stickerId: string): Promise<StoredCustomSticker | null>;
  createCustomSticker(sticker: StoredCustomSticker): Promise<StoredCustomSticker>;
  deleteCustomSticker(stickerId: string, ownerId: string): Promise<boolean>;

  getUserSessions(userId: string): Promise<StoredUserSession[]>;
  upsertUserSession(session: StoredUserSession): Promise<StoredUserSession>;
  touchUserSession(sessionId: string, lastActiveAt: string): Promise<void>;
  deleteUserSession(userId: string, sessionId: string): Promise<boolean>;
  deleteOtherUserSessions(userId: string, keepSessionId?: string): Promise<string[]>;

  createFeedback(item: StoredFeedbackItem): Promise<StoredFeedbackItem>;
  getFeedbackForUser(userId: string): Promise<StoredFeedbackItem[]>;

  getBroadcastListsForUser(ownerId: string): Promise<StoredBroadcastList[]>;
  getBroadcastListById(id: string): Promise<StoredBroadcastList | null>;
  createBroadcastList(list: StoredBroadcastList): Promise<StoredBroadcastList>;
  updateBroadcastList(
    id: string,
    ownerId: string,
    patch: { title?: string; recipientIds?: string[] },
  ): Promise<StoredBroadcastList | null>;
  deleteBroadcastList(id: string, ownerId: string): Promise<boolean>;

  getCommunitiesForUser(userId: string): Promise<StoredCommunity[]>;
  getAllCommunities(query?: string): Promise<StoredCommunity[]>;
  getCommunityById(id: string): Promise<StoredCommunity | null>;
  createCommunity(community: StoredCommunity): Promise<StoredCommunity>;
  updateCommunity(
    id: string,
    patch: { title?: string; description?: string; adminIds?: string[] },
  ): Promise<StoredCommunity | null>;
  addGroupToCommunity(communityId: string, chatId: string): Promise<StoredCommunity | null>;
  joinCommunity(communityId: string, userId: string): Promise<StoredCommunity | null>;
  deleteCommunity(id: string): Promise<boolean>;
}

/**
 * Normalizes a phone number string to `+<country_code><digits>`, e.g. `+992987883910`.
 * - Strips spaces, parentheses, hyphens.
 * - 9 digits without country code -> prepends `+992` (Tajikistan).
 * - Leading `0` or `8` trunk prefix (10+ digits) -> strips `0`/`8` and prepends country code (`+992` for 9 remaining digits, `+7` for 10 after `8`, else `+`).
 */
export function normalizePhone(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const normalizedDigits = raw
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\uFF10-\uFF19]/g, (d) => String(d.charCodeAt(0) - 0xff10));
  const trimmed = normalizedDigits
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .trim();
  if (!trimmed) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;

  const hasPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  // International dialing prefix `00...` (with or without accidental `+`)
  if (digits.startsWith('00') && digits.length >= 11) {
    digits = digits.slice(2);
  } else if (!hasPlus && digits.startsWith('810') && digits.length >= 13) {
    // CIS / Russia international exit prefix `810...`
    digits = digits.slice(3);
  }

  if (digits.length === 9) {
    return `+992${digits}`;
  }

  if (digits.startsWith('9920') && digits.length === 13) {
    return `+992${digits.slice(4)}`;
  }

  // Leading trunk `0` (safe with or without `+`, since no country code starts with `0`)
  if (digits.startsWith('0') && digits.length >= 10) {
    const rest = digits.slice(1);
    if (rest.length === 9) {
      return `+992${rest}`;
    }
    if (rest.length >= 10 && rest.length <= 15) {
      return `+${rest}`;
    }
    return null;
  }

  // Leading trunk `8` only when written without `+` (avoid altering real `+81/+82/+84/+86` numbers)
  if (!hasPlus && digits.startsWith('8') && digits.length >= 10) {
    const rest = digits.slice(1);
    if (rest.length === 9) {
      return `+992${rest}`;
    }
    if (rest.length === 10) {
      return `+7${rest}`;
    }
    if (rest.length >= 10 && rest.length <= 15) {
      return `+${rest}`;
    }
    return null;
  }

  if (digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }

  return null;
}

/**
 * Formats a normalized phone into a masked display string, e.g. `+992 98 *** 39 10`.
 */
export function maskPhone(normalizedPhone: string): string {
  const digits = normalizedPhone.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('992') && digits.length === 12) {
    return `+992 ${digits.slice(3, 5)} *** ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
  }
  if (digits.startsWith('7') && digits.length === 11) {
    return `+7 ${digits.slice(1, 4)} *** ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
  }
  if (digits.length >= 10) {
    return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} *** ${digits.slice(-4, -2)} ${digits.slice(-2)}`;
  }
  return `+${digits.slice(0, 2)} *** ${digits.slice(-2)}`;
}

export function normalizeNotificationSettings(raw?: Partial<NotificationSettings>): NotificationSettings {
  return {
    messages: raw?.messages !== false,
    calls: raw?.calls !== false,
    sound: raw?.sound !== false,
    showMessageText: raw?.showMessageText !== false,
  };
}

function normalizePrivacyLevel(raw: unknown, fallback: PrivacyLevel): PrivacyLevel {
  if (raw === 'everyone' || raw === 'contacts' || raw === 'nobody') return raw;
  return fallback;
}

export function normalizePrivacySettings(raw?: Partial<PrivacySettings> | null): PrivacySettings {
  return {
    showLastSeen: normalizePrivacyLevel(raw?.showLastSeen, DEFAULT_PRIVACY_SETTINGS.showLastSeen),
    allowCallsFrom: normalizePrivacyLevel(raw?.allowCallsFrom, DEFAULT_PRIVACY_SETTINGS.allowCallsFrom),
    allowGroupInvitesFrom: normalizePrivacyLevel(
      raw?.allowGroupInvitesFrom,
      DEFAULT_PRIVACY_SETTINGS.allowGroupInvitesFrom,
    ),
    readReceipts: raw?.readReceipts !== false,
    showAvatar: normalizePrivacyLevel(raw?.showAvatar, DEFAULT_PRIVACY_SETTINGS.showAvatar),
    showBio: normalizePrivacyLevel(raw?.showBio, DEFAULT_PRIVACY_SETTINGS.showBio),
  };
}

export function normalizeBusinessProfile(raw?: Partial<BusinessProfile> | null): BusinessProfile {
  const quickReplies: BusinessQuickReply[] = Array.isArray(raw?.quickReplies)
    ? raw!.quickReplies
        .filter((q) => q && typeof q.shortcut === 'string' && typeof q.text === 'string')
        .map((q) => ({
          id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `${Date.now()}-${Math.random()}`,
          shortcut: q.shortcut.trim().replace(/^\/+/, '').slice(0, 24),
          text: q.text.trim().slice(0, 600),
        }))
        .filter((q) => q.shortcut.length > 0 && q.text.length > 0)
        .slice(0, 20)
    : [];

  const catalog: BusinessCatalogItem[] = Array.isArray(raw?.catalog)
    ? raw!.catalog
        .filter((c) => c && typeof c.title === 'string' && c.title.trim())
        .map((c) => ({
          id: typeof c.id === 'string' && c.id.trim() ? c.id.trim() : `${Date.now()}-${Math.random()}`,
          title: c.title.trim().slice(0, 80),
          price: typeof c.price === 'string' ? c.price.trim().slice(0, 40) : '',
          ...(typeof c.description === 'string' && c.description.trim()
            ? { description: c.description.trim().slice(0, 300) }
            : {}),
          ...(typeof c.imageUrl === 'string' && /^\/api\/media\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(c.imageUrl.trim())
            ? { imageUrl: c.imageUrl.trim() }
            : {}),
        }))
        .slice(0, 30)
    : [];

  return {
    enabled: raw?.enabled === true,
    category: typeof raw?.category === 'string' ? raw.category.trim().slice(0, 60) : '',
    address: typeof raw?.address === 'string' ? raw.address.trim().slice(0, 140) : '',
    workingHours: typeof raw?.workingHours === 'string' ? raw.workingHours.trim().slice(0, 80) : '',
    greetingMessage:
      typeof raw?.greetingMessage === 'string' ? raw.greetingMessage.trim().slice(0, 500) : '',
    awayMessage: typeof raw?.awayMessage === 'string' ? raw.awayMessage.trim().slice(0, 500) : '',
    awayEnabled: raw?.awayEnabled === true,
    quickReplies,
    catalog,
  };
}

export function normalizeAppearanceSettings(raw?: Partial<AppearanceSettings> | null): AppearanceSettings {
  const wallpaper: ChatWallpaperId =
    raw?.wallpaper === 'aurora' ||
    raw?.wallpaper === 'midnight' ||
    raw?.wallpaper === 'emerald' ||
    raw?.wallpaper === 'warm' ||
    raw?.wallpaper === 'default'
      ? raw.wallpaper
      : DEFAULT_APPEARANCE_SETTINGS.wallpaper;
  const fontSize: MessageFontSize =
    raw?.fontSize === 'small' || raw?.fontSize === 'medium' || raw?.fontSize === 'large'
      ? raw.fontSize
      : DEFAULT_APPEARANCE_SETTINGS.fontSize;
  const appIconVariant: AppIconVariant =
    raw?.appIconVariant === 'default' ||
    raw?.appIconVariant === '1' ||
    raw?.appIconVariant === '2' ||
    raw?.appIconVariant === '3' ||
    raw?.appIconVariant === '4' ||
    raw?.appIconVariant === '5' ||
    raw?.appIconVariant === '6' ||
    raw?.appIconVariant === '7'
      ? raw.appIconVariant
      : DEFAULT_APPEARANCE_SETTINGS.appIconVariant;
  return {
    wallpaper,
    fontSize,
    showContactPhotoWatermark:
      typeof raw?.showContactPhotoWatermark === 'boolean'
        ? raw.showContactPhotoWatermark
        : DEFAULT_APPEARANCE_SETTINGS.showContactPhotoWatermark,
    appIconVariant,
  };
}

export function normalizeBirthday(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const currentYear = new Date().getUTCFullYear();
  if (year < 1900 || year > currentYear || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  if (dt.getTime() > Date.now() + 86_400_000) {
    return null;
  }
  return trimmed;
}

export function toPublicUser(
  user: StoredUser,
  extra?: {
    maskedPhone?: string;
    maskedPhones?: string[];
    hidePresence?: boolean;
    hideAvatar?: boolean;
    hideBio?: boolean;
    hideBirthday?: boolean;
  },
): PublicUser {
  const maskedPhones = Array.isArray(extra?.maskedPhones)
    ? extra.maskedPhones.filter(Boolean)
    : extra?.maskedPhone
      ? [extra.maskedPhone]
      : undefined;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: extra?.hideBio ? '' : user.bio,
    ...(user.birthday && !extra?.hideBirthday ? { birthday: user.birthday } : {}),
    avatarUrl: extra?.hideAvatar ? '' : user.avatarUrl,
    avatarColor: user.avatarColor,
    ...(extra?.maskedPhone
      ? { maskedPhone: extra.maskedPhone }
      : maskedPhones?.[0]
        ? { maskedPhone: maskedPhones[0] }
        : {}),
    ...(maskedPhones && maskedPhones.length > 0 ? { maskedPhones } : {}),
    isDirectoryOnly: user.isDirectoryOnly,
    hasBusinessProfile: Boolean(user.businessProfile?.enabled),
    createdAt: user.createdAt,
    lastSeenAt: extra?.hidePresence ? '' : user.lastSeenAt,
  };
}

export function toSelfUser(user: StoredUser): SelfUser {
  return {
    ...toPublicUser(user),
    ...(user.birthday ? { birthday: user.birthday } : {}),
    phone: user.phone || '',
    secondaryPhone: user.secondaryPhone || '',
    phoneVerified: Boolean(user.phoneVerified && user.phone),
    allowFindByPhone: user.allowFindByPhone !== false,
    notificationSettings: normalizeNotificationSettings(user.notificationSettings),
    privacySettings: normalizePrivacySettings(user.privacySettings),
    appearanceSettings: normalizeAppearanceSettings(user.appearanceSettings),
    preferredLang: user.preferredLang,
    contactIds: Array.isArray(user.contactIds) ? user.contactIds : [],
    savedPhoneContacts: Array.isArray(user.savedPhoneContacts) ? user.savedPhoneContacts : [],
    hiddenChatIds: Array.isArray(user.hiddenChatIds) ? user.hiddenChatIds : [],
    pinnedChatIds: Array.isArray(user.pinnedChatIds) ? user.pinnedChatIds : [],
    mutedChatIds: Array.isArray(user.mutedChatIds) ? user.mutedChatIds : [],
    lockedChatIds: Array.isArray(user.lockedChatIds) ? user.lockedChatIds : [],
    blockedUserIds: Array.isArray(user.blockedUserIds) ? user.blockedUserIds : [],
    businessProfile: normalizeBusinessProfile(user.businessProfile),
    ...(user.acceptedOfferAt ? { acceptedOfferAt: user.acceptedOfferAt } : {}),
    ...(user.acceptedOfferVersion ? { acceptedOfferVersion: user.acceptedOfferVersion } : {}),
  };
}


