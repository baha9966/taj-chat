import {
  Archive,
  ArrowLeft,
  Ban,
  BarChart3,
  Bell,
  BellOff,
  Briefcase,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Contact2,
  Download,
  ExternalLink,
  EyeOff,
  FileImage,
  FileText,
  FileVideo,
  Flame,
  FolderOpen,
  Forward,
  Gift,
  ImagePlus,
  Info,
  Languages,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  Megaphone,
  Mic,
  Paperclip,
  PartyPopper,
  Pencil,
  Phone,
  PhoneCall,
  PhoneMissed,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  ShieldCheck,
  Smile,
  SmilePlus,
  Sparkles,
  Square,
  Star,
  Trash2,
  Unlock,
  Video,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ApiError,
  consumeViewOnceMessage,
  createCustomSticker,
  deleteCustomSticker,
  deleteMessage,
  editMessage,
  fetchCustomStickers,
  fetchMessages,
  pinMessageInChat,
  reverseGeocodeLocation,
  searchUsers,
  sendMessage,
  starMessage,
  synthesizeTranslationSpeech,
  toggleMessageReaction,
  transcribeVoiceMessage,
  translateMessageText,
  unpinMessageInChat,
  unstarMessage,
  updateLiveLocationMessage,
  uploadMediaDataUrl,
  uploadRawMediaFile,
  voteMessagePoll,
} from '../api/client';
import {
  CELEBRATION_BURST_EMOJIS,
  QUICK_REACTIONS,
  analyzeEmojiOnlyText,
  findSmartEmojiMatches,
  getRecentEmojis,
  getSavedEmojiSkinTone,
  recordRecentEmoji,
  splitTextWithEmojis,
} from '../utils/emojiHelpers';
import { exportChatHistory } from '../utils/chatExport';
import { getDaysUntilBirthday } from '../utils/birthdays';
import { playOutgoingMessageSound } from '../utils/soundEngine';
import { findSmartStickerMatches, type StickerDefinition } from '../utils/stickers';
import { DigitalEmoji } from './DigitalEmoji';
import type { TranslationDict } from '../i18n/translations';
import type {
  CallMediaType,
  ChatSummary,
  CustomStickerItem,
  GroupCallState,
  Language,
  MessageItem,
  MessageReactionUpdate,
  MessageReactions,
  MessageReplyRef,
  QueuedOutgoingMessage,
  SelfUser,
  StickerShape,
  TranslationLanguage,
  UserPublic,
} from '../types';
import { Avatar } from './Avatar';
import { BusinessProfileModal } from './BusinessProfileModal';
import { ChatMediaGalleryModal } from './ChatMediaGalleryModal';
import { ChatSummaryModal } from './ChatSummaryModal';
import { CreatePollModal } from './CreatePollModal';
import { EmojiPickerPanel } from './EmojiPickerPanel';
import { ForwardMessageModal } from './ForwardMessageModal';
import { GroupManagementSection } from './GroupManagementSection';
import { PhotoEditorModal } from './PhotoEditorModal';
import { ScheduledMessagesModal } from './ScheduledMessagesModal';
import { StickerCreatorModal } from './StickerCreatorModal';
import { StickerGraphic } from './StickerGraphic';
import { TypingIndicator, useTypingIndicator } from './TypingIndicator';
import { VideoNotePlayer } from './VideoNotePlayer';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';

interface ChatWindowProps {
  chat: ChatSummary;
  chats: ChatSummary[];
  currentUser: SelfUser;
  lang: Language;
  t: TranslationDict;
  typingUserIds: string[];
  onBackMobile: () => void;
  onEmitTyping: (chatId: string, isTyping: boolean) => void;
  onMessagesLoaded: (chatId: string) => void;
  onStartCall: (chatId: string, peer: UserPublic, mediaType: CallMediaType) => void;
  onStartGroupCall?: (chatId: string, mediaType: CallMediaType) => void;
  groupCallState?: GroupCallState | null;
  onHideChat: (chatId: string) => Promise<void>;
  isChatPinned: boolean;
  onTogglePinChat: (chatId: string) => Promise<void>;
  isChatMuted?: boolean;
  onToggleMuteChat?: (chatId: string) => Promise<void>;
  isChatLocked?: boolean;
  onToggleLockChat?: (chatId: string) => Promise<void>;
  onStartDirectChat?: (userId: string) => void;
  onUpdateDisappearingTimer?: (chatId: string, sec: 0 | 86400 | 604800) => Promise<void>;
  onChatUpdated: (chat: ChatSummary) => void;
  onChatRemoved: (chatId: string) => void;
  onForwardComplete: (createdMessages: MessageItem[]) => void;
  isPeerBlocked: boolean;
  onBlockContact: (userId: string) => Promise<void>;
  onUnblockContact: (userId: string) => Promise<void>;
  incomingMessages: MessageItem[];
  updatedMessages: MessageItem[];
  deletedMessageIds: string[];
  reactionUpdates: MessageReactionUpdate[];
  isOffline?: boolean;
  scrollToMessageId?: string | null;
  onScrolledToMessage?: () => void;
  queuedMessages?: QueuedOutgoingMessage[];
  onQueueOfflineMessage?: (payload: { chatId: string; text: string; replyTo?: MessageReplyRef }) => void;
  onRetryQueuedMessage?: (localId: string) => void;
  onRemoveQueuedMessage?: (localId: string) => void;
  peerBirthday?: string;
  onCongratulateBirthday?: (user: UserPublic) => void;
}

function getChatTitle(chat: ChatSummary, currentUserId: string, t: TranslationDict): string {
  if (chat.type === 'saved') return t.savedMessagesTitle;
  if (chat.type === 'group') return chat.title || t.groupChatMode;
  if (chat.type === 'channel') return chat.title || t.channelChatMode;
  const peer = chat.participants.find((p) => p.id !== currentUserId) || chat.participants[0];
  return peer?.displayName || t.appName;
}

function getLocaleTag(lang: Language): string {
  if (lang === 'tj') return 'tg-TJ';
  if (lang === 'en') return 'en-US';
  if (lang === 'zh') return 'zh-CN';
  return 'ru-RU';
}

function formatMessageTime(iso: string, lang: Language): string {
  const d = new Date(iso);
  return d.toLocaleTimeString(getLocaleTag(lang), { hour: '2-digit', minute: '2-digit' });
}

function formatDateHeading(iso: string, lang: Language, t: TranslationDict): string {
  const d = new Date(iso);
  const now = new Date();
  const todayStr = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (d.toDateString() === todayStr) return t.today;
  if (d.toDateString() === yesterday.toDateString()) return t.yesterday;

  return d.toLocaleDateString(getLocaleTag(lang), {
    day: 'numeric',
    month: 'long',
  });
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatCallRecordText(msg: MessageItem, t: TranslationDict): string {
  if (msg.callStatus !== 'completed') {
    return t.callHistoryMissed;
  }
  const label = msg.callType === 'video' ? t.callHistoryVideo : t.callHistoryVoice;
  const total = Math.max(1, msg.durationSec || 0);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${label}, ${mins} ${t.minShort} ${secs.toString().padStart(2, '0')} ${t.secShort}`;
}

interface MessageTranslationEntry {
  status: 'loading' | 'done';
  text?: string;
}

const CLIENT_TRANSLATION_CACHE = new Map<string, string>();
const CLIENT_TTS_AUDIO_CACHE = new Map<string, string>();
const CLIENT_TTS_CACHE_MAX = 60;
const TRANSLATION_LANG_STORAGE_KEY = 'taj-chat-translation-language';
const TRANSLATION_LANG_BY_CHAT_STORAGE_KEY = 'taj-chat-translation-lang-by-chat';
const AUTO_TRANSLATE_STORAGE_KEY = 'taj-chat-auto-translate';

function normalizeStoredTranslationLang(raw: string | null, fallback: Language): TranslationLanguage {
  if (raw === 'ru' || raw === 'en' || raw === 'zh-CN') return raw;
  if (raw === 'zh') return 'zh-CN';
  if (raw === 'tg' || raw === 'tj') return 'tg';
  return fallback === 'tj' ? 'tg' : fallback === 'zh' ? 'zh-CN' : fallback;
}

function getSavedTranslationLang(fallback: Language): TranslationLanguage {
  try {
    return normalizeStoredTranslationLang(
      window.localStorage.getItem(TRANSLATION_LANG_STORAGE_KEY),
      fallback,
    );
  } catch {
    return fallback === 'tj' ? 'tg' : fallback === 'zh' ? 'zh-CN' : fallback;
  }
}

function getSavedTranslationLangForChat(chatId: string, fallback: Language): TranslationLanguage {
  try {
    const rawMap = window.localStorage.getItem(TRANSLATION_LANG_BY_CHAT_STORAGE_KEY);
    if (rawMap) {
      const parsed = JSON.parse(rawMap) as Record<string, string>;
      if (parsed && typeof parsed[chatId] === 'string') {
        return normalizeStoredTranslationLang(parsed[chatId], fallback);
      }
    }
  } catch {
    // Ignore storage errors
  }
  return getSavedTranslationLang(fallback);
}

function saveTranslationLangForChat(chatId: string, nextLang: TranslationLanguage) {
  try {
    window.localStorage.setItem(TRANSLATION_LANG_STORAGE_KEY, nextLang);
    const rawMap = window.localStorage.getItem(TRANSLATION_LANG_BY_CHAT_STORAGE_KEY);
    const parsed = rawMap ? (JSON.parse(rawMap) as Record<string, string>) : {};
    const nextMap = parsed && typeof parsed === 'object' ? { ...parsed, [chatId]: nextLang } : { [chatId]: nextLang };
    window.localStorage.setItem(TRANSLATION_LANG_BY_CHAT_STORAGE_KEY, JSON.stringify(nextMap));
  } catch {
    // Ignore storage errors
  }
}

function getSavedAutoTranslate(): boolean {
  try {
    const val = window.localStorage.getItem(AUTO_TRANSLATE_STORAGE_KEY);
    return val !== '0';
  } catch {
    return true;
  }
}

function hasTranslatableText(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (analyzeEmojiOnlyText(trimmed) !== null) return false;
  return /[\p{L}\p{N}]/u.test(trimmed);
}

function getTranslatableSourceText(msg: MessageItem): string {
  if (msg.type === 'voice') {
    return (msg.transcript || '').trim();
  }
  return (msg.text || '').trim();
}

function getReplySnippetText(
  reply: MessageReplyRef | null | undefined,
  t: TranslationDict,
): string {
  if (!reply) return '';
  if (reply.type === 'voice') return `🎤 ${t.replyVoiceLabel}`;
  if (reply.type === 'video_note') return `🎥 ${t.replyVideoNoteLabel}`;
  if (reply.type === 'image') return reply.text ? `📷 ${reply.text}` : `📷 ${t.replyPhotoLabel}`;
  if (reply.type === 'file') return `📎 ${reply.text || t.replyFileLabel}`;
  if (reply.type === 'location') return `📍 ${reply.text || t.replyLocationLabel}`;
  if (reply.type === 'contact') return `👤 ${reply.text || t.contactCardMessageLabel}`;
  if (reply.type === 'poll') return `📊 ${reply.text || t.pollMessageLabel}`;
  if (reply.type === 'sticker') return `✨ ${reply.text || t.stickerMessageLabel}`;
  return reply.text || '';
}

function getMessagePreviewSnippet(msg: MessageItem, t: TranslationDict): string {
  if (msg.viewOnce) {
    return `🔥 ${msg.type === 'video_note' ? t.viewOnceVideoLabel : t.viewOncePhotoLabel}`;
  }
  if (msg.type === 'voice') return `🎤 ${msg.transcript || t.replyVoiceLabel}`;
  if (msg.type === 'video_note') return `🎥 ${t.videoNoteMessage}`;
  if (msg.type === 'image') return msg.text ? `📷 ${msg.text}` : `📷 ${t.replyPhotoLabel}`;
  if (msg.type === 'file') return `📎 ${msg.fileName || msg.text || t.replyFileLabel}`;
  if (msg.type === 'location') return `📍 ${msg.locationName || msg.text || t.replyLocationLabel}`;
  if (msg.type === 'contact') return `👤 ${msg.contactCard?.displayName || msg.text || t.contactCardMessageLabel}`;
  if (msg.type === 'poll') return `📊 ${msg.poll?.question || msg.text || t.pollMessageLabel}`;
  if (msg.type === 'sticker') return `✨ ${msg.text || t.stickerMessageLabel}`;
  return msg.text || '';
}

function formatExpiresRemaining(expiresAt: string, t: TranslationDict): string {
  const diffMs = Date.parse(expiresAt) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return `0 ${t.minShort}`;
  const mins = Math.ceil(diffMs / 60_000);
  if (mins < 60) return `${mins}${t.minShort}`;
  const hrs = Math.ceil(diffMs / 3_600_000);
  if (hrs < 48) return `${hrs}h`;
  return `${Math.ceil(diffMs / 86_400_000)}d`;
}

const MAX_RAW_MEDIA_BYTES = 50 * 1024 * 1024;

const ALLOWED_RAW_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/x-ms-bmp',
  'image/heic',
  'image/heif',
  'image/tiff',
  'image/avif',
]);

const ALLOWED_RAW_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-matroska',
  'video/matroska',
  'video/x-msvideo',
  'video/avi',
  'video/3gpp',
  'video/mpeg',
  'video/ogg',
]);

const ALLOWED_RAW_DOC_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'application/json',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/vnd.rar',
  'application/x-7z-compressed',
  'application/rtf',
  'text/rtf',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
]);

const ALLOWED_RAW_IMAGE_EXTS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'heic',
  'heif',
  'tif',
  'tiff',
  'avif',
]);

const ALLOWED_RAW_VIDEO_EXTS = new Set([
  'mp4',
  'mov',
  'webm',
  'mkv',
  'avi',
  '3gp',
  'mpeg',
  'mpg',
  'ogv',
]);

const ALLOWED_RAW_DOC_EXTS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'csv',
  'json',
  'zip',
  'rar',
  '7z',
  'rtf',
  'odt',
  'ods',
]);

function getFileExt(nameOrUrl?: string): string {
  if (!nameOrUrl) return '';
  const clean = nameOrUrl.split('?')[0];
  const idx = clean.lastIndexOf('.');
  return idx >= 0 ? clean.slice(idx + 1).toLowerCase() : '';
}

function detectRawMediaKind(file: File): 'image' | 'video' | 'document' | null {
  const mime = (file.type || '').split(';')[0].trim().toLowerCase();
  const ext = getFileExt(file.name);
  if (ALLOWED_RAW_IMAGE_MIMES.has(mime)) return 'image';
  if (ALLOWED_RAW_VIDEO_MIMES.has(mime)) return 'video';
  if (ALLOWED_RAW_DOC_MIMES.has(mime)) return 'document';
  if (!mime || mime === 'application/octet-stream') {
    if (ALLOWED_RAW_IMAGE_EXTS.has(ext)) return 'image';
    if (ALLOWED_RAW_VIDEO_EXTS.has(ext)) return 'video';
    if (ALLOWED_RAW_DOC_EXTS.has(ext)) return 'document';
  }
  if (ALLOWED_RAW_DOC_EXTS.has(ext)) return 'document';
  return null;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb >= 10 ? mb.toFixed(1) : mb.toFixed(2)} MB`;
}

function buildOriginalDownloadUrl(mediaUrl: string, fileName?: string): string {
  if (!/^\/api\/media\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(mediaUrl)) {
    return '#';
  }
  return `${mediaUrl}?download=1&name=${encodeURIComponent(fileName || 'file')}`;
}

function buildOsmEmbedUrl(lat: number, lng: number, delta = 0.0045): string {
  const minLng = (lng - delta).toFixed(6);
  const minLat = (lat - delta).toFixed(6);
  const maxLng = (lng + delta).toFixed(6);
  const maxLat = (lat + delta).toFixed(6);
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${latStr}%2C${lngStr}`;
}

function buildOsmLinkUrl(lat: number, lng: number): string {
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${latStr}&mlon=${lngStr}#map=16/${latStr}/${lngStr}`;
}

function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

export function ChatWindow({
  chat,
  chats,
  currentUser,
  lang,
  t,
  typingUserIds,
  onBackMobile,
  onEmitTyping,
  onMessagesLoaded,
  onStartCall,
  onStartGroupCall,
  groupCallState,
  onHideChat,
  isChatPinned,
  onTogglePinChat,
  isChatMuted = false,
  onToggleMuteChat,
  isChatLocked = false,
  onToggleLockChat,
  onStartDirectChat,
  onUpdateDisappearingTimer,
  onChatUpdated,
  onChatRemoved,
  onForwardComplete,
  isPeerBlocked,
  onBlockContact,
  onUnblockContact,
  incomingMessages,
  updatedMessages,
  deletedMessageIds,
  reactionUpdates,
  isOffline = false,
  scrollToMessageId = null,
  onScrolledToMessage,
  queuedMessages = [],
  onQueueOfflineMessage,
  onRetryQueuedMessage,
  onRemoveQueuedMessage,
  peerBirthday,
  onCongratulateBirthday,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [translationNotice, setTranslationNotice] = useState('');
  const [showInfo, setShowInfo] = useState(false);
  const [showTranslateBar, setShowTranslateBar] = useState(false);
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState<boolean>(() => getSavedAutoTranslate());
  const [translationLang, setTranslationLang] = useState<TranslationLanguage>(() =>
    getSavedTranslationLangForChat(chat.id, lang),
  );
  const [translationsByMsgId, setTranslationsByMsgId] = useState<Record<string, MessageTranslationEntry>>({});
  const [speakingState, setSpeakingState] = useState<{ msgId: string; status: 'loading' | 'playing' } | null>(null);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [hidingChat, setHidingChat] = useState(false);
  const [blockConfirmMode, setBlockConfirmMode] = useState<'block' | 'unblock' | null>(null);
  const [blockingContact, setBlockingContact] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<{ url: string; fileName?: string } | null>(null);

  // Reply / Edit / Forward / Pin / Search / Transcribe state
  const [replyToMsg, setReplyToMsg] = useState<MessageItem | null>(null);
  const [editingMsg, setEditingMsg] = useState<MessageItem | null>(null);
  const [forwardMsg, setForwardMsg] = useState<MessageItem | null>(null);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [chatSearchIdx, setChatSearchIdx] = useState(0);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [transcribingMsgIds, setTranscribingMsgIds] = useState<Record<string, boolean>>({});

  // Emoji picker, reaction & live burst effect state
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiPickerInitialTab, setEmojiPickerInitialTab] = useState<'emoji' | 'sticker' | 'gif'>('emoji');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => getRecentEmojis());
  const [reactionTargetMsgId, setReactionTargetMsgId] = useState<string | null>(null);
  const [reactionFullPickerMsgId, setReactionFullPickerMsgId] = useState<string | null>(null);
  const [burstParticles, setBurstParticles] = useState<
    Array<{
      id: string;
      emoji: string;
      xPct: number;
      delayMs: number;
      dxMid: number;
      dx: number;
      rot: number;
      rotEnd: number;
      size: number;
    }>
  >([]);

  // Pending photo preview / editor before sending
  const [pendingPhoto, setPendingPhoto] = useState<{ dataUrl: string; name: string } | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoEditorDataUrl, setPhotoEditorDataUrl] = useState<string | null>(null);

  // @mention autocomplete state
  const [mentionState, setMentionState] = useState<{ startIndex: number; query: string } | null>(null);
  const [mentionHighlightIdx, setMentionHighlightIdx] = useState(0);

  // Pending original (uncompressed) photo/video/document file before sending
  const [pendingRawFile, setPendingRawFile] = useState<{
    file: File;
    kind: 'image' | 'video' | 'document';
    previewUrl: string | null;
  } | null>(null);
  const [rawFileCaption, setRawFileCaption] = useState('');
  const [brokenFileThumbIds, setBrokenFileThumbIds] = useState<Record<string, boolean>>({});

  // Attachment menu & geolocation confirmation state
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [locatingUser, setLocatingUser] = useState(false);
  const [pendingLocation, setPendingLocation] = useState<{
    lat: number;
    lng: number;
    accuracy?: number;
    placeName: string | null;
    resolvingPlace: boolean;
    mapUrl: string;
  } | null>(null);
  const [locationCaption, setLocationCaption] = useState('');
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [pollCreating, setPollCreating] = useState(false);
  const [votingPollMsgId, setVotingPollMsgId] = useState<string | null>(null);
  const [updatingTimer, setUpdatingTimer] = useState(false);
  const [mediaGalleryOpen, setMediaGalleryOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [customStickers, setCustomStickers] = useState<CustomStickerItem[]>([]);
  const [stickerCreatorOpen, setStickerCreatorOpen] = useState(false);

  // View Once, Live Location, Contact Card, Starred & Business features state
  const [viewOnceDraft, setViewOnceDraft] = useState(false);
  const [viewOnceModal, setViewOnceModal] = useState<{
    msgId: string;
    mediaUrl: string;
    mediaMime: string;
    kind: 'image' | 'video' | 'file';
    text: string;
  } | null>(null);
  const [viewOnceLoadingId, setViewOnceLoadingId] = useState<string | null>(null);
  const [liveDurationMin, setLiveDurationMin] = useState<0 | 15 | 60>(0);
  const [liveTick, setLiveTick] = useState(0);
  const [contactPickerOpen, setContactPickerOpen] = useState(false);
  const [contactPickerQuery, setContactPickerQuery] = useState('');
  const [contactCandidates, setContactCandidates] = useState<UserPublic[]>([]);
  const [contactPickerLoading, setContactPickerLoading] = useState(false);
  const [businessModalUserId, setBusinessModalUserId] = useState<string | null>(null);
  const [quickReplyQuery, setQuickReplyQuery] = useState<string | null>(null);
  const [starringMsgId, setStarringMsgId] = useState<string | null>(null);
  const [lockingChat, setLockingChat] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartRef = useRef<number>(0);
  const cancelRecordingFlagRef = useRef<boolean>(false);

  // Video note ("кружочек") recording state
  const [isRecordingVideoNote, setIsRecordingVideoNote] = useState(false);
  const [videoNoteSeconds, setVideoNoteSeconds] = useState(0);
  const videoNoteRecorderRef = useRef<MediaRecorder | null>(null);
  const videoNoteChunksRef = useRef<BlobPart[]>([]);
  const videoNoteStreamRef = useRef<MediaStream | null>(null);
  const videoNoteTimerRef = useRef<number | null>(null);
  const videoNoteStartRef = useRef<number>(0);
  const cancelVideoNoteFlagRef = useRef<boolean>(false);
  const videoNotePreviewRef = useRef<HTMLVideoElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rawFileInputRef = useRef<HTMLInputElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);
  const attachBtnRef = useRef<HTMLButtonElement | null>(null);
  const emojiBtnRef = useRef<HTMLButtonElement | null>(null);
  const locationRequestIdRef = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const cursorSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const composerPickerRef = useRef<HTMLDivElement | null>(null);
  const reactionBarRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [swipedOpenMsgId, setSwipedOpenMsgId] = useState<string | null>(null);
  const [activeSwipe, setActiveSwipe] = useState<{ msgId: string; offsetX: number } | null>(null);
  const swipeDragRef = useRef<{
    msgId: string;
    pointerId: number;
    startX: number;
    startY: number;
    baseOffset: number;
    locked: 'none' | 'horizontal' | 'vertical';
    replyHapticFired?: boolean;
  } | null>(null);
  const suppressSwipeClickUntilRef = useRef<number>(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messageElementsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const lastTypingEmitAtRef = useRef<number>(0);
  const translationRunRef = useRef(0);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsRequestIdRef = useRef(0);

  const appearance = currentUser.appearanceSettings || {
    wallpaper: 'default',
    fontSize: 'medium',
    showContactPhotoWatermark: true,
  };
  const messageTextSizeClass =
    appearance.fontSize === 'small'
      ? 'text-[13px]'
      : appearance.fontSize === 'large'
        ? 'text-[16px]'
        : 'text-[14.5px]';
  const wallpaperClass =
    appearance.wallpaper && appearance.wallpaper !== 'default'
      ? `tc-wallpaper-${appearance.wallpaper}`
      : '';

  const peer = useMemo(() => {
    if (chat.type !== 'direct') return null;
    return chat.participants.find((p) => p.id !== currentUser.id) || null;
  }, [chat, currentUser.id]);

  const contactPhotoStyle = useMemo<CSSProperties | undefined>(() => {
    if (!appearance.showContactPhotoWatermark) return undefined;
    const rawUrl = peer?.avatarUrl?.trim();
    if (!rawUrl) return undefined;
    if (
      !rawUrl.startsWith('/api/media/') &&
      !rawUrl.startsWith('https://') &&
      !rawUrl.startsWith('http://') &&
      !rawUrl.startsWith('data:image/')
    ) {
      return undefined;
    }
    const safeUrl = rawUrl.replace(/["\\\r\n()]/g, '');
    return {
      ['--contact-photo' as string]: `url("${safeUrl}")`,
    };
  }, [peer?.avatarUrl, appearance.showContactPhotoWatermark]);

  const title = getChatTitle(chat, currentUser.id, t);

  // Load user's custom stickers
  useEffect(() => {
    let cancelled = false;
    fetchCustomStickers()
      .then((res) => {
        if (!cancelled) setCustomStickers(res.stickers);
      })
      .catch(() => {
        // Ignore non-fatal sticker pack load error
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser.id]);

  // Load persisted history whenever chat changes
  useEffect(() => {
    let cancelled = false;
    locationRequestIdRef.current += 1;
    setLoading(true);
    setShowInfo(false);
    setShowTranslateBar(false);
    setHideConfirmOpen(false);
    setBlockConfirmMode(null);
    setPendingPhoto(null);
    setPhotoEditorDataUrl(null);
    setMentionState(null);
    setMentionHighlightIdx(0);
    setPendingRawFile(null);
    setRawFileCaption('');
    setAttachMenuOpen(false);
    setLocatingUser(false);
    setPendingLocation(null);
    setLocationCaption('');
    setReplyToMsg(null);
    setEditingMsg(null);
    setForwardMsg(null);
    setChatSearchOpen(false);
    setChatSearchQuery('');
    setChatSearchIdx(0);
    setHighlightedMsgId(null);
    setText('');
    setTranslationLang(getSavedTranslationLangForChat(chat.id, lang));
    setTranslationsByMsgId({});
    stopTtsPlayback();
    setErrorBanner('');
    setTranslationNotice('');
    setEmojiPickerOpen(false);
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);
    setPollModalOpen(false);
    setViewOnceDraft(false);
    setViewOnceModal(null);
    setLiveDurationMin(0);
    setContactPickerOpen(false);
    setBusinessModalUserId(null);
    setQuickReplyQuery(null);
    setSwipedOpenMsgId(null);
    setActiveSwipe(null);
    swipeDragRef.current = null;

    fetchMessages(chat.id)
      .then((res) => {
        if (!cancelled) {
          setMessages(res.messages);
          onMessagesLoaded(chat.id);
        }
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [chat.id]);

  // Automatically translate incoming messages in the active chat when enabled
  useEffect(() => {
    const run = ++translationRunRef.current;

    if (!autoTranslateEnabled) {
      setTranslationsByMsgId((prev) => {
        let hasLoading = false;
        for (const entry of Object.values(prev)) {
          if (entry.status === 'loading') {
            hasLoading = true;
            break;
          }
        }
        if (!hasLoading) return prev;
        const next: Record<string, MessageTranslationEntry> = {};
        for (const [id, entry] of Object.entries(prev)) {
          if (entry.status !== 'loading') next[id] = entry;
        }
        return next;
      });
      return;
    }

    const translationCandidates = messages.filter((m) => {
      if (m.type === 'call' || m.type === 'poll') return false;
      const src = getTranslatableSourceText(m);
      return hasTranslatableText(src);
    });

    if (translationCandidates.length === 0) {
      setTranslationNotice('');
      return;
    }

    setTranslationNotice('');

    // Populate already-cached translations immediately and mark uncached ones as loading
    const initialEntries: Record<string, MessageTranslationEntry> = {};
    const toFetch: MessageItem[] = [];

    for (const msg of translationCandidates) {
      const sourceText = getTranslatableSourceText(msg);
      const cacheKey = `${translationLang}\u0000${sourceText}`;
      if (CLIENT_TRANSLATION_CACHE.has(cacheKey)) {
        initialEntries[msg.id] = {
          status: 'done',
          text: CLIENT_TRANSLATION_CACHE.get(cacheKey)!,
        };
      } else {
        initialEntries[msg.id] = { status: 'loading' };
        toFetch.push(msg);
      }
    }
    setTranslationsByMsgId(initialEntries);

    if (toFetch.length === 0) return;

    let cancelled = false;
    const targetAtStart = translationLang;
    const chatIdAtStart = chat.id;
    const inFlightByKey = new Map<string, Promise<string>>();
    const queue = [...toFetch].reverse();
    const concurrency = Math.min(3, queue.length);

    async function translateWorker() {
      while (queue.length > 0) {
        if (cancelled || translationRunRef.current !== run) return;
        const msg = queue.shift();
        if (!msg) return;

        const sourceText = getTranslatableSourceText(msg);
        const cacheKey = `${targetAtStart}\u0000${sourceText}`;

        if (CLIENT_TRANSLATION_CACHE.has(cacheKey)) {
          const cached = CLIENT_TRANSLATION_CACHE.get(cacheKey)!;
          setTranslationsByMsgId((prev) => ({
            ...prev,
            [msg.id]: { status: 'done', text: cached },
          }));
          continue;
        }

        let pending = inFlightByKey.get(cacheKey);
        if (!pending) {
          pending = translateMessageText(sourceText, targetAtStart).then((res) => {
            CLIENT_TRANSLATION_CACHE.set(cacheKey, res.translatedText);
            return res.translatedText;
          });
          inFlightByKey.set(cacheKey, pending);
        }

        try {
          const translatedText = await pending;
          if (
            cancelled ||
            translationRunRef.current !== run ||
            chat.id !== chatIdAtStart
          ) {
            return;
          }
          setTranslationsByMsgId((prev) => ({
            ...prev,
            [msg.id]: { status: 'done', text: translatedText },
          }));
        } catch {
          if (
            cancelled ||
            translationRunRef.current !== run ||
            chat.id !== chatIdAtStart
          ) {
            return;
          }
          setTranslationsByMsgId((prev) => {
            if (!(msg.id in prev)) return prev;
            const next = { ...prev };
            delete next[msg.id];
            return next;
          });
          setTranslationNotice(t.translationTemporarilyUnavailable);
        }
      }
    }

    void Promise.all(Array.from({ length: concurrency }, () => translateWorker()));

    return () => {
      cancelled = true;
    };
  }, [chat.id, messages, autoTranslateEnabled, translationLang, currentUser.id, t.translationTemporarilyUnavailable]);

  // Merge real-time incoming messages idempotently
  useEffect(() => {
    const relevant = incomingMessages.filter((m) => m.chatId === chat.id);
    if (relevant.length === 0) return;
    setMessages((prev) => {
      const next = [...prev];
      let changed = false;
      for (const msg of relevant) {
        if (!next.some((existing) => existing.id === msg.id)) {
          next.push(msg);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [incomingMessages, chat.id]);

  // Apply real-time edited/transcribed message updates
  useEffect(() => {
    const relevant = updatedMessages.filter((m) => m.chatId === chat.id);
    if (relevant.length === 0) return;
    setMessages((prev) =>
      prev.map((m) => {
        const latest = [...relevant].reverse().find((u) => u.id === m.id);
        return latest ? latest : m;
      }),
    );
  }, [updatedMessages, chat.id]);

  // Remove deleted messages in real time
  useEffect(() => {
    if (deletedMessageIds.length === 0) return;
    setMessages((prev) => prev.filter((m) => !deletedMessageIds.includes(m.id)));
  }, [deletedMessageIds]);

  // Apply real-time reaction updates
  useEffect(() => {
    const relevant = reactionUpdates.filter((u) => u.chatId === chat.id);
    if (relevant.length === 0) return;
    setMessages((prev) =>
      prev.map((m) => {
        const latest = [...relevant].reverse().find((u) => u.messageId === m.id);
        return latest ? { ...m, reactions: latest.reactions } : m;
      }),
    );
  }, [reactionUpdates, chat.id]);

  // Close attachment menu, emoji picker, or quick reaction bar when clicking/tapping outside
  useEffect(() => {
    if (!attachMenuOpen && !emojiPickerOpen && !reactionTargetMsgId) return;

    function handleOutsidePointerDown(ev: PointerEvent) {
      const target = ev.target as Node | null;
      if (!target) return;

      if (
        attachMenuOpen &&
        attachMenuRef.current &&
        !attachMenuRef.current.contains(target) &&
        (!attachBtnRef.current || !attachBtnRef.current.contains(target))
      ) {
        setAttachMenuOpen(false);
      }

      if (
        emojiPickerOpen &&
        composerPickerRef.current &&
        !composerPickerRef.current.contains(target) &&
        (!emojiBtnRef.current || !emojiBtnRef.current.contains(target))
      ) {
        setEmojiPickerOpen(false);
      }

      if (
        reactionTargetMsgId &&
        reactionBarRef.current &&
        !reactionBarRef.current.contains(target)
      ) {
        setReactionTargetMsgId(null);
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [attachMenuOpen, emojiPickerOpen, reactionTargetMsgId]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, chat.id]);

  // Cleanup recorder & timers on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      if (videoNoteTimerRef.current) window.clearInterval(videoNoteTimerRef.current);
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoNoteStreamRef.current?.getTracks().forEach((track) => track.stop());
      stopTtsPlayback();
    };
  }, []);

  useEffect(() => {
    if (!isRecordingVideoNote) return;
    const video = videoNotePreviewRef.current;
    const stream = videoNoteStreamRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      void video.play().catch(() => {
        // Ignore muted preview play error
      });
    }
  }, [isRecordingVideoNote]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (lastTypingEmitAtRef.current > 0) {
        lastTypingEmitAtRef.current = 0;
        onEmitTyping(chat.id, false);
      }
    };
  }, [chat.id, onEmitTyping]);

  const searchMatches = useMemo(() => {
    const q = chatSearchQuery.trim().toLowerCase();
    if (!chatSearchOpen || !q) return [] as string[];
    return messages
      .filter((m) => {
        if (m.type === 'call') return false;
        const pollHay = m.poll
          ? `${m.poll.question} ${m.poll.options.map((o) => o.text).join(' ')}`
          : '';
        const hay = `${m.text || ''} ${m.fileName || ''} ${m.transcript || ''} ${m.locationName || ''} ${pollHay}`.toLowerCase();
        return hay.includes(q);
      })
      .map((m) => m.id);
  }, [messages, chatSearchOpen, chatSearchQuery]);

  function scrollToAndHighlightMessage(msgId: string) {
    const el = messageElementsRef.current[msgId];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMsgId(null);
    window.requestAnimationFrame(() => {
      setHighlightedMsgId(msgId);
    });
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedMsgId((prev) => (prev === msgId ? null : prev));
    }, 1800);
  }

  useEffect(() => {
    if (!chatSearchOpen || searchMatches.length === 0) {
      setChatSearchIdx(0);
      return;
    }
    const lastIdx = searchMatches.length - 1;
    setChatSearchIdx(lastIdx);
    scrollToAndHighlightMessage(searchMatches[lastIdx]);
  }, [chatSearchOpen, chatSearchQuery]);

  function handleNavigateSearch(delta: -1 | 1) {
    if (searchMatches.length === 0) return;
    const nextIdx = (chatSearchIdx + delta + searchMatches.length) % searchMatches.length;
    setChatSearchIdx(nextIdx);
    scrollToAndHighlightMessage(searchMatches[nextIdx]);
  }

  useEffect(() => {
    if (!scrollToMessageId || loading) return;
    const timer = window.setTimeout(() => {
      if (messageElementsRef.current[scrollToMessageId]) {
        scrollToAndHighlightMessage(scrollToMessageId);
        onScrolledToMessage?.();
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [scrollToMessageId, loading, messages.length]);

  function extractMentionQueryAtCursor(value: string, cursorPos: number): { startIndex: number; query: string } | null {
    if (chat.type !== 'group' && chat.type !== 'channel') return null;
    const before = value.slice(0, Math.max(0, cursorPos));
    const match = before.match(/(^|[\s(])@([a-zA-Z0-9_]{0,24})$/);
    if (!match) return null;
    const startIndex = before.length - match[2].length - 1;
    return { startIndex, query: match[2].toLowerCase() };
  }

  const mentionCandidates = useMemo(() => {
    if (!mentionState || (chat.type !== 'group' && chat.type !== 'channel')) return [];
    const q = mentionState.query;
    return chat.participants
      .filter((p) => p.id !== currentUser.id)
      .filter((p) => {
        if (!q) return true;
        return (
          p.username.toLowerCase().includes(q) ||
          p.displayName.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [mentionState, chat.type, chat.participants, currentUser.id]);

  function syncCursorSelection() {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    cursorSelectionRef.current = { start, end };
    setMentionState(extractMentionQueryAtCursor(text, start));
  }

  function scheduleTypingSignal(hasContent: boolean) {
    if (chat.type === 'saved' || (chat.type === 'channel' && !isChatAdmin)) {
      return;
    }
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (!hasContent) {
      if (lastTypingEmitAtRef.current > 0) {
        lastTypingEmitAtRef.current = 0;
        onEmitTyping(chat.id, false);
      }
      return;
    }
    const nowMs = Date.now();
    if (nowMs - lastTypingEmitAtRef.current >= 2200) {
      lastTypingEmitAtRef.current = nowMs;
      onEmitTyping(chat.id, true);
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      typingTimeoutRef.current = null;
      if (lastTypingEmitAtRef.current > 0) {
        lastTypingEmitAtRef.current = 0;
        onEmitTyping(chat.id, false);
      }
    }, 2400);
  }

  function handleTextChange(val: string) {
    setText(val);
    const el = textareaRef.current;
    const cursorPos = el ? (el.selectionStart ?? val.length) : val.length;
    cursorSelectionRef.current = {
      start: cursorPos,
      end: el ? (el.selectionEnd ?? val.length) : val.length,
    };
    setMentionState(extractMentionQueryAtCursor(val, cursorPos));
    setMentionHighlightIdx(0);
    if (
      currentUser.businessProfile?.enabled &&
      currentUser.businessProfile.quickReplies.length > 0 &&
      val.startsWith('/')
    ) {
      const m = val.match(/^\/([^\s]{0,30})$/);
      setQuickReplyQuery(m ? m[1].toLowerCase() : null);
    } else {
      setQuickReplyQuery(null);
    }
    scheduleTypingSignal(val.trim().length > 0);
  }

  function handleSelectMention(user: UserPublic) {
    if (!mentionState) return;
    const cursorPos = cursorSelectionRef.current.start;
    const before = text.slice(0, mentionState.startIndex);
    const after = text.slice(Math.max(mentionState.startIndex, cursorPos));
    const inserted = `@${user.username} `;
    const nextText = before + inserted + after;
    const nextPos = before.length + inserted.length;
    setText(nextText);
    setMentionState(null);
    setMentionHighlightIdx(0);
    cursorSelectionRef.current = { start: nextPos, end: nextPos };
    scheduleTypingSignal(nextText.trim().length > 0);
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  }

  function handleInsertEmoji(emoji: string) {
    const start = Math.max(0, Math.min(cursorSelectionRef.current.start, text.length));
    const end = Math.max(start, Math.min(cursorSelectionRef.current.end, text.length));
    const nextText = text.slice(0, start) + emoji + text.slice(end);
    const nextPos = start + emoji.length;

    setText(nextText);
    cursorSelectionRef.current = { start: nextPos, end: nextPos };
    setRecentEmojis(recordRecentEmoji(emoji));
    scheduleTypingSignal(nextText.trim().length > 0);

    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el && document.activeElement === el) {
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  }

  function handleStartReply(msg: MessageItem) {
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);
    if (editingMsg) {
      setEditingMsg(null);
      setText('');
    }
    setReplyToMsg(msg);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function handleStartEdit(msg: MessageItem) {
    if (msg.senderId !== currentUser.id || msg.type !== 'text') return;
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);
    setReplyToMsg(null);
    setEditingMsg(msg);
    setText(msg.text);
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(msg.text.length, msg.text.length);
      }
    });
  }

  function handleCancelReplyOrEdit() {
    if (editingMsg) {
      setEditingMsg(null);
      setText('');
    }
    setReplyToMsg(null);
  }

  async function handleSendText(e?: FormEvent) {
    if (e) e.preventDefault();
    if (isPeerBlocked) return;
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    if (!editingMsg && isOffline) {
      if (onQueueOfflineMessage) {
        const replyRef: MessageReplyRef | undefined = replyToMsg
          ? {
              messageId: replyToMsg.id,
              senderId: replyToMsg.senderId,
              senderName:
                chat.participants.find((p) => p.id === replyToMsg.senderId)?.displayName ||
                t.appName,
              type: replyToMsg.type,
              text: replyToMsg.text,
              fileName: replyToMsg.fileName,
            }
          : undefined;
        onQueueOfflineMessage({ chatId: chat.id, text: trimmed, replyTo: replyRef });
        setText('');
        setReplyToMsg(null);
        setMentionState(null);
        cursorSelectionRef.current = { start: 0, end: 0 };
        setEmojiPickerOpen(false);
        return;
      }
      setErrorBanner(t.pwaOfflineSendError);
      return;
    }

    setSending(true);
    setText('');
    setMentionState(null);
    cursorSelectionRef.current = { start: 0, end: 0 };
    setEmojiPickerOpen(false);
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    lastTypingEmitAtRef.current = 0;
    onEmitTyping(chat.id, false);

    if (editingMsg) {
      const targetEdit = editingMsg;
      setEditingMsg(null);
      try {
        const res = await editMessage(chat.id, targetEdit.id, trimmed);
        setMessages((prev) =>
          prev.map((m) => (m.id === res.message.id ? res.message : m)),
        );
        setTranslationsByMsgId((prev) => {
          const next = { ...prev };
          delete next[res.message.id];
          return next;
        });
      } catch (err) {
        setEditingMsg(targetEdit);
        setText(trimmed);
        setErrorBanner(
          err instanceof ApiError && err.code === 'CONTACT_BLOCKED'
            ? t.blockedContactStatus
            : t.errors.GENERIC,
        );
      } finally {
        setSending(false);
      }
      return;
    }

    const activeReply = replyToMsg;
    const replyId = activeReply?.id;
    setReplyToMsg(null);
    try {
      const res = await sendMessage(chat.id, {
        type: 'text',
        text: trimmed,
        replyToMessageId: replyId,
      });
      if (currentUser.notificationSettings?.sound !== false) {
        playOutgoingMessageSound();
      }
      if (analyzeEmojiOnlyText(trimmed) !== null) {
        const firstCelebration = splitTextWithEmojis(trimmed).find(
          (seg) => seg.type === 'emoji' && CELEBRATION_BURST_EMOJIS.has(seg.value),
        );
        if (firstCelebration) {
          triggerEmojiBurst(firstCelebration.value);
        }
      }
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
    } catch (err) {
      if (err instanceof ApiError && err.status === 0 && onQueueOfflineMessage) {
        const replyRef: MessageReplyRef | undefined = activeReply
          ? {
              messageId: activeReply.id,
              senderId: activeReply.senderId,
              senderName:
                chat.participants.find((p) => p.id === activeReply.senderId)?.displayName ||
                t.appName,
              type: activeReply.type,
              text: activeReply.text,
              fileName: activeReply.fileName,
            }
          : undefined;
        onQueueOfflineMessage({ chatId: chat.id, text: trimmed, replyTo: replyRef });
      } else {
        setText(trimmed);
        setErrorBanner(
          err instanceof ApiError && err.code === 'CONTACT_BLOCKED'
            ? t.blockedContactStatus
            : t.errors.NETWORK_ERROR,
        );
      }
    } finally {
      setSending(false);
    }
  }

  async function handleSendSticker(stk: StickerDefinition) {
    if (isPeerBlocked || sending) return;
    if (chat.type === 'channel' && !isChatAdmin) {
      setErrorBanner(t.channelPostForbiddenError);
      return;
    }
    setSending(true);
    setEmojiPickerOpen(false);
    setErrorBanner('');
    const replyId = replyToMsg?.id;
    setReplyToMsg(null);
    try {
      const res = await sendMessage(chat.id, {
        type: 'sticker',
        text: stk.label,
        stickerId: stk.id,
        replyToMessageId: replyId,
      });
      if (currentUser.notificationSettings?.sound !== false) {
        playOutgoingMessageSound();
      }
      if (stk.burstEmoji) {
        triggerEmojiBurst(stk.burstEmoji);
      }
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError && err.code === 'CONTACT_BLOCKED'
          ? t.blockedContactStatus
          : err instanceof ApiError && err.code === 'CHANNEL_POST_FORBIDDEN'
            ? t.channelPostForbiddenError
            : t.errors.GENERIC,
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSendCustomSticker(cstk: CustomStickerItem) {
    if (isPeerBlocked || sending) return;
    if (chat.type === 'channel' && !isChatAdmin) {
      setErrorBanner(t.channelPostForbiddenError);
      return;
    }
    setSending(true);
    setEmojiPickerOpen(false);
    setErrorBanner('');
    const replyId = replyToMsg?.id;
    setReplyToMsg(null);
    try {
      const res = await sendMessage(chat.id, {
        type: 'sticker',
        text: cstk.label,
        stickerId: cstk.id,
        stickerShape: cstk.shape,
        mediaUrl: cstk.imageUrl,
        mediaMime: cstk.mediaMime,
        replyToMessageId: replyId,
      });
      if (currentUser.notificationSettings?.sound !== false) {
        playOutgoingMessageSound();
      }
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError && err.code === 'CONTACT_BLOCKED'
          ? t.blockedContactStatus
          : err instanceof ApiError && err.code === 'CHANNEL_POST_FORBIDDEN'
            ? t.channelPostForbiddenError
            : t.errors.GENERIC,
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitNewSticker(payload: {
    imageDataUrl: string;
    label: string;
    shape: StickerShape;
    sendImmediately: boolean;
  }) {
    const res = await createCustomSticker({
      imageDataUrl: payload.imageDataUrl,
      label: payload.label,
      shape: payload.shape,
    });
    setCustomStickers((prev) => [res.sticker, ...prev]);
    if (payload.sendImmediately && canPostInChat && !isPeerBlocked) {
      const replyId = replyToMsg?.id;
      setReplyToMsg(null);
      const sent = await sendMessage(chat.id, {
        type: 'sticker',
        text: res.sticker.label,
        stickerId: res.sticker.id,
        stickerShape: res.sticker.shape,
        mediaUrl: res.sticker.imageUrl,
        mediaMime: res.sticker.mediaMime,
        replyToMessageId: replyId,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === sent.message.id) ? prev : [...prev, sent.message],
      );
    }
  }

  async function handleDeleteCustomSticker(stickerId: string) {
    try {
      await deleteCustomSticker(stickerId);
      setCustomStickers((prev) => prev.filter((s) => s.id !== stickerId));
    } catch {
      setErrorBanner(t.errors.GENERIC);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (mentionState && mentionCandidates.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionHighlightIdx((prev) => (prev + 1) % mentionCandidates.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionHighlightIdx(
          (prev) => (prev - 1 + mentionCandidates.length) % mentionCandidates.length,
        );
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const picked = mentionCandidates[mentionHighlightIdx] || mentionCandidates[0];
        if (picked) handleSelectMention(picked);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionState(null);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  }

  useEffect(() => {
    const url = pendingRawFile?.previewUrl;
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [pendingRawFile?.previewUrl]);

  function handlePhotoSelected(e: ChangeEvent<HTMLInputElement>) {
    if (isPeerBlocked) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorBanner('');
    setPendingRawFile(null);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (file.type === 'image/gif') {
        setViewOnceDraft(false);
        setPendingPhoto({
          dataUrl,
          name: file.name,
        });
        setPhotoCaption('');
      } else {
        setPhotoEditorDataUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleConfirmEditedPhoto(result: {
    dataUrl: string;
    caption: string;
    viewOnce?: boolean;
  }) {
    if (isPeerBlocked || sending) return;
    setSending(true);
    setErrorBanner('');
    try {
      const uploaded = await uploadMediaDataUrl(result.dataUrl, 'image');
      const replyId = replyToMsg?.id;
      const res = await sendMessage(chat.id, {
        type: 'image',
        text: result.caption,
        mediaUrl: uploaded.url,
        mediaMime: uploaded.mime,
        viewOnce: Boolean(result.viewOnce),
        replyToMessageId: replyId,
      });
      if (currentUser.notificationSettings?.sound !== false) {
        playOutgoingMessageSound();
      }
      setMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message],
      );
      setPhotoEditorDataUrl(null);
      setReplyToMsg(null);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError && err.code === 'CONTACT_BLOCKED'
          ? t.blockedContactStatus
          : t.uploadError,
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSendPhoto() {
    if (isPeerBlocked || !pendingPhoto || sending) return;
    setSending(true);
    setErrorBanner('');
    try {
      const uploaded = await uploadMediaDataUrl(pendingPhoto.dataUrl);
      const replyId = replyToMsg?.id;
      const res = await sendMessage(chat.id, {
        type: 'image',
        text: photoCaption.trim(),
        mediaUrl: uploaded.url,
        mediaMime: uploaded.mime,
        viewOnce: viewOnceDraft,
        replyToMessageId: replyId,
      });
      if (currentUser.notificationSettings?.sound !== false) {
        playOutgoingMessageSound();
      }
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setPendingPhoto(null);
      setPhotoCaption('');
      setViewOnceDraft(false);
      setReplyToMsg(null);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError && err.code === 'CONTACT_BLOCKED'
          ? t.blockedContactStatus
          : t.uploadError,
      );
    } finally {
      setSending(false);
    }
  }

  function handleRawFileSelected(e: ChangeEvent<HTMLInputElement>) {
    if (isPeerBlocked) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorBanner('');

    if (file.size === 0) {
      setErrorBanner(t.fileEmptyError);
      return;
    }
    if (file.size > MAX_RAW_MEDIA_BYTES) {
      setErrorBanner(t.fileTooLargeError);
      return;
    }

    const kind = detectRawMediaKind(file);
    if (!kind) {
      setErrorBanner(t.unsupportedFileTypeError);
      return;
    }

    setPendingPhoto(null);
    setPhotoCaption('');
    setRawFileCaption('');
    setViewOnceDraft(false);
    setPendingRawFile({
      file,
      kind,
      previewUrl: kind === 'image' ? URL.createObjectURL(file) : null,
    });
  }

  async function handleSendRawFile() {
    if (isPeerBlocked || !pendingRawFile || sending) return;
    setSending(true);
    setErrorBanner('');
    try {
      const uploaded = await uploadRawMediaFile(pendingRawFile.file);
      const replyId = replyToMsg?.id;
      const isMediaKind = pendingRawFile.kind === 'image' || pendingRawFile.kind === 'video';
      const res = await sendMessage(chat.id, {
        type: 'file',
        text: rawFileCaption.trim(),
        mediaUrl: uploaded.url,
        mediaMime: uploaded.mime,
        fileName: uploaded.fileName,
        fileSize: uploaded.size,
        viewOnce: isMediaKind ? viewOnceDraft : false,
        replyToMessageId: replyId,
      });
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setPendingRawFile(null);
      setRawFileCaption('');
      setViewOnceDraft(false);
      setReplyToMsg(null);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'CONTACT_BLOCKED') {
          setErrorBanner(t.blockedContactStatus);
        } else if (err.code === 'FILE_TOO_LARGE') {
          setErrorBanner(t.fileTooLargeError);
        } else if (err.code === 'UNSUPPORTED_MEDIA_TYPE') {
          setErrorBanner(t.unsupportedFileTypeError);
        } else if (err.code === 'EMPTY_FILE') {
          setErrorBanner(t.fileEmptyError);
        } else {
          setErrorBanner(t.uploadError);
        }
      } else {
        setErrorBanner(t.uploadError);
      }
    } finally {
      setSending(false);
    }
  }

  function handleRequestGeolocation() {
    if (isPeerBlocked || sending || locatingUser) return;
    setAttachMenuOpen(false);
    setEmojiPickerOpen(false);
    setErrorBanner('');

    if (
      typeof navigator === 'undefined' ||
      !('geolocation' in navigator) ||
      typeof navigator.geolocation?.getCurrentPosition !== 'function'
    ) {
      setErrorBanner(t.geolocationUnavailable);
      return;
    }

    const requestId = ++locationRequestIdRef.current;
    setLocatingUser(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (locationRequestIdRef.current !== requestId) return;
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const accuracy = Number.isFinite(position.coords.accuracy)
          ? Math.round(position.coords.accuracy)
          : undefined;
        const mapUrl = buildOsmLinkUrl(lat, lng);

        setLocatingUser(false);
        setLocationCaption('');
        setPendingLocation({
          lat,
          lng,
          accuracy,
          placeName: null,
          resolvingPlace: true,
          mapUrl,
        });

        void reverseGeocodeLocation(lat, lng, lang)
          .then((res) => {
            if (locationRequestIdRef.current !== requestId) return;
            setPendingLocation((prev) =>
              prev
                ? {
                    ...prev,
                    placeName: res.placeName || null,
                    mapUrl: res.mapUrl || prev.mapUrl,
                    resolvingPlace: false,
                  }
                : null,
            );
          })
          .catch(() => {
            if (locationRequestIdRef.current !== requestId) return;
            setPendingLocation((prev) => (prev ? { ...prev, resolvingPlace: false } : null));
          });
      },
      (geoError) => {
        if (locationRequestIdRef.current !== requestId) return;
        setLocatingUser(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setErrorBanner(t.geolocationPermissionDenied);
        } else if (geoError.code === geoError.TIMEOUT) {
          setErrorBanner(t.geolocationTimeout);
        } else {
          setErrorBanner(t.geolocationUnavailable);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 15000,
      },
    );
  }

  function handleCancelGeolocationModal() {
    locationRequestIdRef.current += 1;
    setLocatingUser(false);
    setPendingLocation(null);
    setLocationCaption('');
    setLiveDurationMin(0);
  }

  async function handleConfirmSendLocation() {
    if (isPeerBlocked || !pendingLocation || sending) return;
    setSending(true);
    setErrorBanner('');
    try {
      const replyId = replyToMsg?.id;
      const res = await sendMessage(chat.id, {
        type: 'location',
        text: locationCaption.trim(),
        latitude: pendingLocation.lat,
        longitude: pendingLocation.lng,
        locationName: pendingLocation.placeName || undefined,
        liveDurationMin: liveDurationMin > 0 ? liveDurationMin : undefined,
        replyToMessageId: replyId,
      });
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setPendingLocation(null);
      setLocationCaption('');
      setLiveDurationMin(0);
      setReplyToMsg(null);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONTACT_BLOCKED') {
        setErrorBanner(t.blockedContactStatus);
      } else {
        setErrorBanner(t.errors.NETWORK_ERROR);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleCreatePoll(payload: {
    question: string;
    multipleChoice: boolean;
    options: string[];
  }) {
    if (isPeerBlocked || pollCreating) return;
    setPollCreating(true);
    setErrorBanner('');
    try {
      const replyId = replyToMsg?.id;
      const res = await sendMessage(chat.id, {
        type: 'poll',
        text: payload.question,
        poll: payload,
        replyToMessageId: replyId,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message],
      );
      setReplyToMsg(null);
      setPollModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONTACT_BLOCKED') {
        setErrorBanner(t.blockedContactStatus);
      } else {
        setErrorBanner(t.errors.GENERIC);
      }
    } finally {
      setPollCreating(false);
    }
  }

  async function handleVotePoll(msg: MessageItem, optionId: string) {
    if (!msg.poll || votingPollMsgId === msg.id) return;
    const currentSelected = msg.poll.options
      .filter((o) => o.voterIds.includes(currentUser.id))
      .map((o) => o.id);

    const nextOptionIds = msg.poll.multipleChoice
      ? currentSelected.includes(optionId)
        ? currentSelected.filter((id) => id !== optionId)
        : [...currentSelected, optionId]
      : currentSelected.includes(optionId)
        ? []
        : [optionId];

    setVotingPollMsgId(msg.id);
    try {
      const res = await voteMessagePoll(chat.id, msg.id, nextOptionIds);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? (res.message ? res.message : { ...m, poll: res.poll }) : m,
        ),
      );
    } catch {
      setErrorBanner(t.errors.GENERIC);
    } finally {
      setVotingPollMsgId(null);
    }
  }

  async function startVoiceRecording() {
    if (isPeerBlocked || isRecording || sending) return;
    setErrorBanner('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      cancelRecordingFlagRef.current = false;
      recordingStartRef.current = Date.now();
      setRecordingSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (recordingTimerRef.current) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        setIsRecording(false);

        if (cancelRecordingFlagRef.current) {
          recordedChunksRef.current = [];
          return;
        }

        const durationSec = Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000));
        const rawMime = (recorder.mimeType || chosenMime || 'audio/webm')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const blobType =
          rawMime === 'video/mp4'
            ? 'audio/mp4'
            : rawMime === 'video/webm'
              ? 'audio/webm'
              : rawMime || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: blobType });
        recordedChunksRef.current = [];

        if (blob.size === 0) return;

        const reader = new FileReader();
        reader.onload = async () => {
          setSending(true);
          try {
            const uploaded = await uploadMediaDataUrl(String(reader.result || ''));
            const replyId = replyToMsg?.id;
            const res = await sendMessage(chat.id, {
              type: 'voice',
              text: '',
              mediaUrl: uploaded.url,
              mediaMime: uploaded.mime,
              durationSec,
              replyToMessageId: replyId,
            });
            setReplyToMsg(null);
            setMessages((prev) =>
              prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message],
            );
          } catch {
            setErrorBanner(t.uploadError);
          } finally {
            setSending(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setErrorBanner(t.micPermissionError);
    }
  }

  function stopAndSendVoice() {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;
    cancelRecordingFlagRef.current = false;
    mediaRecorderRef.current.stop();
  }

  function cancelVoiceRecording() {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      setIsRecording(false);
      return;
    }
    cancelRecordingFlagRef.current = true;
    mediaRecorderRef.current.stop();
  }

  async function startVideoNoteRecording() {
    if (isPeerBlocked || isRecording || isRecordingVideoNote || sending) return;
    if (isOffline) {
      setErrorBanner(t.pwaOfflineSendError);
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorBanner(t.videoNoteUnsupportedError);
      return;
    }
    setErrorBanner('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 480 },
          height: { ideal: 480 },
        },
        audio: true,
      });
      videoNoteStreamRef.current = stream;

      const mimeCandidates = [
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm',
        'video/mp4',
      ];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 650_000 })
        : new MediaRecorder(stream, { videoBitsPerSecond: 650_000 });

      videoNoteChunksRef.current = [];
      cancelVideoNoteFlagRef.current = false;
      videoNoteStartRef.current = Date.now();
      setVideoNoteSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          videoNoteChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (videoNoteTimerRef.current) {
          window.clearInterval(videoNoteTimerRef.current);
          videoNoteTimerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        videoNoteStreamRef.current = null;
        setIsRecordingVideoNote(false);

        if (cancelVideoNoteFlagRef.current) {
          videoNoteChunksRef.current = [];
          return;
        }

        const durationSec = Math.max(
          1,
          Math.min(60, Math.round((Date.now() - videoNoteStartRef.current) / 1000)),
        );
        const rawMime = (recorder.mimeType || chosenMime || 'video/webm')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const blobType = rawMime === 'video/mp4' ? 'video/mp4' : 'video/webm';
        const blob = new Blob(videoNoteChunksRef.current, { type: blobType });
        videoNoteChunksRef.current = [];

        if (blob.size === 0) return;

        const reader = new FileReader();
        reader.onload = async () => {
          setSending(true);
          try {
            const uploaded = await uploadMediaDataUrl(String(reader.result || ''), 'video_note');
            const replyId = replyToMsg?.id;
            const res = await sendMessage(chat.id, {
              type: 'video_note',
              text: '',
              mediaUrl: uploaded.url,
              mediaMime: uploaded.mime,
              durationSec,
              replyToMessageId: replyId,
            });
            setReplyToMsg(null);
            setMessages((prev) =>
              prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message],
            );
          } catch {
            setErrorBanner(t.uploadError);
          } finally {
            setSending(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      videoNoteRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecordingVideoNote(true);
      videoNoteTimerRef.current = window.setInterval(() => {
        setVideoNoteSeconds((prev) => {
          const next = prev + 1;
          if (next >= 60 && videoNoteRecorderRef.current?.state === 'recording') {
            cancelVideoNoteFlagRef.current = false;
            videoNoteRecorderRef.current.stop();
          }
          return next;
        });
      }, 1000);
    } catch {
      setErrorBanner(t.videoNoteCamPermissionError);
    }
  }

  function stopAndSendVideoNote() {
    if (!videoNoteRecorderRef.current || videoNoteRecorderRef.current.state === 'inactive') return;
    cancelVideoNoteFlagRef.current = false;
    videoNoteRecorderRef.current.stop();
  }

  function cancelVideoNoteRecording() {
    if (!videoNoteRecorderRef.current || videoNoteRecorderRef.current.state === 'inactive') {
      setIsRecordingVideoNote(false);
      return;
    }
    cancelVideoNoteFlagRef.current = true;
    videoNoteRecorderRef.current.stop();
  }

  async function handleDeleteMessage(msgId: string) {
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);
    setSwipedOpenMsgId((prev) => (prev === msgId ? null : prev));
    setActiveSwipe((prev) => (prev?.msgId === msgId ? null : prev));
    swipeDragRef.current = null;
    const prevSnapshot = messages;
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    try {
      await deleteMessage(chat.id, msgId);
      if (chat.pinnedMessageId === msgId) {
        onChatUpdated({ ...chat, pinnedMessageId: undefined });
      }
    } catch {
      setMessages(prevSnapshot);
      setErrorBanner(t.errors.GENERIC);
    }
  }

  async function handlePinToggleMessage(msg: MessageItem) {
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);
    try {
      const res =
        chat.pinnedMessageId === msg.id
          ? await unpinMessageInChat(chat.id)
          : await pinMessageInChat(chat.id, msg.id);
      onChatUpdated(res.chat);
    } catch {
      setErrorBanner(t.errors.GENERIC);
    }
  }

  async function handleToggleStarMessage(msg: MessageItem) {
    if (starringMsgId) return;
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);
    setStarringMsgId(msg.id);
    const isStarred = Boolean(msg.starredByUserIds?.includes(currentUser.id));
    try {
      const res = isStarred
        ? await unstarMessage(chat.id, msg.id)
        : await starMessage(chat.id, msg.id);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? res.message : m)));
    } catch {
      setErrorBanner(t.errors.GENERIC);
    } finally {
      setStarringMsgId(null);
    }
  }

  async function handleOpenViewOnce(msg: MessageItem) {
    if (!msg.viewOnce || msg.viewOnceConsumed || viewOnceLoadingId) return;
    if (msg.senderId === currentUser.id && chat.type !== 'saved') return;
    setViewOnceLoadingId(msg.id);
    try {
      const res = await consumeViewOnceMessage(chat.id, msg.id);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? res.message : m)));
      const kind: 'image' | 'video' | 'file' = res.mediaMime.startsWith('video/')
        ? 'video'
        : res.mediaMime.startsWith('image/') || msg.type === 'image'
          ? 'image'
          : 'file';
      setViewOnceModal({
        msgId: msg.id,
        mediaUrl: res.mediaUrl,
        mediaMime: res.mediaMime,
        kind,
        text: res.text || '',
      });
    } catch {
      setErrorBanner(t.errors.GENERIC);
    } finally {
      setViewOnceLoadingId(null);
    }
  }

  async function handleSendContactCard(contactUser: UserPublic) {
    if (isPeerBlocked || sending) return;
    setSending(true);
    setErrorBanner('');
    try {
      const replyId = replyToMsg?.id;
      const res = await sendMessage(chat.id, {
        type: 'contact',
        text: contactUser.displayName,
        contactUserId: contactUser.id,
        replyToMessageId: replyId,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message],
      );
      setContactPickerOpen(false);
      setContactPickerQuery('');
      setReplyToMsg(null);
    } catch {
      setErrorBanner(t.errors.GENERIC);
    } finally {
      setSending(false);
    }
  }

  async function handleStopLiveLocation(msgId: string) {
    try {
      const res = await updateLiveLocationMessage(chat.id, msgId, { stop: true });
      setMessages((prev) => prev.map((m) => (m.id === msgId ? res.message : m)));
    } catch {
      setErrorBanner(t.errors.GENERIC);
    }
  }

  useEffect(() => {
    if (!contactPickerOpen) return;
    let active = true;
    setContactPickerLoading(true);
    searchUsers(contactPickerQuery)
      .then((res) => {
        if (active) setContactCandidates(res.users || []);
      })
      .catch(() => {
        if (active) setContactCandidates([]);
      })
      .finally(() => {
        if (active) setContactPickerLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contactPickerOpen, contactPickerQuery]);

  const activeLiveLocations = useMemo(() => {
    void liveTick;
    const now = Date.now();
    return messages.filter(
      (m) =>
        m.type === 'location' &&
        m.liveUntil &&
        Date.parse(m.liveUntil) > now,
    );
  }, [messages, liveTick]);

  const myActiveLiveLocation = useMemo(
    () => activeLiveLocations.find((m) => m.senderId === currentUser.id) || null,
    [activeLiveLocations, currentUser.id],
  );

  useEffect(() => {
    if (activeLiveLocations.length === 0) return;
    const timer = window.setInterval(() => {
      setLiveTick((v) => v + 1);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [activeLiveLocations.length]);

  useEffect(() => {
    if (!myActiveLiveLocation) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation?.watchPosition) return;
    let lastSentAt = 0;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastSentAt < 15000) return;
        lastSentAt = now;
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        void updateLiveLocationMessage(chat.id, myActiveLiveLocation.id, {
          latitude: lat,
          longitude: lng,
        })
          .then((res) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === res.message.id ? res.message : m)),
            );
          })
          .catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 12000 },
    );
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [chat.id, myActiveLiveLocation?.id]);

  async function handleTranscribeVoice(msg: MessageItem) {
    if (msg.type !== 'voice' || transcribingMsgIds[msg.id]) return;
    setTranscribingMsgIds((prev) => ({ ...prev, [msg.id]: true }));
    setTranslationNotice('');
    try {
      const res = await transcribeVoiceMessage(msg.id, chat.id);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? res.message : m)),
      );
    } catch {
      setTranslationNotice(t.transcribeUnavailableNotice);
    } finally {
      setTranscribingMsgIds((prev) => {
        const next = { ...prev };
        delete next[msg.id];
        return next;
      });
    }
  }

  function computeNextReactions(
    existing: MessageReactions | undefined,
    userId: string,
    emoji: string,
  ): { next: MessageReactions; added: boolean } {
    const next: MessageReactions = {};
    let alreadyHadSame = false;
    if (existing) {
      for (const [key, users] of Object.entries(existing)) {
        if (!Array.isArray(users)) continue;
        if (key === emoji && users.includes(userId)) {
          alreadyHadSame = true;
        }
        const filtered = users.filter((uid) => uid !== userId);
        if (filtered.length > 0) {
          next[key] = filtered;
        }
      }
    }
    if (!alreadyHadSame) {
      next[emoji] = [...(next[emoji] || []), userId];
    }
    return { next, added: !alreadyHadSame };
  }

  function triggerEmojiBurst(emoji: string, count = 8) {
    const batchId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextBatch = Array.from({ length: count }, (_, idx) => ({
      id: `${batchId}-${idx}`,
      emoji,
      xPct: 16 + Math.round((idx / Math.max(1, count - 1)) * 68) + ((idx % 2 === 0 ? 1 : -1) * 4),
      delayMs: idx * 45,
      dxMid: (idx % 2 === 0 ? 1 : -1) * (6 + (idx % 3) * 5),
      dx: (idx % 2 === 0 ? 1 : -1) * (14 + (idx % 4) * 9),
      rot: (idx % 2 === 0 ? 1 : -1) * (8 + idx * 2),
      rotEnd: (idx % 2 === 0 ? -1 : 1) * (10 + idx * 2),
      size: idx % 3 === 0 ? 32 : 24,
    }));
    setBurstParticles((prev) => [...prev.slice(-18), ...nextBatch]);
    window.setTimeout(() => {
      setBurstParticles((prev) => prev.filter((p) => !p.id.startsWith(batchId)));
    }, 1500);
  }

  async function handleToggleReaction(messageId: string, emoji: string) {
    setReactionTargetMsgId(null);
    setReactionFullPickerMsgId(null);

    const targetMsg = messages.find((m) => m.id === messageId);
    if (!targetMsg || targetMsg.type === 'call') return;

    const prevReactions = targetMsg.reactions;
    const { next: optimistic, added } = computeNextReactions(prevReactions, currentUser.id, emoji);
    if (added) {
      setRecentEmojis(recordRecentEmoji(emoji));
      if (CELEBRATION_BURST_EMOJIS.has(emoji) || emoji === '❤️') {
        triggerEmojiBurst(emoji, 6);
      }
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, reactions: Object.keys(optimistic).length > 0 ? optimistic : undefined }
          : m,
      ),
    );

    try {
      const res = await toggleMessageReaction(chat.id, messageId, emoji);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                reactions: Object.keys(res.reactions).length > 0 ? res.reactions : undefined,
              }
            : m,
        ),
      );
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions: prevReactions } : m)),
      );
    }
  }

  const SWIPE_REVEAL_OFFSET = -86;
  const SWIPE_OPEN_THRESHOLD = -36;
  const SWIPE_INSTANT_DELETE_THRESHOLD = -132;
  const SWIPE_MAX_LEFT_OFFSET = -176;
  const SWIPE_REPLY_THRESHOLD = 58;
  const SWIPE_MAX_RIGHT_OFFSET = 88;

  function clearLongPressTimer() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  }

  function handleMessagePointerDown(
    msgId: string,
    canDeleteMsg: boolean,
    e: ReactPointerEvent<HTMLDivElement>,
  ) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('[data-swipe-delete-btn="true"]')) return;

    if (swipedOpenMsgId && swipedOpenMsgId !== msgId) {
      setSwipedOpenMsgId(null);
    }

    const isInteractiveChild = Boolean(targetEl?.closest('button, audio, a, input, textarea'));
    if (canDeleteMsg && !targetEl?.closest('input, textarea, audio')) {
      swipeDragRef.current = {
        msgId,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        baseOffset: swipedOpenMsgId === msgId ? SWIPE_REVEAL_OFFSET : 0,
        locked: 'none',
        replyHapticFired: false,
      };
    } else {
      swipeDragRef.current = null;
    }

    if (isInteractiveChild) return;

    clearLongPressTimer();
    longPressOriginRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      setEmojiPickerOpen(false);
      setReactionFullPickerMsgId(null);
      setReactionTargetMsgId(msgId);
    }, 420);
  }

  function handleMessagePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (longPressOriginRef.current && longPressTimerRef.current) {
      const dxLong = Math.abs(e.clientX - longPressOriginRef.current.x);
      const dyLong = Math.abs(e.clientY - longPressOriginRef.current.y);
      if (dxLong > 8 || dyLong > 8) {
        clearLongPressTimer();
      }
    }

    const drag = swipeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.locked === 'vertical') return;

    if (drag.locked === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        drag.locked = 'vertical';
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        drag.locked = 'horizontal';
        clearLongPressTimer();
        setReactionTargetMsgId(null);
        setReactionFullPickerMsgId(null);
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
          // Ignore selection clear errors
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      } else {
        return;
      }
    }

    const maxOffset = drag.baseOffset < 0 ? 0 : SWIPE_MAX_RIGHT_OFFSET;
    const nextOffset = Math.max(SWIPE_MAX_LEFT_OFFSET, Math.min(maxOffset, drag.baseOffset + dx));
    if (drag.baseOffset === 0 && nextOffset >= SWIPE_REPLY_THRESHOLD && !drag.replyHapticFired) {
      drag.replyHapticFired = true;
      try {
        navigator.vibrate?.(12);
      } catch {
        // Ignore vibration unsupported
      }
    } else if (nextOffset < SWIPE_REPLY_THRESHOLD) {
      drag.replyHapticFired = false;
    }
    setActiveSwipe({ msgId: drag.msgId, offsetX: nextOffset });
  }

  function handleMessagePointerUpOrCancel(
    e: ReactPointerEvent<HTMLDivElement>,
    cancelled = false,
  ) {
    clearLongPressTimer();
    const drag = swipeDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    swipeDragRef.current = null;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    }

    if (drag.locked !== 'horizontal') {
      setActiveSwipe(null);
      return;
    }

    suppressSwipeClickUntilRef.current = Date.now() + 220;
    const dx = e.clientX - drag.startX;
    const maxOffset = drag.baseOffset < 0 ? 0 : SWIPE_MAX_RIGHT_OFFSET;
    const finalOffset = cancelled
      ? 0
      : Math.max(SWIPE_MAX_LEFT_OFFSET, Math.min(maxOffset, drag.baseOffset + dx));
    setActiveSwipe(null);

    if (cancelled) {
      setSwipedOpenMsgId(null);
      return;
    }

    if (drag.baseOffset === 0 && finalOffset >= SWIPE_REPLY_THRESHOLD) {
      const targetMsg = messages.find((m) => m.id === drag.msgId);
      if (targetMsg) {
        handleStartReply(targetMsg);
      }
      return;
    }

    if (finalOffset <= SWIPE_INSTANT_DELETE_THRESHOLD) {
      try {
        navigator.vibrate?.(18);
      } catch {
        // Ignore vibration unsupported
      }
      void handleDeleteMessage(drag.msgId);
      return;
    }

    if (finalOffset <= SWIPE_OPEN_THRESHOLD) {
      setSwipedOpenMsgId(drag.msgId);
    } else {
      setSwipedOpenMsgId((prev) => (prev === drag.msgId ? null : prev));
    }
  }

  function stopTtsPlayback() {
    ttsRequestIdRef.current += 1;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.onended = null;
      ttsAudioRef.current.onerror = null;
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
    setSpeakingState(null);
  }

  function tryBrowserSpeechFallback(
    spokenText: string,
    target: TranslationLanguage,
    msgId: string,
    reqId: number,
  ): boolean {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return false;
    }

    const langTag =
      target === 'ru'
        ? 'ru-RU'
        : target === 'zh-CN'
          ? 'zh-CN'
          : target === 'tg'
            ? 'tg-TJ'
            : 'en-US';

    const voices = window.speechSynthesis.getVoices();
    if (target === 'tg') {
      const hasTajikVoice = voices.some((v) => v.lang.toLowerCase().startsWith('tg'));
      if (!hasTajikVoice) return false;
    }

    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = langTag;
    const matchingVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(langTag.split('-')[0].toLowerCase()),
    );
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onstart = () => {
      if (ttsRequestIdRef.current === reqId) {
        setSpeakingState({ msgId, status: 'playing' });
      }
    };
    utterance.onend = () => {
      if (ttsRequestIdRef.current === reqId) {
        setSpeakingState(null);
      }
    };
    utterance.onerror = () => {
      if (ttsRequestIdRef.current === reqId) {
        setSpeakingState(null);
      }
    };

    try {
      window.speechSynthesis.cancel();
      setSpeakingState({ msgId, status: 'playing' });
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  async function handleToggleSpeakTranslation(msgId: string, translatedText: string) {
    const cleanText = translatedText.trim();
    if (!cleanText) return;

    if (speakingState?.msgId === msgId) {
      stopTtsPlayback();
      return;
    }

    stopTtsPlayback();
    const reqId = ++ttsRequestIdRef.current;
    const targetAtStart = translationLang;
    const cacheKey = `${targetAtStart}\u0000${cleanText}`;
    setTranslationNotice('');
    setSpeakingState({ msgId, status: 'loading' });

    const playAudioUrl = async (dataUrl: string): Promise<void> => {
      if (ttsRequestIdRef.current !== reqId) return;
      const audio = new Audio(dataUrl);
      ttsAudioRef.current = audio;
      audio.onended = () => {
        if (ttsRequestIdRef.current === reqId) {
          ttsAudioRef.current = null;
          setSpeakingState(null);
        }
      };
      audio.onerror = () => {
        if (ttsRequestIdRef.current === reqId) {
          ttsAudioRef.current = null;
          setSpeakingState(null);
          setTranslationNotice(t.ttsUnavailableNotice);
        }
      };
      setSpeakingState({ msgId, status: 'playing' });
      await audio.play();
    };

    const cachedUrl = CLIENT_TTS_AUDIO_CACHE.get(cacheKey);
    if (cachedUrl) {
      try {
        await playAudioUrl(cachedUrl);
        return;
      } catch {
        // Fall through to re-synthesize or browser fallback if cached playback failed
      }
    }

    try {
      const res = await synthesizeTranslationSpeech(cleanText, targetAtStart);
      if (ttsRequestIdRef.current !== reqId) return;
      const mime = res.mimeType || 'audio/wav';
      const dataUrl = `data:${mime};base64,${res.audioBase64}`;
      if (CLIENT_TTS_AUDIO_CACHE.size >= CLIENT_TTS_CACHE_MAX) {
        const oldestKey = CLIENT_TTS_AUDIO_CACHE.keys().next().value;
        if (oldestKey !== undefined) {
          CLIENT_TTS_AUDIO_CACHE.delete(oldestKey);
        }
      }
      CLIENT_TTS_AUDIO_CACHE.set(cacheKey, dataUrl);
      await playAudioUrl(dataUrl);
    } catch {
      if (ttsRequestIdRef.current !== reqId) return;
      if (tryBrowserSpeechFallback(cleanText, targetAtStart, msgId, reqId)) {
        return;
      }
      setSpeakingState(null);
      setTranslationNotice(t.ttsUnavailableNotice);
    }
  }

  function handleSelectTranslationLang(nextLang: TranslationLanguage) {
    translationRunRef.current += 1;
    stopTtsPlayback();
    setTranslationLang(nextLang);
    setTranslationsByMsgId({});
    setTranslationNotice('');
    saveTranslationLangForChat(chat.id, nextLang);
  }

  function handleToggleAutoTranslate() {
    setAutoTranslateEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setTranslationNotice('');
      }
      try {
        window.localStorage.setItem(AUTO_TRANSLATE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  async function handleTranslateSingleMessage(msg: MessageItem) {
    const sourceText = getTranslatableSourceText(msg);
    if (!sourceText) return;
    const targetAtStart = translationLang;
    const runAtStart = translationRunRef.current;
    const cacheKey = `${targetAtStart}\u0000${sourceText}`;
    setTranslationNotice('');
    const cached = CLIENT_TRANSLATION_CACHE.get(cacheKey);
    if (cached) {
      setTranslationsByMsgId((prev) => ({
        ...prev,
        [msg.id]: { status: 'done', text: cached },
      }));
      return;
    }

    setTranslationsByMsgId((prev) => ({
      ...prev,
      [msg.id]: { status: 'loading' },
    }));
    try {
      const res = await translateMessageText(sourceText, targetAtStart);
      CLIENT_TRANSLATION_CACHE.set(cacheKey, res.translatedText);
      if (translationRunRef.current !== runAtStart) return;
      setTranslationsByMsgId((prev) => ({
        ...prev,
        [msg.id]: { status: 'done', text: res.translatedText },
      }));
    } catch {
      if (translationRunRef.current !== runAtStart) return;
      setTranslationsByMsgId((prev) => {
        if (!(msg.id in prev)) return prev;
        const next = { ...prev };
        delete next[msg.id];
        return next;
      });
      setTranslationNotice(t.translationTemporarilyUnavailable);
    }
  }

  const isChatAdmin =
    chat.createdBy === currentUser.id ||
    (Array.isArray(chat.adminIds) && chat.adminIds.includes(currentUser.id));
  const canPostInChat = chat.type !== 'channel' || isChatAdmin;

  const typingState = useTypingIndicator({
    typingUserIds,
    participants: chat.participants,
    currentUserId: currentUser.id,
    chatType: chat.type,
    t,
  });

  // Build subtitle
  let subtitle = '';
  if (isPeerBlocked && peer) {
    subtitle = t.blockedContactStatus;
  } else if (typingState.isTyping) {
    subtitle = typingState.label;
  } else if (chat.type === 'saved') {
    subtitle = t.savedMessagesSubtitle;
  } else if (chat.type === 'channel') {
    subtitle = `${chat.participants.length} ${t.channelSubscribersCount}`;
  } else if (chat.type === 'group') {
    subtitle = `${chat.participants.length} ${t.membersCount}`;
  } else if (peer) {
    subtitle = peer.isOnline ? t.online : peer.isDirectoryOnly ? t.directoryContactLabel : t.lastSeenRecently;
  }

  const participantsMap = useMemo(() => {
    const map = new Map<string, UserPublic>();
    for (const p of chat.participants) {
      map.set(p.id, p);
    }
    return map;
  }, [chat.participants]);

  const isAnyOtherParticipantOnline = useMemo(() => {
    if (chat.type === 'saved') return true;
    return chat.participants.some((p) => p.id !== currentUser.id && p.isOnline);
  }, [chat.type, chat.participants, currentUser.id]);

  return (
    <div key={chat.id} className="flex flex-col h-full min-h-0 overflow-hidden bg-[var(--tc-bg)] relative tc-screen-enter">
      {/* Top Chat Header */}
      <header className="relative min-h-[54px] shrink-0 px-2 sm:px-3 py-1 border-b border-[var(--tc-border)] bg-[var(--tc-surface)] flex items-center justify-between gap-1.5 z-20">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBackMobile}
            className="h-10 min-w-[40px] px-2 sm:px-2.5 flex items-center justify-center gap-1 rounded-xl bg-[var(--tc-surface-2)]/70 text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] shrink-0 cursor-pointer tc-press"
            aria-label={t.backButton}
            title={t.backButton}
          >
            <ArrowLeft className="w-5 h-5 shrink-0 stroke-[2.25]" />
            <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">{t.backButton}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInfo((prev) => !prev)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-0.5 px-1 rounded-xl hover:bg-[var(--tc-surface-2)] transition-colors cursor-pointer"
          >
            <Avatar
              name={title}
              imageUrl={peer?.avatarUrl}
              color={peer?.avatarColor || chat.avatarColor}
              size="sm"
              isOnline={Boolean(peer?.isOnline && !isPeerBlocked)}
              isSaved={chat.type === 'saved'}
              isGroup={chat.type === 'group' || chat.type === 'channel'}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 min-w-0">
                {chat.type === 'channel' && (
                  <Megaphone className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0" />
                )}
                <span className="font-display text-[14px] font-semibold tracking-tight text-[var(--tc-text)] truncate">{title}</span>
                {peer?.hasBusinessProfile && (
                  <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded-md tc-gradient-soft border border-[var(--tc-border-strong)] text-[9.5px] font-bold text-[var(--tc-accent-cyan)] shrink-0">
                    <Briefcase className="w-2.5 h-2.5" />
                    <span className="hidden sm:inline">{t.businessBadge}</span>
                  </span>
                )}
                {isChatLocked && (
                  <Lock
                    className="w-3 h-3 text-amber-500 shrink-0"
                    aria-label={t.folderLocked}
                  />
                )}
                {isChatMuted && (
                  <BellOff
                    className="w-3 h-3 text-[var(--tc-text-subtle)] shrink-0"
                    aria-label={t.chatMutedBadge}
                  />
                )}
                {(chat.disappearingTimerSec || 0) > 0 && (
                  <Clock
                    className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0"
                    aria-label={t.disappearingTitle}
                  />
                )}
              </div>
              <div className="text-[11px] truncate">
                {isPeerBlocked && peer ? (
                  <span className="text-rose-500 font-semibold">{t.blockedContactStatus}</span>
                ) : typingState.isTyping ? (
                  <TypingIndicator
                    label={typingState.label}
                    compact
                    className="text-[var(--tc-accent-cyan)] font-semibold"
                  />
                ) : peer?.isOnline ? (
                  <span className="text-[var(--tc-accent-cyan)] font-medium">{subtitle}</span>
                ) : (
                  <span className="text-[var(--tc-text-muted)]">{subtitle}</span>
                )}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {chat.type === 'direct' && peer && !isPeerBlocked && (
            <>
              <button
                type="button"
                onClick={() => onStartCall(chat.id, peer, 'audio')}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan-soft)] transition-colors cursor-pointer tc-press"
                aria-label={t.callVoiceButton}
                title={t.callVoiceButton}
              >
                <Phone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStartCall(chat.id, peer, 'video')}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-sky-600 dark:text-sky-400 hover:bg-sky-500/12 transition-colors cursor-pointer tc-press"
                aria-label={t.callVideoButton}
                title={t.callVideoButton}
              >
                <Video className="w-4 h-4" />
              </button>
            </>
          )}

          {chat.type === 'group' && onStartGroupCall && (
            <>
              <button
                type="button"
                onClick={() => onStartGroupCall(chat.id, 'audio')}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan-soft)] transition-colors cursor-pointer tc-press"
                aria-label={t.groupCallVoiceButton}
                title={t.groupCallVoiceButton}
              >
                <Phone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStartGroupCall(chat.id, 'video')}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-sky-600 dark:text-sky-400 hover:bg-sky-500/12 transition-colors cursor-pointer tc-press"
                aria-label={t.groupCallVideoButton}
                title={t.groupCallVideoButton}
              >
                <Video className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setChatSearchOpen((prev) => !prev);
              setShowInfo(false);
              setShowTranslateBar(false);
            }}
            className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full transition-colors shrink-0 cursor-pointer tc-press ${
              chatSearchOpen
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)]'
            }`}
            aria-label={t.searchInChatLabel}
            title={t.searchInChatLabel}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSummaryModalOpen(true)}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan-soft)] transition-colors shrink-0 cursor-pointer tc-press"
            aria-label={t.aiSummaryButton}
            title={t.aiSummaryButton}
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowTranslateBar((prev) => !prev);
              setShowInfo(false);
            }}
            className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full transition-colors shrink-0 cursor-pointer tc-press ${
              showTranslateBar
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : autoTranslateEnabled
                  ? 'text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan-soft)]'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)]'
            }`}
            aria-label={t.translateBarTitle}
            title={t.translateBarTitle}
          >
            <Languages className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowInfo((prev) => !prev);
              setShowTranslateBar(false);
            }}
            className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full transition-colors shrink-0 cursor-pointer tc-press ${
              showInfo
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)]'
            }`}
            aria-label="Chat Info"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Friend Birthday Banner (shown when friend's birthday is today) */}
      {chat.type === 'direct' &&
        peer &&
        !isPeerBlocked &&
        getDaysUntilBirthday(peerBirthday || peer.birthday || '') === 0 && (
          <div className="border-b border-[var(--tc-border)] tc-gradient-soft px-3 sm:px-4 py-2 flex items-center justify-between gap-2 z-10">
            <div className="flex items-center gap-2 min-w-0">
              <PartyPopper className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              <span className="text-xs font-bold text-[var(--tc-text)] truncate">
                {`${t.birthdaysTodayBannerPrefix} ${peer.displayName}`}
              </span>
            </div>
            {onCongratulateBirthday && (
              <button
                type="button"
                onClick={() => onCongratulateBirthday(peer)}
                className="min-h-[34px] px-3 rounded-xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer tc-press shrink-0"
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                <span>{t.birthdaysCongratulateAction}</span>
              </button>
            )}
          </div>
        )}

      {/* In-Chat Search Bar */}
      {chatSearchOpen && (
        <div className="border-b border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 sm:px-4 py-2.5 flex items-center gap-2 z-10 tc-screen-enter">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={chatSearchQuery}
              onChange={(e) => setChatSearchQuery(e.target.value)}
              placeholder={t.searchInChatPlaceholder}
              className="w-full min-h-[38px] pl-9 pr-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs sm:text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
            />
          </div>
          {chatSearchQuery.trim() && (
            <span className="text-[11px] font-mono-tabular font-semibold text-[var(--tc-text-muted)] whitespace-nowrap px-1">
              {searchMatches.length > 0
                ? `${chatSearchIdx + 1} / ${searchMatches.length}`
                : t.searchNoMatches}
            </span>
          )}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={searchMatches.length === 0}
              onClick={() => handleNavigateSearch(-1)}
              className="w-9 h-9 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] flex items-center justify-center text-[var(--tc-text)] disabled:opacity-40 cursor-pointer tc-press"
              aria-label="Previous match"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={searchMatches.length === 0}
              onClick={() => handleNavigateSearch(1)}
              className="w-9 h-9 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] flex items-center justify-center text-[var(--tc-text)] disabled:opacity-40 cursor-pointer tc-press"
              aria-label="Next match"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setChatSearchOpen(false);
                setChatSearchQuery('');
              }}
              className="w-9 h-9 rounded-xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] flex items-center justify-center cursor-pointer tc-press"
              aria-label={t.closeButton}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Pinned Message Banner */}
      {chat.pinnedMessageId && (() => {
        const pinnedMsg = messages.find((m) => m.id === chat.pinnedMessageId) || null;
        return (
          <div className="border-b border-[var(--tc-border)] bg-[var(--tc-surface)]/95 px-3 sm:px-4 py-2 flex items-center justify-between gap-2 z-10">
            <button
              type="button"
              onClick={() => {
                if (pinnedMsg) scrollToAndHighlightMessage(pinnedMsg.id);
              }}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="w-1 h-8 rounded-full tc-gradient-bg shrink-0" />
              <Pin className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-[var(--tc-accent-cyan)] truncate">
                  {t.pinnedMessageLabel}
                </div>
                <div className="text-xs text-[var(--tc-text-muted)] truncate">
                  {pinnedMsg ? getMessagePreviewSnippet(pinnedMsg, t) : '...'}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await unpinMessageInChat(chat.id);
                  onChatUpdated(res.chat);
                } catch {
                  // Ignore error
                }
              }}
              className="w-8 h-8 rounded-xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] flex items-center justify-center shrink-0 cursor-pointer tc-press"
              aria-label={t.unpinMessageAction}
              title={t.unpinMessageAction}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })()}

      {/* Active Group Call Join Banner */}
      {chat.type === 'group' && groupCallState?.active && onStartGroupCall && (
        <div className="border-b border-[var(--tc-border)] tc-gradient-soft px-3 sm:px-4 py-2 flex items-center justify-between gap-3 z-10 tc-screen-enter">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl tc-gradient-bg text-white flex items-center justify-center shrink-0 animate-pulse">
              {groupCallState.mediaType === 'video' ? (
                <Video className="w-4 h-4" />
              ) : (
                <Phone className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--tc-text)] truncate">
                {t.groupCallActiveBanner}
              </div>
              <div className="text-[11px] text-[var(--tc-text-muted)]">
                {groupCallState.participantIds.length} {t.groupCallParticipantsCount}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartGroupCall(chat.id, groupCallState.mediaType)}
            className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer tc-press"
          >
            {t.groupCallJoinButton}
          </button>
        </div>
      )}

      {/* Translation Settings Bar */}
      {showTranslateBar && (
        <div className="border-b border-[var(--tc-border)] bg-[var(--tc-surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 z-10 tc-screen-enter">
          <div className="flex items-center gap-2.5 min-w-0">
            <Languages className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
            <span className="text-xs font-bold text-[var(--tc-text)] truncate">
              {t.autoTranslateToggle}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={autoTranslateEnabled}
              aria-label={t.autoTranslateToggle}
              onClick={handleToggleAutoTranslate}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                autoTranslateEnabled
                  ? 'tc-gradient-bg tc-shadow-glow'
                  : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  autoTranslateEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="translation-language"
              className="text-xs text-[var(--tc-text-muted)] whitespace-nowrap"
            >
              {t.translationTargetLabel}:
            </label>
            <select
              id="translation-language"
              aria-label={t.translationTargetLabel}
              value={translationLang}
              onChange={(e) => handleSelectTranslationLang(e.target.value as TranslationLanguage)}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)] cursor-pointer"
            >
              <option value="ru">Русский</option>
              <option value="tg">Тоҷикӣ</option>
              <option value="en">English</option>
              <option value="zh-CN">中文（简体）</option>
            </select>
          </div>
        </div>
      )}

      {/* Info Drawer */}
      {showInfo && (
        <div className="relative z-20 shrink-0 max-h-[calc(100%-54px)] flex flex-col border-b border-[var(--tc-border)] bg-[var(--tc-surface)] shadow-lg overflow-hidden tc-screen-enter">
          <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-[var(--tc-border)] bg-[var(--tc-surface)]">
            <span className="text-xs font-bold text-[var(--tc-accent-cyan)]">{t.accountInfo}</span>
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              className="text-xs font-semibold text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer"
            >
              {t.closeButton}
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3">
          {peer ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <div className="font-bold text-[var(--tc-text)]">{peer.displayName}</div>
                {peer.hasBusinessProfile && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[11px] font-bold text-[var(--tc-accent-cyan)]">
                    <Briefcase className="w-3 h-3 shrink-0" />
                    <span>{t.businessBadge}</span>
                  </span>
                )}
                {isPeerBlocked && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[11px] font-semibold text-rose-500">
                    <Ban className="w-3 h-3 shrink-0" />
                    <span>{t.blockedContactStatus}</span>
                  </span>
                )}
              </div>
              <div className="text-xs font-mono-tabular text-[var(--tc-accent-cyan)]">@{peer.username}</div>
              {peer.bio && <div className="text-xs text-[var(--tc-text-muted)] pt-1">{peer.bio}</div>}
              {peer.hasBusinessProfile && (
                <button
                  type="button"
                  onClick={() => setBusinessModalUserId(peer.id)}
                  className="mt-1 w-full min-h-[42px] px-3.5 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-2 cursor-pointer tc-press"
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>{t.businessViewProfileAction}</span>
                </button>
              )}
            </div>
          ) : chat.type === 'group' || chat.type === 'channel' ? (
            <GroupManagementSection
              chat={chat}
              currentUserId={currentUser.id}
              t={t}
              onChatUpdated={onChatUpdated}
              onChatRemoved={onChatRemoved}
            />
          ) : (
            <div className="space-y-2">
              {chat.participants.map((member) => (
                <div key={member.id} className="flex items-center gap-2.5">
                  <Avatar
                    name={member.displayName}
                    imageUrl={member.avatarUrl}
                    color={member.avatarColor}
                    size="sm"
                    isOnline={member.isOnline}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--tc-text)] truncate">{member.displayName}</div>
                    <div className="text-[11px] text-[var(--tc-text-muted)] font-mono-tabular">@{member.username}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[var(--tc-border)] space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--tc-text-subtle)]">
              {t.chatSettingsTitle}
            </div>

            <div className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3.5 py-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Languages className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                    {t.autoTranslateToggle}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoTranslateEnabled}
                  aria-label={t.autoTranslateToggle}
                  onClick={handleToggleAutoTranslate}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                    autoTranslateEnabled
                      ? 'tc-gradient-bg tc-shadow-glow'
                      : 'bg-[var(--tc-surface)] border border-[var(--tc-border-strong)]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      autoTranslateEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="chat-settings-translation-language"
                  className="text-xs text-[var(--tc-text-muted)]"
                >
                  {t.translationTargetLabel}
                </label>
                <select
                  id="chat-settings-translation-language"
                  aria-label={t.translationTargetLabel}
                  value={translationLang}
                  onChange={(e) => handleSelectTranslationLang(e.target.value as TranslationLanguage)}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)] cursor-pointer"
                >
                  <option value="ru">Русский</option>
                  <option value="tg">Тоҷикӣ</option>
                  <option value="en">English</option>
                  <option value="zh-CN">中文（简体）</option>
                </select>
              </div>
            </div>

            {onToggleMuteChat && (
              <button
                type="button"
                onClick={() => void onToggleMuteChat(chat.id)}
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] flex items-center gap-2.5 transition-colors cursor-pointer tc-press"
              >
                {isChatMuted ? (
                  <>
                    <Bell className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                    <span>{t.unmuteChatAction}</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-4 h-4 text-[var(--tc-text-muted)] shrink-0" />
                    <span>{t.muteChatAction}</span>
                  </>
                )}
              </button>
            )}

            {onUpdateDisappearingTimer && (
              <div className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3.5 py-2.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)]">
                  <Clock className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span>{t.disappearingTitle}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
                  {(
                    [
                      { sec: 0, label: t.disappearingOff },
                      { sec: 86400, label: t.disappearing24h },
                      { sec: 604800, label: t.disappearing7d },
                    ] as const
                  ).map((opt) => {
                    const currentTimer = chat.disappearingTimerSec || 0;
                    const active = currentTimer === opt.sec;
                    return (
                      <button
                        key={opt.sec}
                        type="button"
                        disabled={updatingTimer}
                        onClick={async () => {
                          if (updatingTimer || active) return;
                          setUpdatingTimer(true);
                          try {
                            await onUpdateDisappearingTimer(chat.id, opt.sec);
                          } finally {
                            setUpdatingTimer(false);
                          }
                        }}
                        className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer truncate tc-press ${
                          active
                            ? 'tc-gradient-bg text-white tc-shadow-glow'
                            : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {(chat.disappearingTimerSec || 0) > 0 && (
                  <p className="text-[11px] text-[var(--tc-text-muted)] leading-snug">
                    {t.disappearingNotice}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onTogglePinChat(chat.id)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] flex items-center gap-2.5 transition-colors cursor-pointer tc-press"
            >
              {isChatPinned ? (
                <>
                  <PinOff className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span>{t.unpinChatAction}</span>
                </>
              ) : (
                <>
                  <Pin className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span>{t.pinChatAction}</span>
                </>
              )}
            </button>

            {onToggleLockChat && chat.type !== 'saved' && (
              <button
                type="button"
                disabled={lockingChat}
                onClick={async () => {
                  if (lockingChat) return;
                  setLockingChat(true);
                  try {
                    await onToggleLockChat(chat.id);
                  } finally {
                    setLockingChat(false);
                  }
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:border-amber-500 border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] flex items-center gap-2.5 transition-colors cursor-pointer tc-press disabled:opacity-50"
              >
                {isChatLocked ? (
                  <>
                    <Unlock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{t.unlockChatAction}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{t.lockChatAction}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowInfo(false);
                setMediaGalleryOpen(true);
              }}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] flex items-center gap-2.5 transition-colors cursor-pointer tc-press"
            >
              <FolderOpen className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              <span>{t.sharedMediaButton}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowInfo(false);
                setScheduleModalOpen(true);
              }}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] flex items-center gap-2.5 transition-colors cursor-pointer tc-press"
            >
              <CalendarClock className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              <span>{t.scheduledModalTitle}</span>
            </button>

            <div className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3.5 py-2.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)]">
                <Download className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span>{t.exportChatTitle}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => exportChatHistory('txt', chat, title, messages, lang)}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-surface)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] cursor-pointer tc-press"
                >
                  {t.exportChatTxtButton}
                </button>
                <button
                  type="button"
                  onClick={() => exportChatHistory('json', chat, title, messages, lang)}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-surface)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] cursor-pointer tc-press"
                >
                  {t.exportChatJsonButton}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHideConfirmOpen(true)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:bg-amber-500/12 border border-[var(--tc-border)] hover:border-amber-500/35 text-sm font-semibold text-[var(--tc-text)] flex items-center gap-2.5 transition-colors cursor-pointer tc-press"
            >
              <Archive className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{t.archiveChatAction}</span>
            </button>

            {chat.type === 'direct' && peer && (
              <button
                type="button"
                onClick={() => setBlockConfirmMode(isPeerBlocked ? 'unblock' : 'block')}
                className={`w-full min-h-[44px] px-3.5 rounded-2xl border text-sm font-semibold flex items-center gap-2.5 transition-colors cursor-pointer tc-press ${
                  isPeerBlocked
                    ? 'bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
                    : 'bg-[var(--tc-surface-2)] hover:bg-rose-500/12 border-[var(--tc-border)] hover:border-rose-500/35 text-rose-600 dark:text-rose-400'
                }`}
              >
                {isPeerBlocked ? (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{t.unblockContactAction}</span>
                  </>
                ) : (
                  <>
                    <Ban className="w-4 h-4 shrink-0" />
                    <span>{t.blockContactAction}</span>
                  </>
                )}
              </button>
            )}
          </div>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorBanner && (
        <div className="mx-3 mt-2 rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-medium text-red-700 dark:text-red-200">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner('')}
            className="min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Non-blocking Translation Notice */}
      {translationNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mx-3 mt-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-medium text-amber-800 dark:text-amber-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Languages className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
            <span className="truncate">{translationNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setTranslationNotice('')}
            aria-label="Close"
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg hover:bg-amber-500/15 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Message Timeline */}
      <div
        className={`messages-area flex-1 min-h-0 flex flex-col overflow-hidden ${wallpaperClass} ${
          !appearance.showContactPhotoWatermark ? 'no-watermark' : ''
        }`}
        style={contactPhotoStyle}
      >
        {burstParticles.length > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            {burstParticles.map((p) => (
              <div
                key={p.id}
                className="tc-emoji-burst-particle absolute bottom-6"
                style={
                  {
                    left: `${p.xPct}%`,
                    animationDelay: `${p.delayMs}ms`,
                    '--burst-dx-mid': `${p.dxMid}px`,
                    '--burst-dx': `${p.dx}px`,
                    '--burst-rot': `${p.rot}deg`,
                    '--burst-rot-end': `${p.rotEnd}deg`,
                  } as CSSProperties
                }
              >
                <DigitalEmoji emoji={p.emoji} size={p.size} />
              </div>
            ))}
          </div>
        )}

        <div
          onClick={() => {
            if (swipedOpenMsgId && Date.now() > suppressSwipeClickUntilRef.current) {
              setSwipedOpenMsgId(null);
            }
          }}
          className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-6 py-4 space-y-3"
        >
        {loading ? (
          <div className="h-full flex items-center justify-center text-sm text-[var(--tc-text-muted)]">...</div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <div className="w-16 h-16 rounded-full tc-gradient-bg tc-shadow-glow flex items-center justify-center text-white mb-4">
              <Send className="w-7 h-7" />
            </div>
            <p className="text-base font-bold text-[var(--tc-text)]">{t.noMessagesYet}</p>
            <p className="text-xs text-[var(--tc-text-muted)] mt-1 max-w-xs leading-relaxed">
              {t.startConversationHint}
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isOwn = msg.senderId === currentUser.id;
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const showDate =
              !prevMsg || new Date(prevMsg.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();
            const sender = participantsMap.get(msg.senderId);
            const senderProfile = isOwn ? currentUser : sender || peer;
            const senderDisplayName =
              senderProfile?.displayName ||
              senderProfile?.username ||
              (isOwn ? currentUser.displayName : '');
            const isSenderChange = Boolean(prevMsg && prevMsg.senderId !== msg.senderId && !showDate);
            const isReadByOther =
              chat.participantIds.some((pid) => pid !== currentUser.id && msg.readBy.includes(pid)) ||
              chat.type === 'saved';
            const isDeliveredToOther = isReadByOther || isAnyOtherParticipantOnline;

            const jumboEmojiCount =
              msg.type === 'text' && msg.text ? analyzeEmojiOnlyText(msg.text) : null;
            const isJumboEmojiOnly = jumboEmojiCount !== null;
            const isStandaloneCustomSticker =
              msg.type === 'sticker' &&
              Boolean(msg.mediaUrl) &&
              !msg.replyTo &&
              !msg.forwardedFrom;
            const isStandaloneVideoNote =
              msg.type === 'video_note' &&
              Boolean(msg.mediaUrl) &&
              !msg.replyTo &&
              !msg.forwardedFrom;

            const reactionEntries = Object.entries(msg.reactions || {}).filter(
              ([, users]) => Array.isArray(users) && users.length > 0,
            );
            const myReactionEmoji =
              reactionEntries.find(([, users]) => users.includes(currentUser.id))?.[0] || null;
            const isQuickBarOpen = reactionTargetMsgId === msg.id;
            const canDeleteMsg = msg.type !== 'call';
            const isDraggingSwipe = activeSwipe?.msgId === msg.id;
            const swipeOffset = canDeleteMsg
              ? isDraggingSwipe
                ? activeSwipe.offsetX
                : swipedOpenMsgId === msg.id
                  ? SWIPE_REVEAL_OFFSET
                  : 0
              : 0;
            const showSwipeDeleteBtn = canDeleteMsg && swipeOffset < -4;
            const isStrongSwipeDelete = swipeOffset <= SWIPE_INSTANT_DELETE_THRESHOLD;
            const showSwipeReplyBadge = swipeOffset > 6;
            const replySwipeProgress = Math.min(1, Math.max(0, swipeOffset / SWIPE_REPLY_THRESHOLD));
            const isReplySwipeReady = swipeOffset >= SWIPE_REPLY_THRESHOLD;

            return (
              <div
                key={msg.id}
                ref={(el) => {
                  messageElementsRef.current[msg.id] = el;
                }}
                className={`w-full tc-msg-enter rounded-2xl transition-colors ${
                  isSenderChange ? 'mt-2.5' : ''
                } ${highlightedMsgId === msg.id ? 'tc-msg-highlight' : ''}`}
              >
                {showDate && (
                  <div className="flex justify-center my-3">
                    <span className="text-[11px] font-semibold text-[var(--tc-text-muted)] px-3 py-1">
                      {formatDateHeading(msg.createdAt, lang, t)}
                    </span>
                  </div>
                )}

                {msg.type === 'call' ? (
                  <div className="flex justify-center my-2">
                    <div className="inline-flex items-center gap-2 rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] tc-shadow-bubble px-4 py-2 text-xs text-[var(--tc-text)]">
                      {msg.callStatus !== 'completed' ? (
                        <PhoneMissed className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                      ) : msg.callType === 'video' ? (
                        <Video className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                      ) : (
                        <PhoneCall className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      )}
                      <span className="font-medium">{formatCallRecordText(msg, t)}</span>
                      <span className="text-[10px] font-mono-tabular text-[var(--tc-text-subtle)] ml-1">
                        {formatMessageTime(msg.createdAt, lang)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full">
                    {showSwipeReplyBadge && (
                      <div
                        style={{
                          opacity: replySwipeProgress,
                          transform: `translateY(-50%) scale(${0.7 + replySwipeProgress * 0.35})`,
                        }}
                        className={`pointer-events-none absolute left-1 top-1/2 z-10 w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                          isReplySwipeReady
                            ? 'tc-gradient-bg text-white shadow-md'
                            : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)]'
                        }`}
                        aria-hidden="true"
                      >
                        <Reply className="w-4 h-4" />
                      </div>
                    )}
                    {showSwipeDeleteBtn && (
                      <button
                        type="button"
                        data-swipe-delete-btn="true"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteMessage(msg.id);
                        }}
                        aria-label={t.deleteMessage}
                        title={t.deleteMessage}
                        className={`absolute right-0 top-1/2 -translate-y-1/2 z-10 min-h-[42px] px-3 rounded-2xl text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          isStrongSwipeDelete
                            ? 'bg-rose-500 scale-105 ring-2 ring-rose-300/60 shadow-lg shadow-rose-500/40'
                            : 'bg-rose-600 hover:bg-rose-500 shadow-md'
                        }`}
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                        <span>{t.deleteMessage}</span>
                      </button>
                    )}

                    <div
                      onPointerDown={(e) => handleMessagePointerDown(msg.id, canDeleteMsg, e)}
                      onPointerMove={handleMessagePointerMove}
                      onPointerUp={(e) => handleMessagePointerUpOrCancel(e, false)}
                      onPointerCancel={(e) => handleMessagePointerUpOrCancel(e, true)}
                      onDragStart={(e) => {
                        if (canDeleteMsg) e.preventDefault();
                      }}
                      onClickCapture={(e) => {
                        if (Date.now() < suppressSwipeClickUntilRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                      style={{
                        transform: swipeOffset !== 0 ? `translateX(${swipeOffset}px)` : undefined,
                        transition: isDraggingSwipe
                          ? 'none'
                          : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className={`w-full flex touch-pan-y ${
                        isOwn ? 'justify-end pl-10 sm:pl-20' : 'justify-start pr-10 sm:pr-20'
                      } ${isDraggingSwipe ? 'select-none' : ''} group`}
                    >
                      <div
                        onDoubleClick={(e) => {
                          const targetEl = e.target as HTMLElement | null;
                          if (targetEl?.closest('button, a, audio, video, input, textarea')) return;
                          void handleToggleReaction(msg.id, '❤️');
                        }}
                        className={`relative max-w-[82%] sm:max-w-[70%] flex flex-col ${
                          isOwn ? 'items-end' : 'items-start'
                        }`}
                      >
                      {/* Quick 6-reaction + "+" + message actions floating menu */}
                      {isQuickBarOpen && (
                        <div
                          ref={reactionBarRef}
                          className={`absolute z-30 flex flex-col gap-1 p-1 rounded-2xl bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] tc-shadow-card ${
                            index <= 1 ? 'top-full mt-1.5' : '-top-[86px]'
                          } ${isOwn ? 'right-0' : 'left-0'}`}
                        >
                          <div className="flex items-center gap-0.5">
                            {QUICK_REACTIONS.map((emoji) => {
                              const selected = myReactionEmoji === emoji;
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => void handleToggleReaction(msg.id, emoji)}
                                  className={`min-w-[32px] min-h-[32px] rounded-full text-lg leading-none flex items-center justify-center tc-press cursor-pointer ${
                                    selected
                                      ? 'tc-gradient-bg text-white tc-shadow-glow'
                                      : 'hover:bg-[var(--tc-surface-2)]'
                                  }`}
                                  aria-label={emoji}
                                >
                                  <DigitalEmoji emoji={emoji} size={19} />
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => {
                                setReactionTargetMsgId(null);
                                setEmojiPickerOpen(false);
                                setReactionFullPickerMsgId(msg.id);
                              }}
                              className="min-w-[32px] min-h-[32px] rounded-full bg-[var(--tc-surface-2)] hover:text-white hover:tc-gradient-bg text-[var(--tc-text-muted)] flex items-center justify-center transition-colors cursor-pointer tc-press"
                              aria-label={t.moreReactionsLabel}
                              title={t.moreReactionsLabel}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1 pt-1 border-t border-[var(--tc-border)]">
                            <button
                              type="button"
                              onClick={() => handleStartReply(msg)}
                              className="px-2 min-h-[28px] rounded-lg hover:bg-[var(--tc-surface-2)] text-[10.5px] font-semibold text-[var(--tc-text)] flex items-center gap-1 cursor-pointer tc-press"
                            >
                              <Reply className="w-3 h-3 text-[var(--tc-accent-cyan)]" />
                              <span>{t.replyAction}</span>
                            </button>

                            {!msg.viewOnce && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReactionTargetMsgId(null);
                                  setForwardMsg(msg);
                                }}
                                className="px-2 min-h-[28px] rounded-lg hover:bg-[var(--tc-surface-2)] text-[10.5px] font-semibold text-[var(--tc-text)] flex items-center gap-1 cursor-pointer tc-press"
                              >
                                <Forward className="w-3 h-3 text-[var(--tc-accent-cyan)]" />
                                <span>{t.forwardAction}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => void handleToggleStarMessage(msg)}
                              className="px-2 min-h-[28px] rounded-lg hover:bg-[var(--tc-surface-2)] text-[10.5px] font-semibold text-[var(--tc-text)] flex items-center gap-1 cursor-pointer tc-press"
                              title={
                                msg.starredByUserIds?.includes(currentUser.id)
                                  ? t.unstarMessageAction
                                  : t.starMessageAction
                              }
                            >
                              <Star
                                className={`w-3 h-3 ${
                                  msg.starredByUserIds?.includes(currentUser.id)
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-[var(--tc-text-muted)]'
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handlePinToggleMessage(msg)}
                              className="px-2.5 min-h-[32px] rounded-xl hover:bg-[var(--tc-surface-2)] text-[11px] font-semibold text-[var(--tc-text)] flex items-center gap-1 cursor-pointer tc-press"
                              title={chat.pinnedMessageId === msg.id ? t.unpinMessageAction : t.pinMessageAction}
                            >
                              {chat.pinnedMessageId === msg.id ? (
                                <PinOff className="w-3.5 h-3.5 text-amber-500" />
                              ) : (
                                <Pin className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                              )}
                            </button>

                            {isOwn && msg.type === 'text' && (
                              <button
                                type="button"
                                onClick={() => handleStartEdit(msg)}
                                className="px-2.5 min-h-[32px] rounded-xl hover:bg-[var(--tc-surface-2)] text-[11px] font-semibold text-[var(--tc-text)] flex items-center gap-1 cursor-pointer tc-press"
                                title={t.editMessageAction}
                              >
                                <Pencil className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => void handleDeleteMessage(msg.id)}
                              className="px-2.5 min-h-[32px] rounded-xl hover:bg-rose-500/15 text-[11px] font-semibold text-rose-500 flex items-center gap-1 cursor-pointer tc-press"
                              title={t.deleteMessage}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {senderDisplayName && (
                        <div
                          className={`mb-1 px-1 flex items-center gap-1.5 text-[11.5px] leading-none ${
                            isOwn
                              ? 'justify-end text-[var(--tc-text-muted)] font-semibold'
                              : 'justify-start text-[var(--tc-accent-cyan)] font-bold'
                          }`}
                        >
                          {!isOwn && senderProfile && (
                            senderProfile.avatarUrl ? (
                              <img
                                src={senderProfile.avatarUrl}
                                alt=""
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                                className="w-4 h-4 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <span
                                style={{
                                  background:
                                    senderProfile.avatarColor ||
                                    'linear-gradient(135deg, #0F766E, #059669)',
                                }}
                                className="w-4 h-4 rounded-full text-white text-[9px] font-bold inline-flex items-center justify-center shrink-0"
                              >
                                {Array.from(senderDisplayName.trim())[0]?.toUpperCase() || 'T'}
                              </span>
                            )
                          )}
                          <span className="truncate max-w-[200px]">{senderDisplayName}</span>
                        </div>
                      )}

                      <div className={`flex items-center gap-1.5 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div
                          onContextMenu={(e) => {
                            e.preventDefault();
                            clearLongPressTimer();
                            setEmojiPickerOpen(false);
                            setReactionFullPickerMsgId(null);
                            setReactionTargetMsgId(msg.id);
                          }}
                          className={
                            isJumboEmojiOnly || isStandaloneCustomSticker || isStandaloneVideoNote
                              ? `relative px-1 py-0.5 select-none flex flex-col ${
                                  isOwn ? 'items-end' : 'items-start'
                                }`
                              : `relative rounded-[20px] px-4 py-2.5 tc-shadow-bubble ${
                                  isOwn
                                    ? 'tc-gradient-bg text-white rounded-br-[5px]'
                                    : 'bg-[var(--tc-incoming-bg)] border border-[var(--tc-border)] text-[var(--tc-incoming-text)] rounded-bl-[5px]'
                                }`
                          }
                        >
                          {msg.forwardedFrom && (
                            <div
                              className={`flex items-center gap-1 text-[11px] font-semibold italic mb-1 ${
                                isOwn ? 'text-white/85' : 'text-[var(--tc-accent-cyan)]'
                              }`}
                            >
                              <Forward className="w-3 h-3 shrink-0" />
                              <span>
                                {t.forwardedFromLabel} {msg.forwardedFrom.senderName}
                              </span>
                            </div>
                          )}

                          {msg.replyTo && (
                            <button
                              type="button"
                              onClick={() => scrollToAndHighlightMessage(msg.replyTo!.messageId)}
                              className={`w-full text-left mb-1.5 rounded-xl px-2.5 py-1.5 border transition-opacity hover:opacity-90 cursor-pointer ${
                                isOwn
                                  ? 'bg-black/20 border-white/20 text-white'
                                  : 'bg-[var(--tc-surface-2)]/85 border-[var(--tc-border-strong)] text-[var(--tc-text)]'
                              }`}
                            >
                              <div
                                className={`text-[11px] font-bold truncate ${
                                  isOwn ? 'text-white/95' : 'text-[var(--tc-accent-cyan)]'
                                }`}
                              >
                                {msg.replyTo.senderName}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isOwn ? 'text-white/80' : 'text-[var(--tc-text-muted)]'
                                }`}
                              >
                                {getReplySnippetText(msg.replyTo, t)}
                              </div>
                            </button>
                          )}

                          {msg.isAutoReply && (
                            <div
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold mb-1 ${
                                isOwn
                                  ? 'bg-white/15 text-white'
                                  : 'tc-gradient-soft text-[var(--tc-accent-cyan)]'
                              }`}
                            >
                              <Briefcase className="w-2.5 h-2.5 shrink-0" />
                              <span>{t.businessAutoReplyBadge}</span>
                            </div>
                          )}

                          {msg.viewOnce ? (
                            <div className="mb-1 min-w-[200px]">
                              {msg.viewOnceConsumed ? (
                                <div
                                  className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 border ${
                                    isOwn
                                      ? 'bg-black/20 border-white/15 text-white/75'
                                      : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)] text-[var(--tc-text-muted)]'
                                  }`}
                                >
                                  <div className="w-8 h-8 rounded-full border border-dashed border-current flex items-center justify-center shrink-0">
                                    <EyeOff className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold">{t.viewOnceOpenedLabel}</div>
                                    <div className="text-[11px] opacity-80">
                                      {msg.mediaMime?.startsWith('video/')
                                        ? t.viewOnceVideoLabel
                                        : t.viewOncePhotoLabel}
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={(isOwn && chat.type !== 'saved') || viewOnceLoadingId === msg.id}
                                  onClick={() => void handleOpenViewOnce(msg)}
                                  className={`w-full flex items-center gap-2.5 rounded-2xl px-3 py-2.5 border text-left transition ${
                                    isOwn && chat.type !== 'saved'
                                      ? 'bg-black/20 border-white/20 text-white cursor-default'
                                      : isOwn
                                        ? 'bg-white/15 hover:bg-white/25 border-white/30 text-white cursor-pointer tc-press'
                                        : 'tc-gradient-soft hover:opacity-90 border-[var(--tc-border-strong)] text-[var(--tc-text)] cursor-pointer tc-press'
                                  }`}
                                >
                                  <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/50 flex items-center justify-center shrink-0">
                                    {viewOnceLoadingId === msg.id ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <Flame className="w-4 h-4" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-bold truncate">
                                      {msg.mediaMime?.startsWith('video/')
                                        ? t.viewOnceVideoLabel
                                        : t.viewOncePhotoLabel}
                                    </div>
                                    <div className="text-[11px] opacity-80 truncate">
                                      {isOwn && chat.type !== 'saved'
                                        ? t.viewOnceToggle
                                        : t.viewOnceTapToOpen}
                                    </div>
                                  </div>
                                </button>
                              )}
                            </div>
                          ) : (
                            <>
                              {msg.type === 'image' && msg.mediaUrl && (
                                <div className="mb-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setLightboxMedia({ url: msg.mediaUrl! })}
                                    className="block rounded-2xl overflow-hidden bg-black/20 cursor-pointer tc-press"
                                  >
                                    <img
                                      src={msg.mediaUrl}
                                      alt={msg.text || t.photoMessage}
                                      referrerPolicy="no-referrer"
                                      className="max-h-72 w-auto object-cover rounded-2xl"
                                    />
                                  </button>
                                </div>
                              )}

                              {msg.type === 'file' && msg.mediaUrl && (() => {
                                const ext = getFileExt(msg.fileName || msg.mediaUrl);
                                const isImageFile =
                                  Boolean(msg.mediaMime?.startsWith('image/')) || ALLOWED_RAW_IMAGE_EXTS.has(ext);
                                const isVideoFile =
                                  !isImageFile &&
                                  (Boolean(msg.mediaMime?.startsWith('video/')) || ALLOWED_RAW_VIDEO_EXTS.has(ext));
                                const displayName = msg.fileName || (isVideoFile ? 'video' : t.fileMessageLabel);
                                const formattedSize = formatFileSize(msg.fileSize);
                                const downloadHref = buildOriginalDownloadUrl(msg.mediaUrl, displayName);
                                const showThumb = isImageFile && !brokenFileThumbIds[msg.id];

                                return (
                                  <div className="mb-1.5 w-full min-w-[210px] sm:min-w-[250px] space-y-2">
                                    {showThumb && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLightboxMedia({ url: msg.mediaUrl!, fileName: displayName })
                                        }
                                        className="block w-full rounded-xl overflow-hidden bg-black/25 cursor-pointer tc-press"
                                        aria-label={t.openOriginalAction}
                                      >
                                        <img
                                          src={msg.mediaUrl}
                                          alt={displayName}
                                          referrerPolicy="no-referrer"
                                          onError={() =>
                                            setBrokenFileThumbIds((prev) => ({ ...prev, [msg.id]: true }))
                                          }
                                          className="max-h-56 w-full object-cover rounded-xl"
                                        />
                                      </button>
                                    )}

                                    {isVideoFile && (
                                      <video
                                        controls
                                        preload="metadata"
                                        playsInline
                                        src={msg.mediaUrl}
                                        className="w-full max-h-60 rounded-xl bg-black/40"
                                      />
                                    )}

                                    <div
                                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${
                                        isOwn
                                          ? 'bg-black/20 border border-white/15'
                                          : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border)]'
                                      }`}
                                    >
                                        <div
                                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                            isOwn
                                              ? 'bg-white/15 text-white'
                                              : 'tc-gradient-soft text-[var(--tc-accent-cyan)]'
                                          }`}
                                        >
                                          {isImageFile ? (
                                            <FileImage className="w-4 h-4" />
                                          ) : isVideoFile ? (
                                            <FileVideo className="w-4 h-4" />
                                          ) : (
                                            <FileText className="w-4 h-4" />
                                          )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                          <div className="text-xs font-bold truncate" title={displayName}>
                                            {displayName}
                                          </div>
                                          <div
                                            className={`text-[11px] font-mono-tabular flex flex-wrap items-center gap-1.5 ${
                                              isOwn ? 'text-white/80' : 'text-[var(--tc-text-muted)]'
                                            }`}
                                          >
                                            {formattedSize && <span>{formattedSize}</span>}
                                            {formattedSize && <span>·</span>}
                                            <span>
                                              {isImageFile || isVideoFile
                                                ? t.originalQualityBadge
                                                : t.documentMessageLabel}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {isImageFile && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setLightboxMedia({ url: msg.mediaUrl!, fileName: displayName })
                                          }
                                          className={`flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tc-press ${
                                            isOwn
                                              ? 'bg-white/18 hover:bg-white/25 text-white'
                                              : 'bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-[var(--tc-text)]'
                                          }`}
                                        >
                                          <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                                          <span>{t.openOriginalAction}</span>
                                        </button>
                                      )}

                                      <a
                                        href={downloadHref}
                                        download={displayName}
                                        className={`flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tc-press ${
                                          isOwn
                                            ? 'bg-white/22 hover:bg-white/30 text-white'
                                            : 'tc-gradient-bg tc-shadow-glow text-white'
                                        }`}
                                      >
                                        <Download className="w-3.5 h-3.5 shrink-0" />
                                        <span>{t.downloadOriginalAction}</span>
                                      </a>
                                    </div>
                                  </div>
                                );
                              })()}
                            </>
                          )}

                          {msg.type === 'voice' && msg.mediaUrl && (
                            <div className="space-y-1.5">
                              <VoiceMessagePlayer
                                src={msg.mediaUrl}
                                durationSec={msg.durationSec}
                                isOwn={isOwn}
                              />
                              {msg.transcript === undefined ? (
                                <button
                                  type="button"
                                  disabled={Boolean(transcribingMsgIds[msg.id])}
                                  onClick={() => void handleTranscribeVoice(msg)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer tc-press disabled:opacity-60 ${
                                    isOwn
                                      ? 'bg-white/15 hover:bg-white/25 text-white'
                                      : 'bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)]'
                                  }`}
                                >
                                  {transcribingMsgIds[msg.id] ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      <span>{t.transcribingVoiceStatus}</span>
                                    </>
                                  ) : (
                                    <>
                                      <FileText className="w-3 h-3" />
                                      <span>{t.transcribeVoiceAction}</span>
                                    </>
                                  )}
                                </button>
                              ) : (
                                <div
                                  className={`rounded-xl px-2.5 py-1.5 text-xs leading-snug whitespace-pre-wrap break-words ${
                                    isOwn
                                      ? 'bg-black/20 text-white/95'
                                      : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-text)]'
                                  }`}
                                >
                                  <span className="font-bold">{t.voiceTranscriptLabel}</span>{' '}
                                  <span>{msg.transcript || t.voiceTranscriptEmpty}</span>
                                </div>
                              )}
                            </div>
                          )}

                          {msg.type === 'video_note' && msg.mediaUrl && (
                            <div className="py-1 flex justify-center">
                              <VideoNotePlayer
                                src={msg.mediaUrl}
                                durationSec={msg.durationSec}
                                label={t.videoNoteMessage}
                              />
                            </div>
                          )}

                          {msg.type === 'contact' && msg.contactCard && (
                            <div
                              className={`mb-1.5 min-w-[215px] rounded-2xl p-3 space-y-2.5 border ${
                                isOwn
                                  ? 'bg-black/20 border-white/15'
                                  : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Avatar
                                  name={msg.contactCard.displayName}
                                  imageUrl={msg.contactCard.avatarUrl}
                                  color={msg.contactCard.avatarColor}
                                  size="md"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold truncate">
                                    {msg.contactCard.displayName}
                                  </div>
                                  <div
                                    className={`text-[11px] font-mono-tabular truncate ${
                                      isOwn ? 'text-white/80' : 'text-[var(--tc-accent-cyan)]'
                                    }`}
                                  >
                                    @{msg.contactCard.username}
                                  </div>
                                  {msg.contactCard.bio && (
                                    <div className="text-[11px] opacity-80 truncate mt-0.5">
                                      {msg.contactCard.bio}
                                    </div>
                                  )}
                                </div>
                              </div>
                              {msg.contactCard.userId !== currentUser.id && onStartDirectChat && (
                                <button
                                  type="button"
                                  onClick={() => onStartDirectChat(msg.contactCard!.userId)}
                                  className={`w-full min-h-[36px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer tc-press ${
                                    isOwn
                                      ? 'bg-white/20 hover:bg-white/30 text-white'
                                      : 'tc-gradient-bg text-white tc-shadow-glow'
                                  }`}
                                >
                                  <span>{t.writeMessageAction}</span>
                                </button>
                              )}
                            </div>
                          )}

                          {msg.type === 'location' &&
                            typeof msg.latitude === 'number' &&
                            typeof msg.longitude === 'number' && (() => {
                              const lat = msg.latitude;
                              const lng = msg.longitude;
                              const mapHref =
                                msg.mapUrl && msg.mapUrl.startsWith('https://www.openstreetmap.org/')
                                  ? msg.mapUrl
                                  : buildOsmLinkUrl(lat, lng);
                              const isLiveActive = Boolean(
                                msg.liveUntil && Date.parse(msg.liveUntil) > Date.now(),
                              );
                              const wasLive = Boolean(msg.liveUntil);
                              return (
                                <div className="mb-1.5 w-full min-w-[220px] sm:min-w-[270px] space-y-2">
                                  <div className="relative rounded-2xl overflow-hidden border border-black/15 bg-black/20">
                                    <iframe
                                      src={buildOsmEmbedUrl(lat, lng)}
                                      title={msg.locationName || t.locationMessageLabel}
                                      loading="lazy"
                                      className="w-full h-40 sm:h-44 border-0 pointer-events-none block"
                                    />
                                    {wasLive && (
                                      <span
                                        className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                          isLiveActive
                                            ? 'bg-emerald-500 text-white shadow'
                                            : 'bg-black/70 text-white/85'
                                        }`}
                                      >
                                        {isLiveActive ? t.liveLocationBadge : t.liveLocationStoppedBadge}
                                      </span>
                                    )}
                                    <a
                                      href={mapHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={t.openOnMapAction}
                                      className="absolute inset-0"
                                    />
                                  </div>

                                  <div
                                    className={`rounded-xl px-2.5 py-2 space-y-1.5 ${
                                      isOwn
                                        ? 'bg-black/20 border border-white/15'
                                        : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border)]'
                                    }`}
                                  >
                                    <div className="flex items-start gap-2">
                                      <MapPin
                                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                                          isOwn ? 'text-white' : 'text-[var(--tc-accent-cyan)]'
                                        }`}
                                      />
                                      <div className="min-w-0 flex-1">
                                        {msg.locationName && (
                                          <div className="text-xs font-bold leading-snug break-words">
                                            {msg.locationName}
                                          </div>
                                        )}
                                        <div
                                          className={`text-[11px] font-mono-tabular ${
                                            isOwn ? 'text-white/85' : 'text-[var(--tc-text-muted)]'
                                          }`}
                                        >
                                          {formatCoordinates(lat, lng)}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      <a
                                        href={mapHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`flex-1 min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tc-press ${
                                          isOwn
                                            ? 'bg-white/20 hover:bg-white/30 text-white'
                                            : 'tc-gradient-bg tc-shadow-glow text-white'
                                        }`}
                                      >
                                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                        <span>{t.openOnMapAction}</span>
                                      </a>
                                      {isOwn && isLiveActive && (
                                        <button
                                          type="button"
                                          onClick={() => void handleStopLiveLocation(msg.id)}
                                          className="min-h-[38px] px-3 rounded-xl bg-rose-500/85 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer tc-press whitespace-nowrap"
                                        >
                                          {t.liveLocationStopAction}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                          {msg.type === 'poll' && msg.poll && (() => {
                            const poll = msg.poll;
                            const totalVotes = poll.options.reduce((sum, o) => sum + o.voterIds.length, 0);
                            const isVoting = votingPollMsgId === msg.id;
                            return (
                              <div className="w-full min-w-[230px] sm:min-w-[270px] space-y-2.5 py-0.5">
                                <div className="flex items-start gap-2">
                                  <BarChart3
                                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                                      isOwn ? 'text-white/90' : 'text-[var(--tc-accent-cyan)]'
                                    }`}
                                  />
                                  <div className="text-sm font-bold leading-snug break-words">
                                    {poll.question}
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  {poll.options.map((opt) => {
                                    const picked = opt.voterIds.includes(currentUser.id);
                                    const pct =
                                      totalVotes > 0
                                        ? Math.round((opt.voterIds.length / totalVotes) * 100)
                                        : 0;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        disabled={isVoting}
                                        onClick={() => void handleVotePoll(msg, opt.id)}
                                        className={`relative w-full min-h-[40px] px-3 py-2 rounded-xl overflow-hidden text-left border transition-all cursor-pointer tc-press ${
                                          isOwn
                                            ? picked
                                              ? 'border-white/75 bg-white/20 text-white'
                                              : 'border-white/25 bg-black/15 hover:bg-black/25 text-white'
                                            : picked
                                              ? 'border-[var(--tc-accent-cyan)] bg-[var(--tc-accent-cyan)]/10 text-[var(--tc-text)]'
                                              : 'border-[var(--tc-border)] bg-[var(--tc-surface-2)] hover:border-[var(--tc-border-strong)] text-[var(--tc-text)]'
                                        }`}
                                      >
                                        <span
                                          style={{ width: `${pct}%` }}
                                          className={`absolute inset-y-0 left-0 transition-all duration-300 pointer-events-none ${
                                            isOwn ? 'bg-white/20' : 'bg-[var(--tc-accent-cyan)]/20'
                                          }`}
                                        />
                                        <span className="relative z-10 flex items-center justify-between gap-2 text-xs font-semibold">
                                          <span className="flex items-center gap-1.5 min-w-0">
                                            {picked && <Check className="w-3.5 h-3.5 shrink-0" />}
                                            <span className="truncate">{opt.text}</span>
                                          </span>
                                          <span className="font-mono-tabular shrink-0 opacity-85">
                                            {pct}%
                                          </span>
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>

                                <div
                                  className={`flex items-center justify-between text-[11px] ${
                                    isOwn ? 'text-white/80' : 'text-[var(--tc-text-muted)]'
                                  }`}
                                >
                                  <span>
                                    {totalVotes} {t.pollVotesCount}
                                  </span>
                                  {poll.multipleChoice && <span>{t.pollMultiChoiceLabel}</span>}
                                </div>
                              </div>
                            );
                          })()}

                          {msg.type === 'sticker' && (
                            <div className="py-1 flex justify-center">
                              <StickerGraphic
                                stickerId={msg.stickerId}
                                mediaUrl={msg.mediaUrl}
                                mediaMime={msg.mediaMime}
                                shape={msg.stickerShape}
                                fallbackText={msg.text}
                                size="lg"
                              />
                            </div>
                          )}

                          {msg.type !== 'poll' &&
                            msg.type !== 'sticker' &&
                            msg.type !== 'contact' &&
                            msg.text &&
                            (isJumboEmojiOnly ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const firstEmoji = splitTextWithEmojis(msg.text!.trim()).find(
                                    (seg) => seg.type === 'emoji',
                                  )?.value;
                                  if (firstEmoji) triggerEmojiBurst(firstEmoji, 7);
                                }}
                                className="flex flex-wrap items-center gap-2 py-1 cursor-pointer tc-press"
                                aria-label={msg.text}
                              >
                                {splitTextWithEmojis(msg.text.trim())
                                  .filter((seg) => seg.type === 'emoji')
                                  .map((seg, segIdx) => (
                                    <DigitalEmoji
                                      key={segIdx}
                                      emoji={seg.value}
                                      size={jumboEmojiCount === 1 ? 60 : 42}
                                      className="hover:scale-110 transition-transform"
                                    />
                                  ))}
                              </button>
                            ) : (
                              <p className={`${messageTextSizeClass} leading-relaxed whitespace-pre-wrap break-words`}>
                                {splitTextWithEmojis(msg.text).map((seg, segIdx) =>
                                  seg.type === 'emoji' ? (
                                    <DigitalEmoji key={segIdx} emoji={seg.value} inline />
                                  ) : (
                                    <span key={segIdx}>
                                      {seg.value
                                        .split(/(@[a-zA-Z0-9_]{3,24})/g)
                                        .map((part, partIdx) => {
                                          if (!part.startsWith('@')) {
                                            return <span key={partIdx}>{part}</span>;
                                          }
                                          const uname = part.slice(1).toLowerCase();
                                          const mentionedParticipant = chat.participants.find(
                                            (p) => p.username.toLowerCase() === uname,
                                          );
                                          if (!mentionedParticipant) {
                                            return <span key={partIdx}>{part}</span>;
                                          }
                                          const mentionsSelf =
                                            uname === currentUser.username.toLowerCase();
                                          return (
                                            <span
                                              key={partIdx}
                                              className={`font-semibold px-1 rounded-md ${
                                                mentionsSelf
                                                  ? isOwn
                                                    ? 'bg-white/25 text-white'
                                                    : 'bg-amber-400/20 text-amber-300'
                                                  : isOwn
                                                    ? 'underline decoration-white/60'
                                                    : 'text-[var(--tc-accent-cyan)] underline decoration-dotted'
                                              }`}
                                            >
                                              {part}
                                            </span>
                                          );
                                        })}
                                    </span>
                                  ),
                                )}
                              </p>
                            ))}

                          {(() => {
                            const sourceText = getTranslatableSourceText(msg);
                            if (!sourceText || !hasTranslatableText(sourceText)) return null;
                            const translationEntry = translationsByMsgId[msg.id];
                            const dividerClass = isOwn
                              ? 'border-t border-white/25'
                              : 'border-t border-[var(--tc-border)]/70';

                            if (translationEntry?.status === 'loading') {
                              return (
                                <div
                                  aria-live="polite"
                                  className={`mt-1.5 pt-1.5 ${dividerClass} text-[12px] italic ${
                                    isOwn ? 'text-white/80' : 'text-[var(--tc-text-subtle)]'
                                  }`}
                                >
                                  {t.translatingStatus}
                                </div>
                              );
                            }
                            if (translationEntry?.status === 'done') {
                              const sameAsSource =
                                !translationEntry.text ||
                                translationEntry.text.trim().toLowerCase() === sourceText.trim().toLowerCase();
                              if (sameAsSource) return null;
                              const isSpeakingThis = speakingState?.msgId === msg.id;
                              const isSpeakingLoading = isSpeakingThis && speakingState?.status === 'loading';
                              const isSpeakingPlaying = isSpeakingThis && speakingState?.status === 'playing';
                              return (
                                <div
                                  aria-live="polite"
                                  className={`mt-1.5 pt-1.5 ${dividerClass} flex items-start justify-between gap-2 text-[12.5px] leading-snug ${
                                    isOwn ? 'text-white/95' : 'text-[var(--tc-accent-cyan)]'
                                  }`}
                                >
                                  <div className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                                    <span className="font-semibold">{t.translationPrefix}</span>{' '}
                                    <span>{translationEntry.text}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleSpeakTranslation(msg.id, translationEntry.text!)}
                                    aria-label={isSpeakingPlaying ? t.stopSpeakingAction : t.speakTranslationAction}
                                    title={
                                      isSpeakingLoading
                                        ? t.speakingLoadingStatus
                                        : isSpeakingPlaying
                                          ? t.stopSpeakingAction
                                          : t.speakTranslationAction
                                    }
                                    className={`shrink-0 w-7 h-7 -mt-0.5 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer tc-press ${
                                      isOwn
                                        ? 'text-white/85 hover:text-white hover:bg-white/15'
                                        : 'text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan)]/10'
                                    }`}
                                  >
                                    {isSpeakingLoading ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : isSpeakingPlaying ? (
                                      <Square className="w-3 h-3 fill-current" />
                                    ) : (
                                      <Volume2 className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              );
                            }
                            if (!autoTranslateEnabled) {
                              return (
                                <div
                                  className={`mt-1.5 pt-1 ${
                                    isOwn ? 'border-t border-white/20' : 'border-t border-[var(--tc-border)]/50'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => void handleTranslateSingleMessage(msg)}
                                    className={`inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline cursor-pointer ${
                                      isOwn ? 'text-white/90 hover:text-white' : 'text-[var(--tc-accent-cyan)]'
                                    }`}
                                  >
                                    <Languages className="w-3 h-3 shrink-0" />
                                    <span>{t.translateAction}</span>
                                  </button>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>

                        {/* Subtle desktop hover reaction & reply triggers */}
                        <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartReply(msg)}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--tc-text-subtle)] hover:text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)] transition-all cursor-pointer tc-press"
                            aria-label={t.replyAction}
                            title={t.replyAction}
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEmojiPickerOpen(false);
                              setReactionFullPickerMsgId(null);
                              setReactionTargetMsgId((prev) => (prev === msg.id ? null : msg.id));
                            }}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--tc-text-subtle)] hover:text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)] transition-all cursor-pointer tc-press"
                            aria-label={t.addReactionLabel}
                            title={t.addReactionLabel}
                          >
                            <SmilePlus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Micro Timestamp + Edited Badge + Delivery Status Below Bubble */}
                      <div
                        className={`mt-1 px-1 flex items-center gap-1 text-[10.5px] font-mono-tabular ${
                          isOwn ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {isOwn && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity text-[var(--tc-text-subtle)] hover:text-rose-500 cursor-pointer"
                            aria-label={t.deleteMessage}
                            title={t.deleteMessage}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                        {msg.editedAt && (
                          <span className="font-sans text-[10px] italic text-[var(--tc-text-subtle)]">
                            {t.editedBadge}
                          </span>
                        )}
                        {msg.expiresAt && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[10px] text-[var(--tc-accent-cyan)]"
                            title={t.disappearingTitle}
                          >
                            <Clock className="w-2.5 h-2.5 shrink-0" />
                            <span>{formatExpiresRemaining(msg.expiresAt, t)}</span>
                          </span>
                        )}
                        {msg.starredByUserIds?.includes(currentUser.id) && (
                          <Star
                            className="w-2.5 h-2.5 text-amber-500 fill-amber-500 shrink-0"
                            aria-label={t.starredMessagesTitle}
                          />
                        )}
                        <span className="text-[var(--tc-text-subtle)]">
                          {formatMessageTime(msg.createdAt, lang)}
                        </span>
                        {isOwn && (
                          <span
                            className={`inline-flex items-center gap-0.5 font-sans font-medium ${
                              isReadByOther
                                ? 'text-[var(--tc-accent-cyan)]'
                                : isDeliveredToOther
                                  ? 'text-[var(--tc-text-muted)]'
                                  : 'text-[var(--tc-text-subtle)]'
                            }`}
                          >
                            {isReadByOther ? (
                              <>
                                <CheckCheck className="w-3 h-3 shrink-0" />
                                <span className="whitespace-nowrap">{t.msgStatusRead}</span>
                              </>
                            ) : isDeliveredToOther ? (
                              <>
                                <CheckCheck className="w-3 h-3 shrink-0" />
                                <span className="whitespace-nowrap">{t.msgStatusDelivered}</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3 shrink-0" />
                                <span className="whitespace-nowrap">{t.msgStatusSent}</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Reaction Chips Under Message */}
                      {reactionEntries.length > 0 && (
                        <div
                          className={`mt-1 flex flex-wrap gap-1 ${
                            isOwn ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {reactionEntries.map(([emoji, users]) => {
                            const isMine = users.includes(currentUser.id);
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => void handleToggleReaction(msg.id, emoji)}
                                className={`min-h-[24px] px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 border transition-all cursor-pointer tc-press ${
                                  isMine
                                    ? 'tc-gradient-soft border-[var(--tc-border-strong)] text-[var(--tc-text)] font-semibold'
                                    : 'bg-[var(--tc-surface)] border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:border-[var(--tc-border-strong)]'
                                }`}
                              >
                                <DigitalEmoji emoji={emoji} size={14} />
                                {users.length > 1 && (
                                  <span className="text-[10.5px] font-mono-tabular font-semibold">
                                    {users.length}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Live 3-Dot Typing Bubble */}
        {!isPeerBlocked && typingState.isTyping && (
          <div className="flex justify-start tc-msg-enter">
            <div className="inline-flex items-center gap-2 max-w-[85%] rounded-[22px] rounded-bl-[6px] bg-[var(--tc-incoming-bg)] border border-[var(--tc-border)] tc-shadow-bubble px-4 py-2.5">
              <TypingIndicator
                typingUserIds={typingUserIds}
                participants={chat.participants}
                currentUserId={currentUser.id}
                chatType={chat.type}
                t={t}
                showAvatars={chat.type === 'group' || chat.type === 'channel'}
                label={chat.type === 'group' || chat.type === 'channel' ? typingState.label : undefined}
                className="text-xs font-medium text-[var(--tc-text-muted)]"
              />
            </div>
          </div>
        )}

        {/* Queued Offline Outgoing Messages */}
        {queuedMessages
          .filter((q) => q.chatId === chat.id)
          .map((q) => (
            <div key={q.localId} className="flex justify-end tc-msg-enter">
              <div className="max-w-[85%] sm:max-w-[70%] rounded-[20px] rounded-br-[5px] px-4 py-2.5 tc-gradient-bg text-white opacity-80 tc-shadow-bubble space-y-1.5">
                {q.replyTo && (
                  <div className="rounded-xl px-2.5 py-1.5 border border-white/20 bg-black/20 text-white text-[11px] truncate">
                    <span className="font-bold">{q.replyTo.senderName}: </span>
                    <span className="opacity-85">{getReplySnippetText(q.replyTo, t)}</span>
                  </div>
                )}
                <p className={`${messageTextSizeClass} leading-relaxed whitespace-pre-wrap break-words`}>
                  {q.text}
                </p>
                <div className="flex items-center justify-end gap-2 text-[11px] text-white/90 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>
                      {q.status === 'sending'
                        ? t.offlineQueueSending
                        : q.status === 'failed'
                          ? t.offlineQueueFailed
                          : t.offlineQueuedBadge}
                    </span>
                  </span>
                  {q.status === 'failed' && onRetryQueuedMessage && (
                    <button
                      type="button"
                      onClick={() => onRetryQueuedMessage(q.localId)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t.retrySendAction}</span>
                    </button>
                  )}
                  {onRemoveQueuedMessage && (
                    <button
                      type="button"
                      onClick={() => onRemoveQueuedMessage(q.localId)}
                      aria-label={t.cancelButton}
                      className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

        <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Active Live Location Sharing Banner */}
      {myActiveLiveLocation && (
        <div className="border-t border-[var(--tc-border)] bg-emerald-500/10 px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-emerald-700 dark:text-emerald-300 font-semibold">
            <MapPin className="w-4 h-4 shrink-0 animate-pulse" />
            <span className="truncate">{t.liveLocationSharingBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleStopLiveLocation(myActiveLiveLocation.id)}
            className="min-h-[32px] px-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            {t.liveLocationStopAction}
          </button>
        </div>
      )}

      {/* Pending Photo Preview Overlay */}
      {pendingPhoto && !isPeerBlocked && (
        <div className="border-t border-[var(--tc-border)] bg-[var(--tc-surface)] p-3 sm:px-6 space-y-3 tc-screen-enter">
          <div className="flex items-start gap-3">
            <img
              src={pendingPhoto.dataUrl}
              alt={pendingPhoto.name}
              className="w-16 h-16 rounded-2xl object-cover border border-[var(--tc-border)] shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-[var(--tc-text)] truncate">{pendingPhoto.name}</div>
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder={t.photoCaptionPlaceholder}
                className="mt-1.5 w-full min-h-[42px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
            </div>
            <button
              type="button"
              onClick={() => setPendingPhoto(null)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
              aria-label={t.cancelButton}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setViewOnceDraft((prev) => !prev)}
              aria-pressed={viewOnceDraft}
              className={`min-h-[44px] px-3.5 rounded-full border text-xs font-bold flex items-center gap-1.5 cursor-pointer tc-press ${
                viewOnceDraft
                  ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                  : 'border-[var(--tc-border)] bg-[var(--tc-surface-2)] text-[var(--tc-text-muted)]'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>{t.viewOnceToggle}</span>
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={handleSendPhoto}
              className="min-h-[44px] px-5 rounded-full tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-50 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{t.sendButton}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pending Original File Preview Overlay (Uncompressed Photo / Video) */}
      {pendingRawFile && !isPeerBlocked && (
        <div className="border-t border-[var(--tc-border)] bg-[var(--tc-surface)] p-3 sm:px-6 space-y-3 tc-screen-enter">
          <div className="flex items-start gap-3">
            {pendingRawFile.kind === 'image' && pendingRawFile.previewUrl ? (
              <img
                src={pendingRawFile.previewUrl}
                alt={pendingRawFile.file.name}
                onError={() =>
                  setPendingRawFile((prev) => (prev ? { ...prev, previewUrl: null } : prev))
                }
                className="w-16 h-16 rounded-2xl object-cover border border-[var(--tc-border)] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                {pendingRawFile.kind === 'image' ? (
                  <FileImage className="w-7 h-7" />
                ) : pendingRawFile.kind === 'video' ? (
                  <FileVideo className="w-7 h-7" />
                ) : (
                  <FileText className="w-7 h-7" />
                )}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-[var(--tc-text)] truncate">
                {pendingRawFile.file.name}
              </div>
              <div className="text-[11px] text-[var(--tc-accent-cyan)] font-mono-tabular mt-0.5">
                {formatFileSize(pendingRawFile.file.size)} · {t.originalQualityBadge}
              </div>
              <input
                type="text"
                value={rawFileCaption}
                onChange={(e) => setRawFileCaption(e.target.value)}
                placeholder={t.fileCaptionPlaceholder}
                className="mt-1.5 w-full min-h-[42px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
            </div>

            <button
              type="button"
              onClick={() => setPendingRawFile(null)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
              aria-label={t.cancelButton}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            {(pendingRawFile.kind === 'image' || pendingRawFile.kind === 'video') && (
              <button
                type="button"
                onClick={() => setViewOnceDraft((prev) => !prev)}
                aria-pressed={viewOnceDraft}
                className={`min-h-[44px] px-3.5 rounded-full border text-xs font-bold flex items-center gap-1.5 cursor-pointer tc-press ${
                  viewOnceDraft
                    ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                    : 'border-[var(--tc-border)] bg-[var(--tc-surface-2)] text-[var(--tc-text-muted)]'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>{t.viewOnceToggle}</span>
              </button>
            )}
            <button
              type="button"
              disabled={sending}
              onClick={() => void handleSendRawFile()}
              className="min-h-[44px] px-5 rounded-full tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-50 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? '...' : t.sendButton}</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Composer */}
      <footer className="relative shrink-0 border-t border-[var(--tc-border)] bg-[var(--tc-surface)]/95 backdrop-blur-md px-2 sm:px-3 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        {/* Attachment Menu Above Composer */}
        {attachMenuOpen && !isRecording && !isPeerBlocked && (
          <div
            ref={attachMenuRef}
            className="absolute bottom-full left-2 sm:left-3 mb-2 z-30 w-[280px] sm:w-[304px] rounded-[20px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] tc-shadow-card p-1.5 grid grid-cols-2 gap-1 tc-screen-enter"
          >
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                fileInputRef.current?.click();
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-[var(--tc-accent-cyan)]/15 text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <ImagePlus className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.sendPhoto}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                rawFileInputRef.current?.click();
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <FileImage className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.sendAsFileAction}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setReactionTargetMsgId(null);
                setReactionFullPickerMsgId(null);
                setEmojiPickerInitialTab('emoji');
                setEmojiPickerOpen(true);
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Smile className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.emojiButtonLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setScheduleModalOpen(true);
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <CalendarClock className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.scheduleSendButton}</span>
            </button>

            <button
              type="button"
              onClick={handleRequestGeolocation}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <MapPin className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.geolocationAction}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setContactPickerQuery('');
                setContactPickerOpen(true);
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                <Contact2 className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.contactCardAction}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setPollModalOpen(true);
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <BarChart3 className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.pollAction}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setStickerCreatorOpen(true);
              }}
              className="w-full min-h-[38px] px-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-2 text-xs font-semibold text-[var(--tc-text)] transition-colors cursor-pointer tc-press"
            >
              <span className="w-7 h-7 rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{t.createStickerButton}</span>
            </button>
          </div>
        )}

        {/* Business Quick Replies (/command) Autocomplete Popover */}
        {quickReplyQuery !== null &&
          currentUser.businessProfile?.enabled &&
          !isRecording &&
          !isPeerBlocked &&
          canPostInChat &&
          (() => {
            const matches = currentUser.businessProfile.quickReplies.filter(
              (qr) =>
                !quickReplyQuery ||
                qr.shortcut.toLowerCase().includes(quickReplyQuery) ||
                qr.text.toLowerCase().includes(quickReplyQuery),
            );
            if (matches.length === 0) return null;
            return (
              <div className="absolute bottom-full left-2 right-2 sm:left-4 sm:right-auto sm:w-96 mb-2 z-30 rounded-2xl bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] tc-shadow-card overflow-hidden tc-screen-enter">
                <div className="px-3 py-1.5 border-b border-[var(--tc-border)] flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--tc-accent-cyan)]">
                  <Zap className="w-3.5 h-3.5" />
                  <span>{t.businessQuickRepliesTitle}</span>
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-[var(--tc-border)]">
                  {matches.map((qr) => (
                    <button
                      key={qr.id}
                      type="button"
                      onMouseDown={(ev) => {
                        ev.preventDefault();
                        setText(qr.text);
                        setQuickReplyQuery(null);
                        window.requestAnimationFrame(() => textareaRef.current?.focus());
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[var(--tc-surface-2)] cursor-pointer space-y-0.5"
                    >
                      <div className="text-xs font-mono-tabular font-bold text-[var(--tc-accent-cyan)]">
                        /{qr.shortcut}
                      </div>
                      <div className="text-xs text-[var(--tc-text)] line-clamp-2">{qr.text}</div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

        {/* @mention Autocomplete Popover */}
        {mentionState && !isRecording && !isPeerBlocked && canPostInChat && (
          <div className="absolute bottom-full left-2 right-2 sm:left-4 sm:right-auto sm:w-80 mb-2 z-30 rounded-2xl bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] tc-shadow-card overflow-hidden tc-screen-enter">
            <div className="px-3 py-1.5 border-b border-[var(--tc-border)] text-[11px] font-bold uppercase tracking-wider text-[var(--tc-text-subtle)]">
              {t.mentionTitle}
            </div>
            {mentionCandidates.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[var(--tc-text-muted)] text-center">
                {t.mentionAllEmpty}
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-[var(--tc-border)]">
                {mentionCandidates.map((member, idx) => (
                  <button
                    key={member.id}
                    type="button"
                    onMouseDown={(ev) => {
                      ev.preventDefault();
                      handleSelectMention(member);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                      idx === mentionHighlightIdx
                        ? 'bg-[var(--tc-accent-soft)]'
                        : 'hover:bg-[var(--tc-surface-2)]'
                    }`}
                  >
                    <Avatar
                      name={member.displayName}
                      imageUrl={member.avatarUrl}
                      color={member.avatarColor}
                      size="sm"
                      isOnline={member.isOnline}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[var(--tc-text)] truncate">
                        {member.displayName}
                      </div>
                      <div className="text-[11px] text-[var(--tc-text-muted)] truncate">
                        @{member.username}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Smart Emoji & Realistic Sticker Suggestion Strip (while typing) */}
        {!isRecording &&
          !isRecordingVideoNote &&
          !isPeerBlocked &&
          canPostInChat &&
          !mentionState &&
          quickReplyQuery === null &&
          !emojiPickerOpen &&
          (() => {
            const smartStickers = findSmartStickerMatches(text, 3);
            const smartEmojis = findSmartEmojiMatches(text, getSavedEmojiSkinTone(), 5);
            if (smartStickers.length === 0 && smartEmojis.length === 0) return null;
            return (
              <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 tc-screen-enter">
                {smartStickers.map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setText('');
                      void handleSendSticker(stk);
                    }}
                    className="shrink-0 flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-2xl bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] hover:border-[var(--tc-accent-cyan)] shadow-sm transition-transform hover:scale-[1.03] cursor-pointer tc-press"
                    title={stk.label}
                  >
                    <StickerGraphic sticker={stk} size="sm" />
                    <span className="text-[11px] font-bold text-[var(--tc-text)] whitespace-nowrap">
                      {stk.label}
                    </span>
                  </button>
                ))}
                {smartEmojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleInsertEmoji(emoji)}
                    className="shrink-0 min-w-[40px] min-h-[40px] rounded-2xl bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] flex items-center justify-center hover:scale-110 transition-transform cursor-pointer tc-press"
                    aria-label={emoji}
                  >
                    <DigitalEmoji emoji={emoji} size={24} />
                  </button>
                ))}
              </div>
            );
          })()}

        {/* Emoji Picker Panel Above Composer */}
        {emojiPickerOpen && !isRecording && !isPeerBlocked && (
          <div
            ref={composerPickerRef}
            className="absolute bottom-full left-2 right-2 sm:left-4 sm:right-auto sm:w-[408px] mb-2 z-30"
          >
            <EmojiPickerPanel
              t={t}
              recentEmojis={recentEmojis}
              initialTab={emojiPickerInitialTab}
              onSelectEmoji={handleInsertEmoji}
              onSelectSticker={(stk) => void handleSendSticker(stk)}
              customStickers={customStickers}
              onSelectCustomSticker={(cstk) => void handleSendCustomSticker(cstk)}
              onOpenStickerCreator={() => {
                setEmojiPickerOpen(false);
                setStickerCreatorOpen(true);
              }}
              onDeleteCustomSticker={(sid) => void handleDeleteCustomSticker(sid)}
              onClose={() => setEmojiPickerOpen(false)}
            />
          </div>
        )}

        {!canPostInChat ? (
          <div className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-[var(--tc-text-muted)]">
            <Megaphone className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
            <span>{t.channelReadOnlyNotice}</span>
          </div>
        ) : isPeerBlocked && peer ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-2 py-1">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--tc-text-muted)] min-w-0 flex-1">
              <Ban className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="leading-snug">{t.blockedComposerNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setBlockConfirmMode('unblock')}
              className="min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 cursor-pointer tc-press"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.unblockContactAction}</span>
            </button>
          </div>
        ) : isRecordingVideoNote ? (
          <div className="space-y-3 py-1 tc-screen-enter">
            <div className="flex flex-col items-center gap-2">
              <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full overflow-hidden border-[3px] border-rose-500 shadow-lg bg-black">
                <video
                  ref={videoNotePreviewRef}
                  muted
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[11px] font-mono-tabular font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span>{formatTimer(videoNoteSeconds)} / 1:00</span>
                </div>
              </div>
              <div className="text-xs font-medium text-[var(--tc-text-muted)]">
                {t.videoNoteRecordingHint}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-2">
              <button
                type="button"
                onClick={cancelVideoNoteRecording}
                className="min-w-[44px] min-h-[44px] px-4 rounded-full bg-red-500/15 text-red-600 dark:text-red-300 hover:bg-red-500/25 flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer tc-press"
                aria-label={t.cancelRecording}
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.cancelButton}</span>
              </button>

              <button
                type="button"
                onClick={stopAndSendVideoNote}
                className="min-w-[44px] min-h-[44px] px-5 rounded-full tc-gradient-bg tc-shadow-glow tc-press text-white flex items-center justify-center gap-1.5 font-bold text-sm cursor-pointer"
                aria-label={t.sendButton}
              >
                <Send className="w-4 h-4" />
                <span>{t.sendButton}</span>
              </button>
            </div>
          </div>
        ) : isRecording ? (
          <div className="flex items-center justify-between gap-3 min-h-[48px] px-2">
            <button
              type="button"
              onClick={cancelVoiceRecording}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-300 hover:bg-red-500/25 cursor-pointer tc-press"
              aria-label={t.cancelRecording}
            >
              <Trash2 className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 flex-1 justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-sm font-semibold text-[var(--tc-text)]">{t.recordingVoice}</span>
              <span className="text-sm font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
                {formatTimer(recordingSeconds)}
              </span>
            </div>

            <button
              type="button"
              onClick={stopAndSendVoice}
              className="min-w-[44px] min-h-[44px] px-4 rounded-full tc-gradient-bg tc-shadow-glow tc-press text-white flex items-center justify-center gap-1.5 font-bold text-sm cursor-pointer"
              aria-label={t.stopRecording}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {(replyToMsg || editingMsg) && (
              <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3 py-2 tc-screen-enter">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-1 h-8 rounded-full tc-gradient-bg shrink-0" />
                  {editingMsg ? (
                    <Pencil className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  ) : (
                    <Reply className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-[var(--tc-accent-cyan)] truncate">
                      {editingMsg
                        ? t.editingMessageLabel
                        : `${t.replyingToLabel} ${
                            participantsMap.get(replyToMsg!.senderId)?.displayName || ''
                          }`}
                    </div>
                    <div className="text-xs text-[var(--tc-text-muted)] truncate">
                      {editingMsg
                        ? editingMsg.text
                        : getMessagePreviewSnippet(replyToMsg!, t)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCancelReplyOrEdit}
                  className="w-8 h-8 rounded-xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface)] flex items-center justify-center shrink-0 cursor-pointer tc-press"
                  aria-label={t.cancelButton}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleSendText} className="flex items-end gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handlePhotoSelected}
                className="hidden"
              />
              <input
                ref={rawFileInputRef}
                type="file"
                accept="image/*,video/*,.heic,.heif,.mkv,.mov,.avi,.3gp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json,.zip,.rar,.7z,.rtf,.odt,.ods"
                onChange={handleRawFileSelected}
                className="hidden"
              />
              <button
                ref={attachBtnRef}
                type="button"
                onClick={() => {
                  setEmojiPickerOpen(false);
                  setReactionTargetMsgId(null);
                  setReactionFullPickerMsgId(null);
                  setAttachMenuOpen((prev) => !prev);
                }}
                className={`w-9 h-9 flex items-center justify-center rounded-full shrink-0 transition-all cursor-pointer tc-press ${
                  attachMenuOpen
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)]'
                }`}
                aria-label={t.attachMenuLabel}
                aria-expanded={attachMenuOpen}
                title={t.attachMenuLabel}
              >
                <Paperclip className="w-[18px] h-[18px]" />
              </button>

              <button
                ref={emojiBtnRef}
                type="button"
                onClick={() => {
                  setAttachMenuOpen(false);
                  setReactionTargetMsgId(null);
                  setReactionFullPickerMsgId(null);
                  setEmojiPickerInitialTab('sticker');
                  setEmojiPickerOpen((prev) => !prev);
                }}
                className={`w-9 h-9 flex items-center justify-center rounded-full shrink-0 transition-all cursor-pointer tc-press ${
                  emojiPickerOpen
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)]'
                }`}
                aria-label={`${t.emojiButtonLabel} / ${t.stickerTabLabel}`}
                aria-expanded={emojiPickerOpen}
                title={`${t.emojiButtonLabel} / ${t.stickerTabLabel}`}
              >
                <Smile className="w-[19px] h-[19px]" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                onClick={syncCursorSelection}
                onKeyUp={syncCursorSelection}
                onSelect={syncCursorSelection}
                onKeyDown={handleKeyDown}
                placeholder={t.messagePlaceholder}
                className="flex-1 min-w-0 min-h-[38px] max-h-32 py-2 px-3.5 rounded-3xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-[13.5px] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] resize-none transition-colors"
              />

              {text.trim().length > 0 || editingMsg ? (
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="w-9 h-9 rounded-full tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label={editingMsg ? t.saveEditButton : t.sendButton}
                >
                  {editingMsg ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                </button>
              ) : (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void startVideoNoteRecording()}
                    disabled={sending}
                    className="w-9 h-9 rounded-full tc-gradient-soft border border-[var(--tc-border-strong)] hover:tc-gradient-bg text-[var(--tc-accent-cyan)] hover:text-white flex items-center justify-center shrink-0 transition-all cursor-pointer tc-press"
                    aria-label={t.recordVideoNote}
                    title={t.recordVideoNote}
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    disabled={sending}
                    className="w-9 h-9 rounded-full tc-gradient-soft border border-[var(--tc-border-strong)] hover:tc-gradient-bg text-[var(--tc-accent-cyan)] hover:text-white flex items-center justify-center shrink-0 transition-all cursor-pointer tc-press"
                    aria-label={t.recordVoice}
                    title={t.recordVoice}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
              )}
            </form>
          </div>
        )}
      </footer>

      {/* Full Emoji Picker Overlay for "+" Message Reaction */}
      {reactionFullPickerMsgId && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4"
          onClick={() => setReactionFullPickerMsgId(null)}
        >
          <div
            className="w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <EmojiPickerPanel
              t={t}
              recentEmojis={recentEmojis}
              onSelectEmoji={(emoji) => {
                void handleToggleReaction(reactionFullPickerMsgId, emoji);
              }}
              onClose={() => setReactionFullPickerMsgId(null)}
            />
          </div>
        </div>
      )}

      {/* Forward Message Modal */}
      <ForwardMessageModal
        open={Boolean(forwardMsg)}
        message={forwardMsg}
        chats={chats}
        currentUserId={currentUser.id}
        t={t}
        onClose={() => setForwardMsg(null)}
        onForwardComplete={(createdMsgs) => {
          onForwardComplete(createdMsgs);
          setTranslationNotice(t.forwardedNotice);
        }}
      />

      {/* Image Lightbox */}
      {lightboxMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxMedia(null)}
        >
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <a
              href={buildOriginalDownloadUrl(lightboxMedia.url, lightboxMedia.fileName || 'image')}
              download={lightboxMedia.fileName || 'image'}
              onClick={(e) => e.stopPropagation()}
              className="min-h-[44px] px-3.5 rounded-full bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-white/25 cursor-pointer tc-press"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{t.downloadOriginalAction}</span>
            </a>
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer tc-press"
              aria-label={t.closeButton}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={lightboxMedia.url}
            alt={lightboxMedia.fileName || t.photoMessage}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-2xl object-contain"
          />
        </div>
      )}

      {/* Hide Chat Confirmation Modal */}
      {hideConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!hidingChat) setHideConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hide-chat-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <Archive className="w-5 h-5" />
              </div>
              <h3 id="hide-chat-dialog-title" className="text-base font-extrabold text-[var(--tc-text)]">
                {t.archiveChatAction}
              </h3>
            </div>

            <p className="text-sm text-[var(--tc-text-muted)] leading-relaxed">
              {t.archiveChatConfirmMessage}
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={hidingChat}
                onClick={() => setHideConfirmOpen(false)}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] transition-opacity cursor-pointer tc-press disabled:opacity-50"
              >
                {t.cancelButton}
              </button>
              <button
                type="button"
                disabled={hidingChat}
                onClick={async () => {
                  if (hidingChat) return;
                  setHidingChat(true);
                  try {
                    await onHideChat(chat.id);
                    setHideConfirmOpen(false);
                    setShowInfo(false);
                  } catch {
                    setErrorBanner(t.errors.GENERIC);
                  } finally {
                    setHidingChat(false);
                  }
                }}
                className="flex-1 min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
              >
                {hidingChat ? '...' : t.hideChatAction}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block / Unblock Contact Confirmation Modal */}
      {blockConfirmMode && peer && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!blockingContact) setBlockConfirmMode(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="block-contact-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  blockConfirmMode === 'block'
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-emerald-500/15 text-emerald-500'
                }`}
              >
                {blockConfirmMode === 'block' ? (
                  <Ban className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3 id="block-contact-dialog-title" className="text-base font-extrabold text-[var(--tc-text)] truncate">
                  {blockConfirmMode === 'block' ? t.blockContactAction : t.unblockContactAction}
                </h3>
                <p className="text-xs text-[var(--tc-text-muted)] truncate">{peer.displayName}</p>
              </div>
            </div>

            <p className="text-sm text-[var(--tc-text-muted)] leading-relaxed">
              {blockConfirmMode === 'block' ? t.blockConfirmMessage : t.unblockConfirmMessage}
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={blockingContact}
                onClick={() => setBlockConfirmMode(null)}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] transition-opacity cursor-pointer tc-press disabled:opacity-50"
              >
                {t.cancelButton}
              </button>
              <button
                type="button"
                disabled={blockingContact}
                onClick={async () => {
                  if (blockingContact) return;
                  setBlockingContact(true);
                  try {
                    if (blockConfirmMode === 'block') {
                      await onBlockContact(peer.id);
                    } else {
                      await onUnblockContact(peer.id);
                    }
                    setBlockConfirmMode(null);
                  } catch {
                    setErrorBanner(t.errors.GENERIC);
                  } finally {
                    setBlockingContact(false);
                  }
                }}
                className={`flex-1 min-h-[44px] px-4 rounded-2xl text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60 ${
                  blockConfirmMode === 'block'
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : 'tc-gradient-bg tc-shadow-glow'
                }`}
              >
                {blockingContact
                  ? '...'
                  : blockConfirmMode === 'block'
                    ? t.blockContactAction
                    : t.unblockContactAction}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Geolocation Preview & Confirmation Modal */}
      {(locatingUser || pendingLocation) && !isPeerBlocked && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!sending) handleCancelGeolocationModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="geolocation-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <h3
                  id="geolocation-dialog-title"
                  className="text-base font-extrabold text-[var(--tc-text)] truncate"
                >
                  {t.geolocationModalTitle}
                </h3>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={handleCancelGeolocationModal}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press disabled:opacity-50"
                aria-label={t.cancelButton}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {locatingUser && !pendingLocation ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="w-8 h-8 text-[var(--tc-accent-cyan)] animate-spin" />
                <p className="text-sm font-medium text-[var(--tc-text-muted)]">
                  {t.geolocationLoading}
                </p>
              </div>
            ) : pendingLocation ? (
              <>
                <div className="relative rounded-2xl overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-surface-2)]">
                  <iframe
                    src={buildOsmEmbedUrl(pendingLocation.lat, pendingLocation.lng)}
                    title={pendingLocation.placeName || t.locationMessageLabel}
                    className="w-full h-56 border-0 block"
                  />
                  <a
                    href={pendingLocation.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-2.5 right-2.5 min-h-[36px] px-3 rounded-xl bg-[var(--tc-surface)]/95 backdrop-blur-xs border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] flex items-center gap-1.5 hover:border-[var(--tc-accent-cyan)] tc-shadow-bubble"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                    <span>{t.openOnMapAction}</span>
                  </a>
                </div>

                <div className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-3.5 space-y-1.5">
                  <div className="text-sm font-bold text-[var(--tc-text)] leading-snug break-words">
                    {pendingLocation.resolvingPlace
                      ? t.geolocationAddressLoading
                      : pendingLocation.placeName || t.geolocationAddressUnknown}
                  </div>
                  <div className="text-xs font-mono-tabular text-[var(--tc-text-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      {t.geolocationCoordinatesLabel}: {formatCoordinates(pendingLocation.lat, pendingLocation.lng)}
                    </span>
                    {typeof pendingLocation.accuracy === 'number' && (
                      <span>
                        {t.geolocationAccuracyLabel}: ~{pendingLocation.accuracy} m
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Location Mode / Duration Pills */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
                  {(
                    [
                      { min: 0 as const, label: t.liveLocationModeNow },
                      { min: 15 as const, label: t.liveLocationMode15m },
                      { min: 60 as const, label: t.liveLocationMode1h },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.min}
                      type="button"
                      onClick={() => setLiveDurationMin(opt.min)}
                      className={`min-h-[36px] px-2 rounded-xl text-xs font-bold transition cursor-pointer truncate ${
                        liveDurationMin === opt.min
                          ? 'tc-gradient-bg text-white tc-shadow-glow'
                          : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={locationCaption}
                  onChange={(e) => setLocationCaption(e.target.value)}
                  placeholder={t.geolocationCaptionPlaceholder}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                />
              </>
            ) : null}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={sending}
                onClick={handleCancelGeolocationModal}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] transition-opacity cursor-pointer tc-press disabled:opacity-50"
              >
                {t.cancelButton}
              </button>
              {pendingLocation && (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleConfirmSendLocation()}
                  className="flex-1 min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{sending ? '...' : t.geolocationConfirmSend}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Create Poll Modal */}
      <CreatePollModal
        open={pollModalOpen}
        t={t}
        submitting={pollCreating}
        onClose={() => setPollModalOpen(false)}
        onSubmit={handleCreatePoll}
      />

      {/* Shared Media & Links Gallery */}
      <ChatMediaGalleryModal
        open={mediaGalleryOpen}
        messages={messages}
        lang={lang}
        t={t}
        onClose={() => setMediaGalleryOpen(false)}
        onOpenLightbox={(url, fileName) => setLightboxMedia({ url, fileName })}
      />

      {/* Scheduled Messages Modal */}
      <ScheduledMessagesModal
        open={scheduleModalOpen}
        chatId={chat.id}
        draftText={text}
        canPost={canPostInChat && !isPeerBlocked}
        lang={lang}
        t={t}
        onClose={() => setScheduleModalOpen(false)}
        onScheduledCreated={() => {
          setText('');
          setTranslationNotice(t.scheduledAddedNotice);
        }}
      />

      {/* AI Chat Summary Modal */}
      <ChatSummaryModal
        open={summaryModalOpen}
        chatId={chat.id}
        chatTitle={title}
        hasUnread={chat.unreadCount > 0}
        lang={lang}
        t={t}
        onClose={() => setSummaryModalOpen(false)}
      />

      {/* Custom Sticker Creator Modal */}
      <StickerCreatorModal
        open={stickerCreatorOpen}
        t={t}
        canSendToChat={canPostInChat && !isPeerBlocked}
        onClose={() => setStickerCreatorOpen(false)}
        onSubmitSticker={handleSubmitNewSticker}
      />

      {/* Interactive Photo Editor Modal */}
      <PhotoEditorModal
        open={Boolean(photoEditorDataUrl)}
        fileDataUrl={photoEditorDataUrl}
        t={t}
        onCancel={() => setPhotoEditorDataUrl(null)}
        onConfirm={(res) => void handleConfirmEditedPhoto(res)}
      />

      {/* View Once Secure Viewer Modal */}
      {viewOnceModal && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4"
          onClick={() => setViewOnceModal(null)}
        >
          <div className="w-full max-w-2xl flex items-center justify-between gap-3 mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
              <Flame className="w-4 h-4" />
              <span>{t.viewOnceToggle}</span>
            </div>
            <button
              type="button"
              onClick={() => setViewOnceModal(null)}
              aria-label={t.closeButton}
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[78vh] flex flex-col items-center gap-3"
          >
            {viewOnceModal.kind === 'video' ? (
              <video
                src={viewOnceModal.mediaUrl}
                controls
                autoPlay
                playsInline
                className="max-w-full max-h-[70vh] rounded-2xl bg-black"
              />
            ) : (
              <img
                src={viewOnceModal.mediaUrl}
                alt={t.viewOncePhotoLabel}
                className="max-w-full max-h-[70vh] rounded-2xl object-contain"
              />
            )}
            {viewOnceModal.text && (
              <p className="text-sm text-white/90 text-center max-w-lg px-3">{viewOnceModal.text}</p>
            )}
            <p className="text-xs text-white/60 text-center">{t.viewOnceModalHint}</p>
          </div>
        </div>
      )}

      {/* Contact Card Picker Modal */}
      {contactPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setContactPickerOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[82vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
              <div className="flex items-center gap-2.5">
                <Contact2 className="w-5 h-5 text-[var(--tc-accent-cyan)]" />
                <h3 className="text-base font-extrabold text-[var(--tc-text)]">
                  {t.selectContactTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setContactPickerOpen(false)}
                aria-label={t.closeButton}
                className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 border-b border-[var(--tc-border)]">
              <input
                type="text"
                value={contactPickerQuery}
                onChange={(e) => setContactPickerQuery(e.target.value)}
                placeholder={t.searchContactsPlaceholder}
                className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)]"
              />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[var(--tc-border)] px-2 py-2">
              {contactPickerLoading ? (
                <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
              ) : contactCandidates.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">
                  {t.noContactsTitle}
                </div>
              ) : (
                contactCandidates.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleSendContactCard(u)}
                    className="w-full min-h-[58px] flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left cursor-pointer"
                  >
                    <Avatar
                      name={u.displayName}
                      imageUrl={u.avatarUrl}
                      color={u.avatarColor}
                      size="md"
                      isOnline={u.isOnline}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                        {u.displayName}
                      </div>
                      <div className="text-xs font-mono-tabular text-[var(--tc-accent-cyan)] truncate">
                        @{u.username}
                      </div>
                    </div>
                    <Send className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Business Profile & Catalog Modal */}
      <BusinessProfileModal
        open={Boolean(businessModalUserId)}
        userId={businessModalUserId}
        t={t}
        onClose={() => setBusinessModalUserId(null)}
        onAskAboutItem={(prefill) => {
          setBusinessModalUserId(null);
          setShowInfo(false);
          setText(prefill);
          window.requestAnimationFrame(() => textareaRef.current?.focus());
        }}
      />
    </div>
  );
}
