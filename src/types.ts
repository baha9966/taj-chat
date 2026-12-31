export type Language = 'ru' | 'tj' | 'en' | 'zh';
export type TranslationLanguage = 'ru' | 'tg' | 'en' | 'zh-CN';
export type PrivacyLevel = 'everyone' | 'contacts' | 'nobody';
export type ChatWallpaperId = 'default' | 'aurora' | 'midnight' | 'emerald' | 'warm';
export type MessageFontSize = 'small' | 'medium' | 'large';
export type AppIconVariant = 'default' | '1' | '2' | '3' | '4' | '5' | '6' | '7';

export interface UserPublic {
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
  isOnline?: boolean;
  hasBusinessProfile?: boolean;
  createdAt: string;
  lastSeenAt: string;
}

export interface SavedPhoneContact {
  id: string;
  name: string;
  phone1: string;
  phone2?: string;
  linkedUser?: UserPublic;
  createdAt: string;
}

export interface NotificationSettings {
  messages: boolean;
  calls: boolean;
  sound: boolean;
  showMessageText: boolean;
}

export interface PrivacySettings {
  showLastSeen: PrivacyLevel;
  allowCallsFrom: PrivacyLevel;
  allowGroupInvitesFrom: PrivacyLevel;
  readReceipts: boolean;
  showAvatar: PrivacyLevel;
  showBio: PrivacyLevel;
}

export interface BusinessQuickReply {
  id: string;
  shortcut: string;
  text: string;
}

export interface BusinessCatalogItem {
  id: string;
  title: string;
  price: string;
  description: string;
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

export interface AppearanceSettings {
  wallpaper: ChatWallpaperId;
  fontSize: MessageFontSize;
  showContactPhotoWatermark: boolean;
  appIconVariant?: AppIconVariant;
}

export interface SelfUser extends UserPublic {
  phone: string;
  secondaryPhone?: string;
  phoneVerified: boolean;
  allowFindByPhone: boolean;
  notificationSettings: NotificationSettings;
  privacySettings?: PrivacySettings;
  appearanceSettings?: AppearanceSettings;
  businessProfile?: BusinessProfile;
  preferredLang?: Language;
  contactIds?: string[];
  savedPhoneContacts?: SavedPhoneContact[];
  hiddenChatIds?: string[];
  lockedChatIds?: string[];
  pinnedChatIds?: string[];
  mutedChatIds?: string[];
  blockedUserIds?: string[];
  acceptedOfferAt?: string;
  acceptedOfferVersion?: string;
}

export type ChatType = 'direct' | 'group' | 'channel' | 'saved';

export type MessageType =
  | 'text'
  | 'image'
  | 'voice'
  | 'video_note'
  | 'file'
  | 'location'
  | 'contact'
  | 'call'
  | 'poll'
  | 'sticker';

export type StickerShape = 'square' | 'circle' | 'heart' | 'star';

export type CallMediaType = 'audio' | 'video';
export type CallRecordStatus = 'completed' | 'missed';

export type MessageReactions = Record<string, string[]>;

export interface MessageReactionUpdate {
  chatId: string;
  messageId: string;
  reactions: MessageReactions;
}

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

export interface MessageContactCard {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  avatarColor: string;
  bio: string;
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

export interface MessageItem {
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
  contactCard?: MessageContactCard;
  viewOnce?: boolean;
  viewOnceConsumed?: boolean;
  isAutoReply?: boolean;
  starredByUserIds?: string[];
  durationSec?: number;
  callType?: CallMediaType;
  callStatus?: CallRecordStatus;
  poll?: MessagePoll;
  expiresAt?: string;
  reactions?: MessageReactions;
  replyTo?: MessageReplyRef;
  forwardedFrom?: MessageForwardRef;
  editedAt?: string;
  transcript?: string;
  mentionUserIds?: string[];
  readBy: string[];
  createdAt: string;
}

export type ThemeMode = 'dark' | 'light';

export interface CallHistoryItem {
  id: string;
  chatId: string;
  direction: 'outgoing' | 'incoming';
  mediaType: CallMediaType;
  status: CallRecordStatus;
  durationSec?: number;
  createdAt: string;
  peer: UserPublic;
}

export interface ChatSummary {
  id: string;
  type: ChatType;
  title: string;
  avatarColor: string;
  isPublic?: boolean;
  description?: string;
  communityId?: string;
  participantIds: string[];
  participants: UserPublic[];
  adminIds?: string[];
  onlyAdminsCanEditInfo?: boolean;
  onlyAdminsCanInvite?: boolean;
  inviteCode?: string;
  pinnedMessageId?: string;
  disappearingTimerSec?: number;
  lastMessage: MessageItem | null;
  unreadCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledMessageItem {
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

export interface CustomStickerItem {
  id: string;
  ownerId: string;
  label: string;
  imageUrl: string;
  mediaMime?: string;
  shape?: StickerShape;
  createdAt: string;
}

export interface StoryItem {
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
  author?: UserPublic;
}

export interface StarredMessageItem {
  chatId: string;
  chatTitle: string;
  chatType: ChatType;
  senderName: string;
  message: MessageItem;
}

export interface BroadcastListItem {
  id: string;
  ownerId: string;
  title: string;
  recipientIds: string[];
  recipients: UserPublic[];
  createdAt: string;
  updatedAt: string;
}

export interface DiscoverChannelItem {
  id: string;
  title: string;
  description: string;
  avatarColor: string;
  subscriberCount: number;
  isSubscribed: boolean;
  createdAt: string;
}

export interface CommunityGroupSummary {
  id: string;
  title: string;
  type: ChatType;
  avatarColor: string;
  participantCount: number;
  isMember: boolean;
}

export interface CommunityItem {
  id: string;
  title: string;
  description: string;
  avatarColor: string;
  createdBy: string;
  adminIds: string[];
  memberIds: string[];
  groupIds: string[];
  groups: CommunityGroupSummary[];
  isMember: boolean;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GroupCallState {
  chatId: string;
  active: boolean;
  mediaType: CallMediaType;
  startedBy: string;
  participantIds: string[];
}

export interface UserSessionItem {
  id: string;
  deviceLabel: string;
  ipHint: string;
  createdAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export type FeedbackCategory = 'bug' | 'idea' | 'question' | 'other';

export interface FeedbackItem {
  id: string;
  userId: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  rating?: number;
  createdAt: string;
}

export type CallSignalEvent =
  | {
      type: 'call:incoming';
      payload: {
        callId: string;
        chatId: string;
        mediaType: CallMediaType;
        caller: UserPublic;
      };
    }
  | {
      type: 'call:accepted';
      payload: {
        callId: string;
      };
    }
  | {
      type: 'call:offer';
      payload: {
        callId: string;
        sdp: RTCSessionDescriptionInit;
      };
    }
  | {
      type: 'call:answer';
      payload: {
        callId: string;
        sdp: RTCSessionDescriptionInit;
      };
    }
  | {
      type: 'call:ice';
      payload: {
        callId: string;
        candidate: RTCIceCandidateInit;
      };
    }
  | {
      type: 'call:busy';
      payload: {
        callId: string;
      };
    }
  | {
      type: 'call:unavailable';
      payload: {
        callId: string;
      };
    }
  | {
      type: 'call:timeout';
      payload: {
        callId: string;
      };
    }
  | {
      type: 'call:ended';
      payload: {
        callId: string;
        reason: 'rejected' | 'hangup' | 'timeout' | 'disconnect';
      };
    }
  | {
      type: 'call:relay-video';
      payload: {
        callId: string;
        frame: string;
      };
    }
  | {
      type: 'call:relay-audio';
      payload: {
        callId: string;
        pcm: string;
        sampleRate: number;
      };
    }
  | {
      type: 'call:relay-cam-state';
      payload: {
        callId: string;
        cameraOff: boolean;
      };
    }
  | {
      type: 'group-call:state';
      payload: GroupCallState;
    }
  | {
      type: 'group-call:incoming';
      payload: {
        chatId: string;
        mediaType: CallMediaType;
        caller: UserPublic;
        chatTitle: string;
      };
    }
  | {
      type: 'group-call:peer-joined';
      payload: {
        chatId: string;
        userId: string;
      };
    }
  | {
      type: 'group-call:peer-left';
      payload: {
        chatId: string;
        userId: string;
      };
    }
  | {
      type: 'group-call:signal';
      payload: {
        chatId: string;
        fromUserId: string;
        kind: 'offer' | 'answer' | 'ice';
        data: unknown;
      };
    };

export interface GlobalSearchResult {
  messageId: string;
  chatId: string;
  chatTitle: string;
  chatType: ChatType;
  senderId: string;
  senderName: string;
  type: MessageType;
  text: string;
  createdAt: string;
}

export interface InvitePreview {
  chatId: string;
  type: 'group' | 'channel';
  title: string;
  avatarColor: string;
  participantCount: number;
  isMember: boolean;
}

export interface QueuedOutgoingMessage {
  localId: string;
  chatId: string;
  type: 'text';
  text: string;
  replyTo?: MessageReplyRef;
  createdAt: string;
  status: 'queued' | 'sending' | 'failed';
}

export interface WeatherDayForecast {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
}

export interface WeatherForecastData {
  city: string;
  latitude: number;
  longitude: number;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
  daily: WeatherDayForecast[];
  fetchedAt: string;
}

export interface WeatherCityResult {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface MarketRatesData {
  updatedAt: string;
  fx: Partial<Record<'TJS' | 'EUR' | 'RUB' | 'CNY' | 'UZS' | 'KZT' | 'KGS' | 'TRY', number>>;
  goldUsdOz: number | null;
  goldUsdGram: number | null;
  silverUsdOz: number | null;
  silverUsdGram: number | null;
  btcUsd: number | null;
}

export type TickerItemId =
  | 'weather'
  | 'usd'
  | 'gold'
  | 'eur'
  | 'rub'
  | 'cny'
  | 'silver'
  | 'btc'
  | 'uzs'
  | 'kzt'
  | 'kgs'
  | 'try';

export type TickerBaseCurrency = 'TJS' | 'RUB' | 'USD';
export type GoldUnit = 'gram' | 'oz';

export interface TickerSettings {
  enabledItems: TickerItemId[];
  rotationIntervalSec: number;
  baseCurrency: TickerBaseCurrency;
  goldUnit: GoldUnit;
}

