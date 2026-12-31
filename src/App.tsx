import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Cake,
  Check,
  CheckCircle2,
  Cloud,
  Coins,
  Compass,
  Copy,
  Download,
  EyeOff,
  FileText,
  Forward,
  Gift,
  HelpCircle,
  Link2,
  Lock,
  LogOut,
  Megaphone,
  MessageSquarePlus,
  MessageSquareText,
  MoreVertical,
  PartyPopper,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Pin,
  PinOff,
  Plus,
  QrCode,
  RefreshCw,
  Reply,
  ScanLine,
  Search,
  Share,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
  UserX,
  Users,
  Video,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import {
  ApiError,
  addSavedPhoneContact,
  addUserContact,
  approveQrLinkChallenge,
  blockContact,
  createChat,
  fetchCalls,
  fetchChats,
  fetchGroupCallState,
  fetchInvitePreview,
  fetchStories,
  getAuthToken,
  hideChat,
  joinChatByInvite,
  lockChat,
  logoutUser,
  lookupUserByUsername,
  muteChat,
  pinChat,
  removeSavedPhoneContact,
  removeUserContact,
  restoreSession,
  searchGlobalMessages,
  searchUsers,
  sendMessage,
  setAuthToken,
  setCachedUser,
  setChatDisappearingTimer,
  unblockContact,
  unhideChat,
  unlockChat,
  unmuteChat,
  unpinChat,
  unsubscribePushOnServer,
  updateMyProfile,
} from './api/client';
import { ASSISTANT_COPY, AssistantChatView } from './components/AssistantChatView';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { BirthdaysModal } from './components/BirthdaysModal';
import { BroadcastListsModal } from './components/BroadcastListsModal';
import { CallOverlay, type ActiveCallSession } from './components/CallOverlay';
import { ChatWindow } from './components/ChatWindow';
import { CommunitiesChannelsModal } from './components/CommunitiesChannelsModal';
import { GroupCallOverlay, type ActiveGroupCallSession } from './components/GroupCallOverlay';
import { InstallAppModal } from './components/InstallAppModal';
import { LegalDocsView, type LegalDocTab } from './components/LegalDocsView';
import { MenuQrModal } from './components/MenuQrModal';
import { NewChatModal } from './components/NewChatModal';
import { NotificationPermissionModal } from './components/NotificationPermissionModal';
import { hasSavedPin, PinLockModal } from './components/PinLockModal';
import { ProfileView } from './components/ProfileView';
import { QrContactFinder } from './components/QrContactFinder';
import { StarredMessagesModal } from './components/StarredMessagesModal';
import { StoriesStrip } from './components/StoriesStrip';
import { SwipeToDeleteRow } from './components/SwipeToDeleteRow';
import { TajChatLogo } from './components/TajChatLogo';
import { TypingIndicator } from './components/TypingIndicator';
import { WeatherBar } from './components/WeatherWidget';
import { RatesSettingsModal } from './components/RatesSettingsModal';
import { HelpFeedbackModal } from './components/HelpFeedbackModal';
import { TICKER_LABELS } from './utils/tickerSettings';
import {
  loadUserCloudSettings,
  saveUserCloudSettings,
  signInWithGoogleCloud,
  signOutGoogleCloud,
  subscribeCloudAuth,
  type UserCloudSettings,
} from './lib/firebase';
import type { User as FirebaseAuthUser } from 'firebase/auth';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { translations, type TranslationDict } from './i18n/translations';
import type {
  CallHistoryItem,
  CallMediaType,
  CallSignalEvent,
  ChatSummary,
  GlobalSearchResult,
  GroupCallState,
  InvitePreview,
  Language,
  MessageItem,
  MessageReactionUpdate,
  MessageReplyRef,
  QueuedOutgoingMessage,
  SelfUser,
  StoryItem,
  ThemeMode,
  UserPublic,
} from './types';
import {
  applyAppIconToDocument,
  getSavedAppIconVariant,
  saveAppIconVariant,
} from './utils/appIcon';
import {
  buildBirthdayEntries,
  formatBirthdayDisplay,
  getDaysUntilBirthday,
  getTurningAge,
  loadLocalContactBirthdays,
  saveLocalContactBirthdays,
} from './utils/birthdays';
import { isPhoneSearchQuery, normalizePhone } from './utils/phone';
import { getPublicShareOrigin } from './utils/publicOrigin';
import {
  clearChatNotificationsInSW,
  ensurePushSubscription,
  getActivePushSubscription,
  getNotificationPermission,
  isPushSupported,
  syncAppBadge,
  syncPushLanguageIfSubscribed,
} from './utils/pushClient';
import {
  getSoundPrefs,
  initAudioUnlock,
  playIncomingCallChime,
  playIncomingMessageSound,
  playReactionSound,
  showLocalBrowserNotification,
  triggerVibration,
} from './utils/soundEngine';

type NavTab = 'chats' | 'calls' | 'contacts' | 'profile';
type ChatFolder = 'all' | 'direct' | 'group' | 'unread' | 'archive' | 'locked';

function getSavedTheme(): ThemeMode {
  try {
    const val = window.localStorage.getItem('tajchat_theme');
    if (val === 'light' || val === 'dark') {
      return val;
    }
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

function detectBrowserLang(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];

  for (const raw of candidates) {
    if (!raw) continue;
    const code = raw.toLowerCase().split(/[-_]/)[0];
    if (code === 'ru') return 'ru';
    if (code === 'tg' || code === 'tj') return 'tj';
    if (code === 'en') return 'en';
    if (code === 'zh') return 'zh';
  }
  return 'en';
}

function getSavedLang(): Language {
  try {
    const val = window.localStorage.getItem('tajchat_lang');
    if (val === 'ru' || val === 'tj' || val === 'en' || val === 'zh') {
      return val;
    }
  } catch {
    // Ignore storage errors
  }
  return detectBrowserLang();
}

function getChatLocale(lang: Language): string {
  if (lang === 'tj') return 'tg-TJ';
  if (lang === 'en') return 'en-US';
  if (lang === 'zh') return 'zh-CN';
  return 'ru-RU';
}

function getChatDisplayTitle(chat: ChatSummary, currentUserId: string, t: TranslationDict): string {
  if (chat.type === 'saved') return t.savedMessagesTitle;
  if (chat.type === 'group') return chat.title || t.groupChatMode;
  if (chat.type === 'channel') return chat.title || t.channelChatMode;
  const peer = chat.participants.find((p) => p.id !== currentUserId) || chat.participants[0];
  return peer?.displayName || t.appName;
}

function formatChatTime(iso: string, lang: Language): string {
  const d = new Date(iso);
  const now = new Date();
  const locale = getChatLocale(lang);
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
}

function formatMessagePreview(msg: MessageItem | null, t: TranslationDict): string {
  if (!msg) return t.noMessagesYet;
  if (msg.viewOnce) {
    return `🔥 ${msg.type === 'video_note' ? t.viewOnceVideoLabel : t.viewOncePhotoLabel}`;
  }
  if (msg.type === 'call') {
    if (msg.callStatus !== 'completed') return `📞 ${t.callHistoryMissed}`;
    return msg.callType === 'video' ? `📹 ${t.callHistoryVideo}` : `📞 ${t.callHistoryVoice}`;
  }
  if (msg.type === 'voice') return `🎤 ${t.voiceMessage}`;
  if (msg.type === 'video_note') return `🎥 ${t.videoNoteMessage}`;
  if (msg.type === 'image') return msg.text ? `📷 ${msg.text}` : `📷 ${t.photoMessage}`;
  if (msg.type === 'file') return msg.fileName ? `📎 ${msg.fileName}` : `📎 ${t.fileMessageLabel}`;
  if (msg.type === 'location') {
    return msg.locationName ? `📍 ${msg.locationName}` : `📍 ${t.locationMessageLabel}`;
  }
  if (msg.type === 'contact') {
    return `👤 ${msg.contactCard?.displayName || msg.text || t.contactCardMessageLabel}`;
  }
  if (msg.type === 'poll') {
    return `📊 ${msg.poll?.question || t.pollMessageLabel}`;
  }
  if (msg.type === 'sticker') {
    return `✨ ${msg.text || t.stickerMessageLabel}`;
  }
  return msg.text;
}

function formatCallDurationShort(seconds: number, t: TranslationDict): string {
  const total = Math.max(1, seconds || 0);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins} ${t.minShort} ${secs.toString().padStart(2, '0')} ${t.secShort}`;
}

function getInitialLegalRoute(): LegalDocTab | null {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/privacy') return 'privacy';
  if (path === '/terms') return 'terms';
  if (path === '/offer') return 'offer';
  if (path === '/delete-account') return 'delete-account';
  return null;
}

export default function App() {
  const [lang, setLang] = useState<Language>(getSavedLang);
  const [theme, setTheme] = useState<ThemeMode>(getSavedTheme);
  const t = translations[lang];

  const [currentUser, setCurrentUser] = useState<SelfUser | null>(null);
  const [authBooting, setAuthBooting] = useState(true);
  const [phoneBannerDismissed, setPhoneBannerDismissed] = useState(false);
  const [iosBannerDismissed, setIosBannerDismissed] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('chats');
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState('');

  const [calls, setCalls] = useState<CallHistoryItem[]>([]);
  const [callsLoading, setCallsLoading] = useState(false);

  const [contacts, setContacts] = useState<UserPublic[]>([]);
  const [allDirectoryUsers, setAllDirectoryUsers] = useState<UserPublic[]>([]);
  const [directoryVersion, setDirectoryVersion] = useState(0);
  const [contactSearch, setContactSearch] = useState('');
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsRefreshing, setContactsRefreshing] = useState(false);
  const [contactSavingId, setContactSavingId] = useState<string | null>(null);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [addContactTab, setAddContactTab] = useState<'search' | 'phones'>('search');
  const [addContactQuery, setAddContactQuery] = useState('');
  const [addContactResults, setAddContactResults] = useState<UserPublic[]>([]);
  const [addContactLoading, setAddContactLoading] = useState(false);
  const [phoneContactName, setPhoneContactName] = useState('');
  const [phoneContact1, setPhoneContact1] = useState('');
  const [phoneContact2, setPhoneContact2] = useState('');
  const [phoneContactSaving, setPhoneContactSaving] = useState(false);
  const [phoneContactError, setPhoneContactError] = useState('');
  const [phoneContactRemovingId, setPhoneContactRemovingId] = useState<string | null>(null);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [ratesModalOpen, setRatesModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [menuLegalModalTab, setMenuLegalModalTab] = useState<LegalDocTab | null>(null);
  const [cloudSyncModalOpen, setCloudSyncModalOpen] = useState(false);
  const [cloudUser, setCloudUser] = useState<FirebaseAuthUser | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudNotice, setCloudNotice] = useState('');
  const [cloudError, setCloudError] = useState('');
  const [menuUpdateStatus, setMenuUpdateStatus] = useState<'idle' | 'checking' | 'up-to-date'>('idle');
  const [menuQrModalOpen, setMenuQrModalOpen] = useState(false);
  const [qrContactModalOpen, setQrContactModalOpen] = useState(false);
  const [contactBlockConfirm, setContactBlockConfirm] = useState<{
    mode: 'block' | 'unblock';
    user: UserPublic;
  } | null>(null);
  const [contactBlockBusy, setContactBlockBusy] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [personalInviteCopied, setPersonalInviteCopied] = useState(false);
  const [linkApproveModal, setLinkApproveModal] = useState<{
    payload: string;
    busy: boolean;
    error: string;
    done: boolean;
  } | null>(null);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [incomingMessages, setIncomingMessages] = useState<MessageItem[]>([]);
  const [updatedMessages, setUpdatedMessages] = useState<MessageItem[]>([]);
  const [deletedMessageIds, setDeletedMessageIds] = useState<string[]>([]);
  const [reactionUpdates, setReactionUpdates] = useState<MessageReactionUpdate[]>([]);
  const [typingByChat, setTypingByChat] = useState<Record<string, string[]>>({});
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [chatFolder, setChatFolder] = useState<ChatFolder>('all');
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [pinLocked, setPinLocked] = useState(false);
  const [starredModalOpen, setStarredModalOpen] = useState(false);
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [discoverModalOpen, setDiscoverModalOpen] = useState(false);
  const [birthdaysModalOpen, setBirthdaysModalOpen] = useState(false);
  const [birthdayComposerTarget, setBirthdayComposerTarget] = useState<UserPublic | null>(null);
  const [selfBirthdayModalOpen, setSelfBirthdayModalOpen] = useState(false);
  const [birthdayBannerDismissed, setBirthdayBannerDismissed] = useState(false);
  const [localContactBirthdays, setLocalContactBirthdays] = useState<Record<string, string>>({});
  const [swipeOpenKey, setSwipeOpenKey] = useState<string | null>(null);
  useEffect(() => {
    setSwipeOpenKey(null);
  }, [activeTab, chatFolder]);
  const [lockedUnlockedInSession, setLockedUnlockedInSession] = useState(false);
  const [lockedFolderPinPrompt, setLockedFolderPinPrompt] = useState<'unlock' | 'setup' | null>(null);
  const [pendingLockedChatOpen, setPendingLockedChatOpen] = useState<{
    chatId: string;
    messageId?: string;
  } | null>(null);
  const [activeGroupCall, setActiveGroupCall] = useState<ActiveGroupCallSession | null>(null);
  const [groupCallStatesByChatId, setGroupCallStatesByChatId] = useState<
    Record<string, GroupCallState>
  >({});
  const [incomingGroupCallBanner, setIncomingGroupCallBanner] = useState<{
    chatId: string;
    chatTitle: string;
    mediaType: CallMediaType;
    caller: UserPublic;
  } | null>(null);

  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [notifModalLoading, setNotifModalLoading] = useState(false);
  const [inAppNotifToast, setInAppNotifToast] = useState<{
    id: string;
    chatId: string;
    title: string;
    body: string;
    avatarName: string;
    avatarUrl?: string;
    avatarColor?: string;
  } | null>(null);
  const inAppToastTimerRef = useRef<number | null>(null);
  const [legalPageTab, setLegalPageTab] = useState<LegalDocTab | null>(getInitialLegalRoute);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const { isStandalone, isIOS, isAndroid, canInstallNative, showIosGuide, promptInstall } =
    usePWAInstall();
  const handleDownloadAppClick = useCallback(async () => {
    if (canInstallNative) {
      const accepted = await promptInstall();
      if (accepted) return;
    }
    setInstallModalOpen(true);
  }, [canInstallNative, promptInstall]);
  const { isOnline, justCameOnline } = useOnlineStatus();
  const [pwaUpdateAvailable, setPwaUpdateAvailable] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const typingExpiryTimersRef = useRef<Map<string, number>>(new Map());
  const activeChatIdRef = useRef<string | null>(null);
  const activeTabRef = useRef<NavTab>('chats');
  const chatFolderRef = useRef<ChatFolder>('all');
  const isHandlingPopStateRef = useRef(false);
  const prevNavKeyRef = useRef('chats:all:');
  const activeCallRef = useRef<ActiveCallSession | null>(null);
  const activeGroupCallRef = useRef<ActiveGroupCallSession | null>(null);
  const chatsRef = useRef<ChatSummary[]>([]);
  const currentUserRef = useRef<SelfUser | null>(null);
  const justAuthenticatedRef = useRef(false);
  const contactSearchRef = useRef('');
  const contactsLoadedRef = useRef(false);
  const callSignalHandlerRef = useRef<((ev: CallSignalEvent) => void) | null>(null);
  const groupSignalHandlerRef = useRef<((ev: CallSignalEvent) => void) | null>(null);
  const pendingDeepLinkRef = useRef<{
    chatId: string;
    callAction?: string;
    callId?: string;
  } | null>(null);
  const pendingJoinCodeRef = useRef<string | null>(null);
  const pendingProfileUsernameRef = useRef<string | null>(null);
  const pendingLinkChallengeRef = useRef<string | null>(null);
  const autoAcceptCallIdRef = useRef<string | null>(null);

  const [joinModalState, setJoinModalState] = useState<{
    code: string;
    preview: InvitePreview | null;
    loading: boolean;
    joining: boolean;
    error: string;
  } | null>(null);
  const [profilePreviewModal, setProfilePreviewModal] = useState<{
    user: UserPublic;
    opening: boolean;
  } | null>(null);
  const [globalSearchResults, setGlobalSearchResults] = useState<GlobalSearchResult[]>([]);
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false);
  const [phoneSearchResults, setPhoneSearchResults] = useState<UserPublic[]>([]);
  const [phoneSearchLoading, setPhoneSearchLoading] = useState(false);
  const [phoneSearchChecked, setPhoneSearchChecked] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [longPressMenu, setLongPressMenu] = useState<
    | { kind: 'chat'; chat: ChatSummary }
    | { kind: 'contact'; contact: UserPublic }
    | null
  >(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const actionToastTimerRef = useRef<number | null>(null);
  const [jumpToMessageId, setJumpToMessageId] = useState<string | null>(null);
  const [queuedMessages, setQueuedMessages] = useState<QueuedOutgoingMessage[]>([]);
  const flushingOutboxRef = useRef(false);

  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    activeGroupCallRef.current = activeGroupCall;
  }, [activeGroupCall]);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  useEffect(() => {
    currentUserRef.current = currentUser;
    if (currentUser) {
      setCachedUser(currentUser);
    }
  }, [currentUser]);

  useEffect(() => {
    contactSearchRef.current = contactSearch;
  }, [contactSearch]);

  // Apply saved App Icon theme & unlock Web Audio on first gesture
  useEffect(() => {
    applyAppIconToDocument(getSavedAppIconVariant());
    initAudioUnlock();
  }, []);

  useEffect(() => {
    const unsub = subscribeCloudAuth((fbUser) => {
      setCloudUser(fbUser);
    });
    return () => unsub();
  }, []);

  // Restore existing session on app startup / refresh without requiring re-login
  useEffect(() => {
    let cancelled = false;
    void restoreSession()
      .then((session) => {
        if (cancelled || !session) return;
        setCurrentUser(session.user);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setAuthBooting(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showInAppToast = useCallback(
    (toast: {
      id: string;
      chatId: string;
      title: string;
      body: string;
      avatarName: string;
      avatarUrl?: string;
      avatarColor?: string;
    }) => {
      if (inAppToastTimerRef.current) {
        window.clearTimeout(inAppToastTimerRef.current);
      }
      setInAppNotifToast(toast);
      inAppToastTimerRef.current = window.setTimeout(() => {
        setInAppNotifToast(null);
      }, 4500);
    },
    [],
  );

  useEffect(() => {
    const onOpenChat = (ev: Event) => {
      const chatId = (ev as CustomEvent<{ chatId?: string }>).detail?.chatId;
      if (chatId && currentUserRef.current) {
        setActiveTab('chats');
        setActiveChatId(chatId);
      }
    };
    const onTestNotif = (ev: Event) => {
      const detail = (ev as CustomEvent<{ title?: string; body?: string }>).detail;
      const user = currentUserRef.current;
      showInAppToast({
        id: `test-${Date.now()}`,
        chatId: chatsRef.current[0]?.id || '',
        title: detail?.title || t.appName,
        body: detail?.body || t.testNotificationSentNotice,
        avatarName: user?.displayName || t.appName,
        avatarUrl: user?.avatarUrl,
        avatarColor: user?.avatarColor,
      });
    };
    window.addEventListener('tajchat:open-chat', onOpenChat);
    window.addEventListener('tajchat:test-notification', onTestNotif);
    return () => {
      window.removeEventListener('tajchat:open-chat', onOpenChat);
      window.removeEventListener('tajchat:test-notification', onTestNotif);
    };
  }, [showInAppToast, t.appName, t.testNotificationSentNotice]);

  // Register Service Worker & read initial deep-link query params
  useEffect(() => {
    const hasSwSupport = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    const hadInitialController = Boolean(hasSwSupport && navigator.serviceWorker.controller);

    let reloadTriggered = false;
    const triggerSafeReload = () => {
      if (reloadTriggered) return;
      try {
        const lastReload = Number(window.sessionStorage.getItem('tajchat_sw_reload_ts') || '0');
        if (Date.now() - lastReload < 10_000) return;
        window.sessionStorage.setItem('tajchat_sw_reload_ts', String(Date.now()));
      } catch {
        // Ignore sessionStorage error
      }
      reloadTriggered = true;
      window.location.reload();
    };

    const updateSw = registerSW({
      immediate: true,
      onNeedRefresh() {
        setPwaUpdateAvailable(true);
        void updateSw(true);
      },
      onRegisteredSW(_swUrl, registration) {
        swRegistrationRef.current = registration ?? null;
        if (registration?.waiting) {
          setPwaUpdateAvailable(true);
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      },
    });
    updateSwRef.current = updateSw;

    const onControllerChange = () => {
      if (hadInitialController) {
        setPwaUpdateAvailable(true);
        triggerSafeReload();
      }
    };
    if (hasSwSupport) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }

    const triggerSilentUpdateCheck = () => {
      const reg = swRegistrationRef.current;
      if (!reg) return;
      void reg
        .update()
        .then(() => {
          if (reg.waiting) setPwaUpdateAvailable(true);
        })
        .catch(() => {});
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerSilentUpdateCheck();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const updateTimer = window.setInterval(triggerSilentUpdateCheck, 5 * 60 * 1000);

    try {
      const params = new URLSearchParams(window.location.search);
      const chatId = params.get('chatId');
      const callAction = params.get('callAction') || undefined;
      const callId = params.get('callId') || undefined;
      const joinCode = params.get('join')?.trim();
      const profileUsername = params.get('u')?.trim();
      const linkChallenge = params.get('link')?.trim();
      if (chatId) {
        pendingDeepLinkRef.current = { chatId, callAction, callId };
        if (callAction === 'accept' && callId) {
          autoAcceptCallIdRef.current = callId;
        }
      }
      if (joinCode) {
        pendingJoinCodeRef.current = joinCode;
      }
      if (profileUsername) {
        pendingProfileUsernameRef.current = profileUsername;
      }
      if (linkChallenge) {
        pendingLinkChallengeRef.current = linkChallenge;
      }
      if (chatId || joinCode || profileUsername || linkChallenge) {
        window.history.replaceState({}, '', window.location.pathname || '/');
      }
    } catch {
      // Ignore invalid URL search
    }
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(updateTimer);
      if (hasSwSupport) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
    };
  }, []);

  // Listen to Service Worker postMessage events (open chat / accept call / decline call)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type?: string; chatId?: string; callAction?: string; callId?: string }
        | undefined;
      if (!data) return;

      if (data.type === 'TAJCHAT_OPEN_CHAT') {
        if (data.callAction === 'accept' && data.callId) {
          autoAcceptCallIdRef.current = data.callId;
          if (
            activeCallRef.current &&
            activeCallRef.current.callId === data.callId &&
            activeCallRef.current.phase === 'ringing'
          ) {
            setActiveCall((prev) => (prev ? { ...prev, autoAccept: true } : prev));
          }
        }
        if (data.chatId) {
          if (currentUserRef.current) {
            setActiveTab('chats');
            setActiveChatId(data.chatId);
          } else {
            pendingDeepLinkRef.current = {
              chatId: data.chatId,
              callAction: data.callAction,
              callId: data.callId,
            };
          }
        }
      } else if (data.type === 'TAJCHAT_CALL_DECLINE' && data.callId) {
        if (activeCallRef.current?.callId === data.callId) {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'call:reject', payload: { callId: data.callId } }));
          }
          setActiveCall(null);
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'tj' ? 'tg' : lang === 'zh' ? 'zh-CN' : lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    document.documentElement.lang = nextLang === 'tj' ? 'tg' : nextLang === 'zh' ? 'zh-CN' : nextLang;
    try {
      window.localStorage.setItem('tajchat_lang', nextLang);
    } catch {
      // Ignore storage errors
    }
    if (currentUserRef.current) {
      void updateMyProfile({ preferredLang: nextLang }).catch(() => {});
      void syncPushLanguageIfSubscribed(nextLang);
    }
  }, []);

  const handleChangeTheme = useCallback((nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    document.documentElement.classList.toggle('light', nextTheme === 'light');
    try {
      window.localStorage.setItem('tajchat_theme', nextTheme);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleApplyCloudSettings = useCallback(
    async (settings: UserCloudSettings) => {
      handleChangeLang(settings.preferredLang);
      handleChangeTheme(settings.themeMode);
      saveAppIconVariant(settings.appIconVariant);
      applyAppIconToDocument(settings.appIconVariant);
      if (currentUserRef.current) {
        const res = await updateMyProfile({
          preferredLang: settings.preferredLang,
          appearanceSettings: {
            wallpaper: settings.wallpaper,
            fontSize: settings.fontSize,
            showContactPhotoWatermark: settings.showContactPhotoWatermark,
            appIconVariant: settings.appIconVariant,
          },
        });
        setCurrentUser(res.user);
      }
    },
    [handleChangeLang, handleChangeTheme],
  );

  const loadChats = useCallback(async () => {
    try {
      const res = await fetchChats();
      setChats(res.chats);
    } catch {
      // Ignore transient error
    }
  }, []);

  const loadCalls = useCallback(async () => {
    setCallsLoading(true);
    try {
      const res = await fetchCalls();
      setCalls(res.calls);
    } catch {
      // Ignore transient error
    } finally {
      setCallsLoading(false);
    }
  }, []);

  const loadContacts = useCallback(async (query: string, silent = false) => {
    const showLoader = !silent && !contactsLoadedRef.current;
    if (showLoader) {
      setContactsLoading(true);
    } else if (silent) {
      setContactsRefreshing(true);
    }
    try {
      const res = await searchUsers(query);
      contactsLoadedRef.current = true;
      setContacts(res.users);
      if (!query.trim()) {
        setAllDirectoryUsers(res.users);
      }
    } catch {
      if (!silent && !contactsLoadedRef.current) {
        setContacts([]);
      }
    } finally {
      setContactsLoading(false);
      setContactsRefreshing(false);
    }
  }, []);

  const loadStories = useCallback(async () => {
    try {
      const res = await fetchStories();
      setStories(res.stories);
    } catch {
      // Ignore transient error
    }
  }, []);

  const handleCurrentUserUpdated = useCallback((updated: SelfUser) => {
    setCurrentUser(updated);
    setChats((prev) =>
      prev.map((c) => ({
        ...c,
        participants: c.participants.map((p) =>
          p.id === updated.id
            ? {
                ...p,
                displayName: updated.displayName,
                bio: updated.bio,
                birthday: updated.birthday,
                avatarUrl: updated.avatarUrl,
                avatarColor: updated.avatarColor,
              }
            : p,
        ),
      })),
    );
  }, []);

  useEffect(() => {
    if (!currentUser?.id) {
      setLocalContactBirthdays({});
      return;
    }
    setLocalContactBirthdays(loadLocalContactBirthdays(currentUser.id));
  }, [currentUser?.id]);

  const birthdayContacts = useMemo(() => {
    if (!currentUser) return [];
    const byId = new Map<string, UserPublic>();
    for (const u of contacts) {
      if (u.id !== currentUser.id) byId.set(u.id, u);
    }
    for (const u of allDirectoryUsers) {
      if (u.id !== currentUser.id && !byId.has(u.id)) byId.set(u.id, u);
    }
    return Array.from(byId.values());
  }, [contacts, allDirectoryUsers, currentUser]);

  const todayBirthdayEntries = useMemo(
    () => buildBirthdayEntries(birthdayContacts, localContactBirthdays).filter((e) => e.daysUntil === 0),
    [birthdayContacts, localContactBirthdays],
  );

  const isMyBirthdayToday = useMemo(() => {
    if (!currentUser?.birthday) return false;
    return getDaysUntilBirthday(currentUser.birthday) === 0;
  }, [currentUser?.birthday]);

  useEffect(() => {
    if (!currentUser?.id || !isMyBirthdayToday) {
      setSelfBirthdayModalOpen(false);
      return;
    }
    const year = new Date().getFullYear();
    const key = `tajchat_self_bday_wished_${currentUser.id}_${year}`;
    try {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, '1');
        setSelfBirthdayModalOpen(true);
      }
    } catch {
      setSelfBirthdayModalOpen(true);
    }
  }, [currentUser?.id, isMyBirthdayToday]);

  const handleSaveLocalBirthday = useCallback(
    (userId: string, date: string) => {
      if (!currentUser?.id) return;
      setLocalContactBirthdays((prev) => {
        const next = { ...prev, [userId]: date };
        saveLocalContactBirthdays(currentUser.id, next);
        return next;
      });
    },
    [currentUser?.id],
  );

  const handleRemoveLocalBirthday = useCallback(
    (userId: string) => {
      if (!currentUser?.id) return;
      setLocalContactBirthdays((prev) => {
        const next = { ...prev };
        delete next[userId];
        saveLocalContactBirthdays(currentUser.id, next);
        return next;
      });
    },
    [currentUser?.id],
  );

  const handleSendBirthdayGreeting = useCallback(
    async (targetUser: UserPublic, text: string, includeSticker: boolean) => {
      const chatRes = await createChat({
        type: 'direct',
        participantIds: [targetUser.id],
      });
      const chat = chatRes.chat;
      setChats((prev) => (prev.some((c) => c.id === chat.id) ? prev : [chat, ...prev]));

      let latestMsg: MessageItem | undefined;
      if (text.trim()) {
        const textRes = await sendMessage(chat.id, {
          type: 'text',
          text: text.trim(),
        });
        latestMsg = textRes.message;
        setIncomingMessages((prev) => [...prev.slice(-80), textRes.message]);
      }
      if (includeSticker) {
        const stickerRes = await sendMessage(chat.id, {
          type: 'sticker',
          stickerId: 'gif-party-boom',
        });
        latestMsg = stickerRes.message;
        setIncomingMessages((prev) => [...prev.slice(-80), stickerRes.message]);
      }
      if (latestMsg) {
        const finalMsg = latestMsg;
        setChats((prev) =>
          prev.map((c) =>
            c.id === chat.id
              ? { ...c, lastMessage: finalMsg, updatedAt: finalMsg.createdAt }
              : c,
          ),
        );
      }
      setActiveTab('chats');
      setActiveChatId(chat.id);
    },
    [],
  );

  // Load chats, calls, contacts, stories, sync icon & PIN lock after login
  useEffect(() => {
    if (!currentUser) return;
    loadChats();
    loadCalls();
    loadContacts('');
    loadStories();

    if (currentUser.appearanceSettings?.appIconVariant) {
      saveAppIconVariant(currentUser.appearanceSettings.appIconVariant);
    }
    if (justAuthenticatedRef.current) {
      justAuthenticatedRef.current = false;
      setPinLocked(false);
    } else {
      setPinLocked(hasSavedPin(currentUser.id));
    }

    // Open target chat if launched from a push notification
    if (pendingDeepLinkRef.current?.chatId) {
      const { chatId } = pendingDeepLinkRef.current;
      pendingDeepLinkRef.current = null;
      setActiveTab('chats');
      setActiveChatId(chatId);
    }

    // Handle QR/link invite (?join=code)
    if (pendingJoinCodeRef.current) {
      const code = pendingJoinCodeRef.current;
      pendingJoinCodeRef.current = null;
      setJoinModalState({
        code,
        preview: null,
        loading: true,
        joining: false,
        error: '',
      });
      void fetchInvitePreview(code)
        .then((res) => {
          if (res.preview.isMember) {
            setJoinModalState(null);
            setActiveTab('chats');
            setActiveChatId(res.preview.chatId);
          } else {
            setJoinModalState({
              code,
              preview: res.preview,
              loading: false,
              joining: false,
              error: '',
            });
          }
        })
        .catch(() => {
          setJoinModalState({
            code,
            preview: null,
            loading: false,
            joining: false,
            error: t.inviteInvalidNotice,
          });
        });
    }

    // Handle QR/link profile lookup (?u=username)
    if (pendingProfileUsernameRef.current) {
      const uname = pendingProfileUsernameRef.current;
      pendingProfileUsernameRef.current = null;
      void lookupUserByUsername(uname)
        .then((res) => {
          setProfilePreviewModal({ user: res.user, opening: false });
        })
        .catch(() => {
          // Ignore unknown profile link
        });
    }

    // Handle QR/link device approval (?link=challengeId:secret)
    if (pendingLinkChallengeRef.current) {
      const linkPayload = pendingLinkChallengeRef.current;
      pendingLinkChallengeRef.current = null;
      setLinkApproveModal({
        payload: linkPayload,
        busy: false,
        error: '',
        done: false,
      });
    }

    // Load offline outbox queue for this user
    try {
      const rawOutbox = window.localStorage.getItem(`tajchat_outbox_${currentUser.id}`);
      if (rawOutbox) {
        const parsed = JSON.parse(rawOutbox) as QueuedOutgoingMessage[];
        if (Array.isArray(parsed)) {
          setQueuedMessages(
            parsed.slice(0, 50).map((item) => ({
              ...item,
              status: item.status === 'sending' ? 'queued' : item.status,
            })),
          );
        }
      } else {
        setQueuedMessages([]);
      }
    } catch {
      setQueuedMessages([]);
    }

    // Sync user's selected UI language for server-side push localization
    if (currentUser.preferredLang !== lang) {
      void updateMyProfile({ preferredLang: lang }).catch(() => {});
    }

    // Check push permission without auto-calling requestPermission()
    if (isPushSupported()) {
      const perm = getNotificationPermission();
      if (perm === 'granted') {
        void ensurePushSubscription(lang, false);
      } else if (perm === 'default') {
        let dismissed = false;
        try {
          dismissed = window.localStorage.getItem('tajchat_notif_prompt_dismissed') === '1';
        } catch {
          dismissed = false;
        }
        if (!dismissed) {
          setNotifModalOpen(true);
        }
      }
    }
  }, [currentUser?.id, loadChats, loadCalls, loadContacts, loadStories]);

  // Fetch active group call state when opening a group chat
  useEffect(() => {
    if (!currentUser || !activeChatId) return;
    const chat = chats.find((c) => c.id === activeChatId);
    if (!chat || chat.type !== 'group') return;
    void fetchGroupCallState(chat.id)
      .then((res) => {
        setGroupCallStatesByChatId((prev) => ({ ...prev, [chat.id]: res.groupCall }));
      })
      .catch(() => {});
  }, [currentUser?.id, activeChatId]);

  // Search contacts dynamically without wiping existing contacts on contactIds updates
  useEffect(() => {
    if (!currentUser?.id || activeTab !== 'contacts') return;
    const handle = window.setTimeout(() => {
      void loadContacts(contactSearch, contactsLoadedRef.current);
    }, 180);
    return () => window.clearTimeout(handle);
  }, [contactSearch, activeTab, currentUser?.id, loadContacts]);

  // Search users inside Add Contact modal
  useEffect(() => {
    if (!currentUser?.id || !addContactOpen) return;
    let cancelled = false;
    setAddContactLoading(true);
    const handle = window.setTimeout(() => {
      void searchUsers(addContactQuery)
        .then((res) => {
          if (!cancelled) setAddContactResults(res.users);
        })
        .catch(() => {
          if (!cancelled) setAddContactResults([]);
        })
        .finally(() => {
          if (!cancelled) setAddContactLoading(false);
        });
    }, 160);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [addContactOpen, addContactQuery, currentUser?.id, directoryVersion]);

  // Report current open chat & visibility state over WS, and clear SW notifications for active chat
  const sendClientFocus = useCallback(() => {
    const visible = typeof document !== 'undefined' && document.visibilityState === 'visible';
    const viewingChatId = activeTabRef.current !== 'profile' ? activeChatIdRef.current : null;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'client:focus',
          payload: { activeChatId: viewingChatId, visible },
        }),
      );
      if (visible && viewingChatId) {
        wsRef.current.send(
          JSON.stringify({
            type: 'chat:mark_read',
            payload: { chatId: viewingChatId },
          }),
        );
      }
    }
    if (visible && viewingChatId) {
      clearChatNotificationsInSW(viewingChatId);
      setChats((prev) =>
        prev.map((c) => (c.id === viewingChatId && c.unreadCount > 0 ? { ...c, unreadCount: 0 } : c)),
      );
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    sendClientFocus();
    const onVisibility = () => sendClientFocus();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [currentUser?.id, activeChatId, activeTab, sendClientFocus]);

  // Automatic PIN lock after 5 minutes of inactivity (when PIN is configured & no active call)
  useEffect(() => {
    if (!currentUser || pinLocked) return;
    const userId = currentUser.id;
    const IDLE_LOCK_MS = 5 * 60 * 1000;
    let lastActivity = Date.now();

    const recordActivity = () => {
      lastActivity = Date.now();
    };

    const checkIdle = () => {
      if (!hasSavedPin(userId)) return;
      if (activeCallRef.current || activeGroupCallRef.current) {
        lastActivity = Date.now();
        return;
      }
      if (Date.now() - lastActivity >= IDLE_LOCK_MS) {
        setPinLocked(true);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkIdle();
      }
    };

    window.addEventListener('pointerdown', recordActivity, { passive: true });
    window.addEventListener('keydown', recordActivity, { passive: true });
    window.addEventListener('touchstart', recordActivity, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(checkIdle, 30_000);

    return () => {
      window.removeEventListener('pointerdown', recordActivity);
      window.removeEventListener('keydown', recordActivity);
      window.removeEventListener('touchstart', recordActivity);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, [currentUser?.id, pinLocked]);

  // Real-time WebSocket connection + auto-reconnect + session rotation sync
  useEffect(() => {
    if (!currentUser) return;
    if (!getAuthToken()) return;

    let stopped = false;

    function connectWs() {
      if (stopped) return;
      const activeToken = getAuthToken();
      if (!activeToken) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        const latestToken = getAuthToken();
        if (!latestToken) {
          ws.close(1008, 'Unauthorized');
          return;
        }
        ws.send(JSON.stringify({ type: 'auth', payload: { token: latestToken } }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as {
            type?: string;
            payload?: any;
          };

          if (data.type === 'connected') {
            loadChats();
            loadCalls();
            loadStories();
            sendClientFocus();
            return;
          }

          if (data.type === 'message:new' && data.payload?.message) {
            const msg = data.payload.message as MessageItem;
            const blockedIds = currentUserRef.current?.blockedUserIds || [];
            if (msg.senderId !== currentUser!.id && blockedIds.includes(msg.senderId)) {
              return;
            }
            const visible = document.visibilityState === 'visible';
            const isViewing =
              visible && activeTabRef.current !== 'profile' && activeChatIdRef.current === msg.chatId;
            const isMutedChat = (currentUserRef.current?.mutedChatIds || []).includes(msg.chatId);
            if (isViewing && msg.senderId !== currentUser!.id && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'chat:mark_read', payload: { chatId: msg.chatId } }));
              if (
                msg.type !== 'call' &&
                !isMutedChat &&
                currentUserRef.current?.notificationSettings?.messages !== false &&
                currentUserRef.current?.notificationSettings?.sound !== false
              ) {
                playIncomingMessageSound(undefined, true);
              }
            } else if (
              !isMutedChat &&
              msg.senderId !== currentUser!.id &&
              msg.type !== 'call' &&
              currentUserRef.current?.notificationSettings?.messages !== false
            ) {
              const soundAllowed = currentUserRef.current?.notificationSettings?.sound !== false;
              if (soundAllowed) {
                playIncomingMessageSound(undefined, false);
              }
              triggerVibration([35, 25, 50]);

              const targetChat = chatsRef.current.find((c) => c.id === msg.chatId);
              const senderUser = targetChat?.participants.find((p) => p.id === msg.senderId);
              const chatTitle =
                targetChat?.type === 'group' || targetChat?.type === 'channel'
                  ? targetChat.title || t.appName
                  : senderUser?.displayName || targetChat?.title || t.appName;
              const showText = currentUserRef.current?.notificationSettings?.showMessageText !== false;
              const rawPreview =
                msg.type === 'image'
                  ? `📷 ${t.replyPhotoLabel}`
                  : msg.type === 'voice'
                    ? `🎤 ${t.replyVoiceLabel}`
                    : msg.type === 'video_note'
                      ? `🎥 ${t.videoNoteMessage}`
                      : msg.type === 'file'
                        ? `📎 ${msg.fileName || t.replyFileLabel}`
                        : msg.type === 'location'
                          ? `📍 ${t.replyLocationLabel}`
                          : msg.type === 'sticker'
                            ? `✨ ${t.stickerMessageLabel}`
                            : msg.text || t.notifNewMessageFallback;
              const bodyPreview = showText ? rawPreview : t.notifNewMessageFallback;

              if (visible && getSoundPrefs().inAppBanners) {
                showInAppToast({
                  id: msg.id,
                  chatId: msg.chatId,
                  title:
                    targetChat?.type === 'group' && senderUser
                      ? `${chatTitle} · ${senderUser.displayName}`
                      : chatTitle,
                  body: bodyPreview,
                  avatarName: senderUser?.displayName || chatTitle,
                  avatarUrl: senderUser?.avatarUrl,
                  avatarColor: senderUser?.avatarColor || targetChat?.avatarColor,
                });
              } else if (!visible) {
                showLocalBrowserNotification({
                  title: chatTitle,
                  body:
                    targetChat?.type === 'group' && senderUser && showText
                      ? `${senderUser.displayName}: ${bodyPreview}`
                      : bodyPreview,
                  chatId: msg.chatId,
                  silent: !soundAllowed,
                });
              }
            }
            const senderTypingKey = `${msg.chatId}:${msg.senderId}`;
            const existingTypingTimer = typingExpiryTimersRef.current.get(senderTypingKey);
            if (existingTypingTimer) {
              window.clearTimeout(existingTypingTimer);
              typingExpiryTimersRef.current.delete(senderTypingKey);
            }
            setTypingByChat((prev) => {
              const current = prev[msg.chatId];
              if (!current || !current.includes(msg.senderId)) return prev;
              return { ...prev, [msg.chatId]: current.filter((id) => id !== msg.senderId) };
            });
            setIncomingMessages((prev) => [...prev.slice(-80), msg]);
            if (msg.type === 'call') {
              void loadCalls();
            }
            setChats((prev) => {
              const updated = prev.map((c) => {
                if (c.id !== msg.chatId) return c;
                const unreadCount =
                  msg.senderId !== currentUser!.id && !isViewing ? c.unreadCount + 1 : 0;
                return {
                  ...c,
                  lastMessage: msg,
                  updatedAt: msg.createdAt,
                  unreadCount,
                };
              });
              return [...updated].sort(
                (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
              );
            });
          } else if (data.type === 'message:updated' && data.payload?.message) {
            const msg = data.payload.message as MessageItem;
            setUpdatedMessages((prev) => [...prev.slice(-80), msg]);
            setChats((prev) =>
              prev.map((c) =>
                c.id === msg.chatId && c.lastMessage?.id === msg.id ? { ...c, lastMessage: msg } : c,
              ),
            );
          } else if (data.type === 'message:deleted' && data.payload?.messageId) {
            const { chatId, messageId } = data.payload as { chatId: string; messageId: string };
            setDeletedMessageIds((prev) => [...prev.slice(-50), messageId]);
            setChats((prev) =>
              prev.map((c) =>
                c.id === chatId && c.lastMessage?.id === messageId ? { ...c, lastMessage: null } : c,
              ),
            );
          } else if (data.type === 'message:reaction' && data.payload?.messageId) {
            const update = data.payload as MessageReactionUpdate;
            if (
              document.visibilityState === 'visible' &&
              activeChatIdRef.current === update.chatId &&
              currentUserRef.current?.notificationSettings?.sound !== false
            ) {
              playReactionSound();
            }
            setReactionUpdates((prev) => [...prev.slice(-80), update]);
            setChats((prev) =>
              prev.map((c) =>
                c.id === update.chatId && c.lastMessage?.id === update.messageId
                  ? { ...c, lastMessage: { ...c.lastMessage, reactions: update.reactions } }
                  : c,
              ),
            );
          } else if (data.type === 'chat:created' && data.payload?.chat) {
            const newChat = data.payload.chat as ChatSummary;
            setChats((prev) => {
              if (prev.some((c) => c.id === newChat.id)) return prev;
              return [newChat, ...prev];
            });
          } else if (data.type === 'chat:updated' && data.payload?.chat) {
            const updatedChat = data.payload.chat as ChatSummary;
            setChats((prev) =>
              prev.some((c) => c.id === updatedChat.id)
                ? prev.map((c) => (c.id === updatedChat.id ? updatedChat : c))
                : [updatedChat, ...prev],
            );
          } else if (data.type === 'chat:removed' && data.payload?.chatId) {
            const removedChatId = data.payload.chatId as string;
            setChats((prev) => prev.filter((c) => c.id !== removedChatId));
            setActiveChatId((prev) => (prev === removedChatId ? null : prev));
          } else if (data.type === 'presence:update' && data.payload?.userId) {
            const { userId, isOnline, lastSeenAt } = data.payload as {
              userId: string;
              isOnline: boolean;
              lastSeenAt: string;
            };
            setChats((prev) =>
              prev.map((c) => ({
                ...c,
                participants: c.participants.map((p) =>
                  p.id === userId ? { ...p, isOnline, lastSeenAt } : p,
                ),
              })),
            );
            setContacts((prev) =>
              prev.map((u) => (u.id === userId ? { ...u, isOnline, lastSeenAt } : u)),
            );
            if (!isOnline) {
              for (const [key, timerId] of typingExpiryTimersRef.current.entries()) {
                if (key.endsWith(`:${userId}`)) {
                  window.clearTimeout(timerId);
                  typingExpiryTimersRef.current.delete(key);
                }
              }
              setTypingByChat((prev) => {
                let changed = false;
                const next: Record<string, string[]> = {};
                for (const [cid, ids] of Object.entries(prev)) {
                  if (ids.includes(userId)) {
                    changed = true;
                    next[cid] = ids.filter((id) => id !== userId);
                  } else {
                    next[cid] = ids;
                  }
                }
                return changed ? next : prev;
              });
            }
            setCalls((prev) =>
              prev.map((call) =>
                call.peer?.id === userId
                  ? { ...call, peer: { ...call.peer, isOnline, lastSeenAt } }
                  : call,
              ),
            );
          } else if (data.type === 'typing' && data.payload?.chatId) {
            const { chatId, userId, isTyping } = data.payload as {
              chatId: string;
              userId: string;
              isTyping: boolean;
            };
            if ((currentUserRef.current?.blockedUserIds || []).includes(userId)) {
              return;
            }
            const timerKey = `${chatId}:${userId}`;
            const oldTimer = typingExpiryTimersRef.current.get(timerKey);
            if (oldTimer) {
              window.clearTimeout(oldTimer);
              typingExpiryTimersRef.current.delete(timerKey);
            }
            if (isTyping) {
              const expiryTimer = window.setTimeout(() => {
                typingExpiryTimersRef.current.delete(timerKey);
                setTypingByChat((prev) => {
                  const current = prev[chatId];
                  if (!current || !current.includes(userId)) return prev;
                  return { ...prev, [chatId]: current.filter((id) => id !== userId) };
                });
              }, 6000);
              typingExpiryTimersRef.current.set(timerKey, expiryTimer);
            }
            setTypingByChat((prev) => {
              const current = prev[chatId] || [];
              const next = isTyping
                ? current.includes(userId)
                  ? current
                  : [...current, userId]
                : current.filter((id) => id !== userId);
              return { ...prev, [chatId]: next };
            });
          } else if (data.type === 'chat:read' && data.payload?.chatId) {
            const { chatId, userId } = data.payload as { chatId: string; userId: string };
            setChats((prev) =>
              prev.map((c) => {
                if (c.id !== chatId || !c.lastMessage) return c;
                if (c.lastMessage.readBy.includes(userId)) return c;
                return {
                  ...c,
                  lastMessage: {
                    ...c.lastMessage,
                    readBy: [...c.lastMessage.readBy, userId],
                  },
                };
              }),
            );
          } else if (data.type === 'call:incoming' && data.payload?.callId) {
            const { callId, chatId, mediaType, caller } = data.payload as {
              callId: string;
              chatId: string;
              mediaType: CallMediaType;
              caller: UserPublic;
            };
            if ((currentUserRef.current?.blockedUserIds || []).includes(caller.id)) {
              return;
            }
            if (!activeCallRef.current) {
              const shouldAutoAccept = autoAcceptCallIdRef.current === callId;
              if (shouldAutoAccept) {
                autoAcceptCallIdRef.current = null;
              }
              setActiveCall({
                callId,
                chatId,
                peer: caller,
                mediaType,
                direction: 'incoming',
                phase: 'ringing',
                autoAccept: shouldAutoAccept,
              });
              if (currentUserRef.current?.notificationSettings?.calls !== false) {
                if (currentUserRef.current?.notificationSettings?.sound !== false) {
                  playIncomingCallChime();
                }
                triggerVibration([140, 80, 140]);
                if (document.visibilityState !== 'visible') {
                  showLocalBrowserNotification({
                    title: caller.displayName,
                    body: t.callIncoming,
                    chatId,
                    tag: `tajchat-call-${callId}`,
                  });
                }
              }
            }
          } else if (typeof data.type === 'string' && data.type.startsWith('call:')) {
            callSignalHandlerRef.current?.(data as CallSignalEvent);
          } else if (data.type === 'story:created' && data.payload?.story) {
            const created = data.payload.story as StoryItem;
            setStories((prev) =>
              prev.some((s) => s.id === created.id) ? prev : [created, ...prev],
            );
          } else if (data.type === 'story:deleted' && data.payload?.storyId) {
            const deletedId = data.payload.storyId as string;
            setStories((prev) => prev.filter((s) => s.id !== deletedId));
          } else if (data.type === 'group-call:state' && data.payload?.chatId) {
            const st = data.payload as GroupCallState;
            setGroupCallStatesByChatId((prev) => ({ ...prev, [st.chatId]: st }));
            if (!st.active) {
              setIncomingGroupCallBanner((prev) =>
                prev && prev.chatId === st.chatId ? null : prev,
              );
            }
            groupSignalHandlerRef.current?.(data as CallSignalEvent);
          } else if (data.type === 'group-call:incoming' && data.payload?.chatId) {
            const { chatId, mediaType, caller } = data.payload as {
              chatId: string;
              mediaType: CallMediaType;
              caller: UserPublic;
            };
            if ((currentUserRef.current?.blockedUserIds || []).includes(caller.id)) {
              return;
            }
            if (
              !activeCallRef.current &&
              activeGroupCallRef.current?.chatId !== chatId &&
              !(currentUserRef.current?.mutedChatIds || []).includes(chatId)
            ) {
              const targetChat = chatsRef.current.find((c) => c.id === chatId);
              const chatTitle = targetChat?.title || caller.displayName;
              setIncomingGroupCallBanner({ chatId, chatTitle, mediaType, caller });
              if (currentUserRef.current?.notificationSettings?.calls !== false) {
                if (currentUserRef.current?.notificationSettings?.sound !== false) {
                  playIncomingCallChime();
                }
                triggerVibration([140, 80, 140]);
                if (document.visibilityState !== 'visible') {
                  showLocalBrowserNotification({
                    title: chatTitle,
                    body: `${t.incomingGroupCall} · ${caller.displayName}`,
                    chatId,
                    tag: `tajchat-group-call-${chatId}`,
                  });
                }
              }
            }
          } else if (typeof data.type === 'string' && data.type.startsWith('group-call:')) {
            groupSignalHandlerRef.current?.(data as CallSignalEvent);
          } else if (data.type === 'directory:updated') {
            setDirectoryVersion((prev) => prev + 1);
            void loadChats();
            void loadCalls();
            void loadContacts(contactSearchRef.current, true);
            void searchUsers('')
              .then((res) => setAllDirectoryUsers(res.users))
              .catch(() => {});
          }
        } catch {
          // Ignore malformed WS packet
        }
      };

      ws.onclose = (closeEvent) => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        if (stopped) return;
        if (closeEvent.code === 4001 || closeEvent.code === 1008) {
          const tokenNow = getAuthToken();
          if (!tokenNow) {
            setCurrentUser(null);
            return;
          }
          void fetch('/api/auth/me', {
            credentials: 'include',
            cache: 'no-store',
            headers: { Authorization: `Bearer ${tokenNow}` },
          })
            .then((r) => {
              if (stopped) return;
              if (r.status === 401) {
                setAuthToken(null);
                setCurrentUser(null);
                return;
              }
              reconnectTimerRef.current = window.setTimeout(connectWs, 300);
            })
            .catch(() => {
              if (!stopped) {
                reconnectTimerRef.current = window.setTimeout(connectWs, 2000);
              }
            });
          return;
        }
        reconnectTimerRef.current = window.setTimeout(connectWs, 2000);
      };
    }

    const onTokenRotated = () => {
      if (stopped) return;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const prevWs = wsRef.current;
      wsRef.current = null;
      if (prevWs) {
        prevWs.onclose = null;
        prevWs.close();
      }
      connectWs();
    };

    const onSessionExpired = () => {
      if (stopped) return;
      stopped = true;
      setAuthToken(null);
      setPinLocked(false);
      setCurrentUser(null);
    };

    window.addEventListener('tajchat:token-rotated', onTokenRotated);
    window.addEventListener('tajchat:session-expired', onSessionExpired);
    connectWs();

    return () => {
      stopped = true;
      window.removeEventListener('tajchat:token-rotated', onTokenRotated);
      window.removeEventListener('tajchat:session-expired', onSessionExpired);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      for (const timerId of typingExpiryTimersRef.current.values()) {
        window.clearTimeout(timerId);
      }
      typingExpiryTimersRef.current.clear();
      setTypingByChat({});
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [currentUser?.id, loadChats, loadCalls, loadStories, sendClientFocus]);

  const emitTyping = useCallback((chatId: string, isTyping: boolean) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing', payload: { chatId, isTyping } }));
    }
  }, []);

  const sendWsMessage = useCallback((type: string, payload: unknown): boolean => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
      return true;
    }
    return false;
  }, []);

  const registerCallSignalHandler = useCallback(
    (handler: ((ev: CallSignalEvent) => void) | null) => {
      callSignalHandlerRef.current = handler;
    },
    [],
  );

  const registerGroupSignalHandler = useCallback(
    (handler: ((ev: CallSignalEvent) => void) | null) => {
      groupSignalHandlerRef.current = handler;
    },
    [],
  );

  const handleStartCall = useCallback((chatId: string, peer: UserPublic, mediaType: CallMediaType) => {
    if (activeCallRef.current) return;
    if ((currentUserRef.current?.blockedUserIds || []).includes(peer.id)) return;
    const callId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `call-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    setActiveCall({
      callId,
      chatId,
      peer,
      mediaType,
      direction: 'outgoing',
      phase: 'ringing',
    });
  }, []);

  const handleStartGroupCall = useCallback((chatId: string, mediaType: CallMediaType) => {
    const target = chatsRef.current.find((c) => c.id === chatId);
    if (!target || target.type !== 'group') return;
    setIncomingGroupCallBanner(null);
    setActiveGroupCall({
      chatId: target.id,
      chatTitle: target.title || t.groupChatMode,
      mediaType,
      participants: target.participants,
    });
  }, [t.groupChatMode]);

  const handleMessagesLoaded = useCallback((chatId: string) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c)));
  }, []);

  async function handleStartContactChat(contact: UserPublic) {
    try {
      const res = await createChat({ type: 'direct', participantIds: [contact.id] });
      setChats((prev) => (prev.some((c) => c.id === res.chat.id) ? prev : [res.chat, ...prev]));
      setActiveChatId(res.chat.id);
      setActiveTab('chats');
    } catch {
      // Ignore error
    }
  }

  async function handleToggleSavedContact(contactId: string, contactObj?: UserPublic) {
    if (!currentUser || contactSavingId) return;
    const isSaved = (currentUser.contactIds || []).includes(contactId);
    setContactSavingId(contactId);
    try {
      const res = isSaved
        ? await removeUserContact(contactId)
        : await addUserContact(contactId);
      setCurrentUser(res.user);
      if (contactObj) {
        setAllDirectoryUsers((prev) =>
          prev.some((u) => u.id === contactObj.id)
            ? prev.map((u) => (u.id === contactObj.id ? contactObj : u))
            : [contactObj, ...prev],
        );
        if (!contactSearchRef.current.trim()) {
          setContacts((prev) =>
            prev.some((u) => u.id === contactObj.id)
              ? prev.map((u) => (u.id === contactObj.id ? contactObj : u))
              : [contactObj, ...prev],
          );
        }
      }
    } catch {
      // Ignore error
    } finally {
      setContactSavingId(null);
    }
  }

  async function handleSavePhoneContact(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || phoneContactSaving) return;
    setPhoneContactError('');
    const cleanName = phoneContactName.trim();
    if (cleanName.length < 1 || cleanName.length > 60) {
      setPhoneContactError(t.errors.INVALID_DISPLAY_NAME);
      return;
    }
    const p1 = normalizePhone(phoneContact1);
    if (!p1) {
      setPhoneContactError(t.errors.INVALID_PHONE);
      return;
    }
    const p2Trimmed = phoneContact2.trim();
    const p2 = p2Trimmed ? normalizePhone(p2Trimmed) : null;
    if (p2Trimmed && !p2) {
      setPhoneContactError(t.errors.INVALID_PHONE);
      return;
    }
    setPhoneContactSaving(true);
    try {
      const res = await addSavedPhoneContact({
        name: cleanName,
        phone1: p1,
        ...(p2 && p2 !== p1 ? { phone2: p2 } : {}),
      });
      setCurrentUser(res.user);
      setPhoneContactName('');
      setPhoneContact1('');
      setPhoneContact2('');
      setPhoneContactError('');
      setAddContactOpen(false);
      void loadContacts(contactSearch, true);
    } catch (err) {
      if (err instanceof ApiError) {
        setPhoneContactError((t.errors as Record<string, string>)[err.code] || t.errors.GENERIC);
      } else {
        setPhoneContactError(t.errors.NETWORK_ERROR);
      }
    } finally {
      setPhoneContactSaving(false);
    }
  }

  async function handleRemovePhoneContact(entryId: string) {
    if (!currentUser || phoneContactRemovingId) return;
    setPhoneContactRemovingId(entryId);
    try {
      const res = await removeSavedPhoneContact(entryId);
      setCurrentUser(res.user);
    } catch {
      // Ignore error
    } finally {
      setPhoneContactRemovingId(null);
    }
  }

  const handleHideChat = useCallback(async (chatId: string) => {
    const res = await hideChat(chatId);
    setCurrentUser(res.user);
    setActiveChatId((prev) => (prev === chatId ? null : prev));
  }, []);

  const handleUnhideChat = useCallback(async (chatId: string) => {
    const res = await unhideChat(chatId);
    setCurrentUser(res.user);
  }, []);

  const handleTogglePinChat = useCallback(async (chatId: string) => {
    const isPinned = (currentUserRef.current?.pinnedChatIds || []).includes(chatId);
    try {
      const res = isPinned ? await unpinChat(chatId) : await pinChat(chatId);
      setCurrentUser(res.user);
    } catch {
      // Ignore transient error
    }
  }, []);

  const handleToggleMuteChat = useCallback(async (chatId: string) => {
    const isMuted = (currentUserRef.current?.mutedChatIds || []).includes(chatId);
    try {
      const res = isMuted ? await unmuteChat(chatId) : await muteChat(chatId);
      setCurrentUser(res.user);
    } catch {
      // Ignore transient error
    }
  }, []);

  const handleToggleLockChat = useCallback(async (chatId: string) => {
    const currentlyLocked = (currentUserRef.current?.lockedChatIds || []).includes(chatId);
    const res = currentlyLocked ? await unlockChat(chatId) : await lockChat(chatId);
    setCurrentUser(res.user);
    if (!currentlyLocked) {
      setLockedUnlockedInSession(false);
      setActiveChatId((prev) => (prev === chatId ? null : prev));
      setChatFolder((prev) => (prev === 'locked' ? 'all' : prev));
    }
  }, []);

  const handleUpdateDisappearingTimer = useCallback(
    async (chatId: string, sec: 0 | 86400 | 604800) => {
      const res = await setChatDisappearingTimer(chatId, sec);
      setChats((prev) => prev.map((c) => (c.id === res.chat.id ? res.chat : c)));
    },
    [],
  );

  const handleBlockContact = useCallback(async (userId: string) => {
    const res = await blockContact(userId);
    setCurrentUser(res.user);
    setTypingByChat((prev) => {
      const next: Record<string, string[]> = {};
      for (const [cid, uids] of Object.entries(prev)) {
        next[cid] = uids.filter((id) => id !== userId);
      }
      return next;
    });
    setChats((prev) =>
      prev.map((c) =>
        c.type === 'direct' && c.participants.some((p) => p.id === userId)
          ? { ...c, unreadCount: 0 }
          : c,
      ),
    );
    if (activeCallRef.current?.peer?.id === userId) {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: 'call:hangup', payload: { callId: activeCallRef.current.callId } }),
        );
      }
      setActiveCall(null);
    }
  }, []);

  const handleUnblockContact = useCallback(
    async (userId: string) => {
      const res = await unblockContact(userId);
      setCurrentUser(res.user);
      void loadChats();
    },
    [loadChats],
  );

  async function handleInviteToTajChat() {
    const origin = getPublicShareOrigin();
    const personalUrl =
      currentUser?.username && origin
        ? `${origin}/?u=${encodeURIComponent(currentUser.username)}`
        : origin;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t.appName,
          text: t.inviteShareText,
          url: personalUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    setInviteCopied(false);
    setPersonalInviteCopied(false);
    setInviteModalOpen(true);
  }

  async function handleCopyInvite() {
    const shareUrl = getPublicShareOrigin();
    const fullText = `${t.inviteShareText} ${shareUrl}`.trim();
    try {
      await navigator.clipboard.writeText(fullText);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function handleLogout() {
    if (activeCallRef.current) {
      sendWsMessage('call:hangup', { callId: activeCallRef.current.callId });
      setActiveCall(null);
    }
    try {
      const sub = await getActivePushSubscription();
      if (sub) {
        await unsubscribePushOnServer(sub.endpoint);
      }
    } catch {
      // Ignore cleanup errors during logout
    }
    await logoutUser();
    void syncAppBadge(0);
    setNotifModalOpen(false);
    setPinLocked(false);
    setLockedUnlockedInSession(false);
    setLockedFolderPinPrompt(null);
    setPendingLockedChatOpen(null);
    setStarredModalOpen(false);
    setBroadcastModalOpen(false);
    setDiscoverModalOpen(false);
    setChatFolder('all');
    setActiveGroupCall(null);
    setGroupCallStatesByChatId({});
    setIncomingGroupCallBanner(null);
    setStories([]);
    if (currentUserRef.current) {
      try {
        window.localStorage.removeItem(`tajchat_outbox_${currentUserRef.current.id}`);
      } catch {
        // Ignore storage error
      }
    }
    setQueuedMessages([]);
    setGlobalSearchResults([]);
    setJumpToMessageId(null);
    setJoinModalState(null);
    setProfilePreviewModal(null);
    setCurrentUser(null);
    setPhoneBannerDismissed(false);
    setIosBannerDismissed(false);
    setChats([]);
    setCalls([]);
    setContacts([]);
    setAllDirectoryUsers([]);
    setContactSearch('');
    setAddContactOpen(false);
    setAddContactResults([]);
    setQrContactModalOpen(false);
    contactsLoadedRef.current = false;
    setActiveChatId(null);
    setIncomingMessages([]);
    setUpdatedMessages([]);
    setDeletedMessageIds([]);
    setReactionUpdates([]);
  }

  async function handleEnableNotifFromModal() {
    setNotifModalLoading(true);
    try {
      await ensurePushSubscription(lang, true);
      try {
        window.localStorage.setItem('tajchat_notif_prompt_dismissed', '1');
      } catch {
        // Ignore storage errors
      }
      setNotifModalOpen(false);
    } finally {
      setNotifModalLoading(false);
    }
  }

  function handleDismissNotifModal() {
    try {
      window.localStorage.setItem('tajchat_notif_prompt_dismissed', '1');
    } catch {
      // Ignore storage errors
    }
    setNotifModalOpen(false);
  }

  const handleCheckForUpdate = useCallback(async (): Promise<boolean> => {
    try {
      const reg =
        swRegistrationRef.current ||
        (typeof navigator !== 'undefined' && 'serviceWorker' in navigator
          ? await navigator.serviceWorker.getRegistration()
          : undefined);
      if (reg) {
        swRegistrationRef.current = reg;
        if (reg.waiting) {
          setPwaUpdateAvailable(true);
          return true;
        }
        await reg.update();
        if (reg.waiting) {
          setPwaUpdateAvailable(true);
          return true;
        }
        const installing = reg.installing;
        if (installing) {
          const found = await new Promise<boolean>((resolve) => {
            const timeout = window.setTimeout(() => resolve(Boolean(reg.waiting)), 3500);
            const onStateChange = () => {
              if (
                installing.state === 'installed' ||
                installing.state === 'activating' ||
                installing.state === 'activated' ||
                reg.waiting
              ) {
                window.clearTimeout(timeout);
                installing.removeEventListener('statechange', onStateChange);
                resolve(true);
              } else if (installing.state === 'redundant') {
                window.clearTimeout(timeout);
                installing.removeEventListener('statechange', onStateChange);
                resolve(false);
              }
            };
            installing.addEventListener('statechange', onStateChange);
          });
          if (found) {
            setPwaUpdateAvailable(true);
            return true;
          }
        }
      }
    } catch {
      // Ignore SW check error
    }
    return false;
  }, []);

  const handleApplyAppUpdate = useCallback(async (): Promise<void> => {
    try {
      const reg =
        swRegistrationRef.current ||
        (typeof navigator !== 'undefined' && 'serviceWorker' in navigator
          ? await navigator.serviceWorker.getRegistration()
          : undefined);
      if (reg) {
        swRegistrationRef.current = reg;
        await reg.update().catch(() => {});
        const waiting = reg.waiting;
        if (waiting) {
          let reloaded = false;
          const onControllerChange = () => {
            if (reloaded) return;
            reloaded = true;
            window.location.reload();
          };
          navigator.serviceWorker.addEventListener('controllerchange', onControllerChange, {
            once: true,
          });
          waiting.postMessage({ type: 'SKIP_WAITING' });
          window.setTimeout(() => {
            if (!reloaded) {
              reloaded = true;
              window.location.reload();
            }
          }, 500);
          return;
        }
      }
      if (updateSwRef.current && pwaUpdateAvailable) {
        await updateSwRef.current(true);
        return;
      }
      if (typeof window !== 'undefined' && 'caches' in window) {
        const cacheKeys = await window.caches.keys();
        await Promise.all(cacheKeys.map((key) => window.caches.delete(key)));
      }
    } catch {
      // Ignore cache/SW errors and fall back to reload
    }
    window.location.reload();
  }, [pwaUpdateAvailable]);

  const hiddenChatIdSet = useMemo(
    () => new Set(currentUser?.hiddenChatIds || []),
    [currentUser?.hiddenChatIds],
  );

  const lockedChatIdSet = useMemo(
    () => new Set(currentUser?.lockedChatIds || []),
    [currentUser?.lockedChatIds],
  );

  const pinnedChatIds = currentUser?.pinnedChatIds || [];
  const pinnedChatIdSet = useMemo(() => new Set(pinnedChatIds), [pinnedChatIds]);

  const mutedChatIds = currentUser?.mutedChatIds || [];
  const mutedChatIdSet = useMemo(() => new Set(mutedChatIds), [mutedChatIds]);

  const visibleChats = useMemo(() => {
    const visible = chats.filter((c) => !hiddenChatIdSet.has(c.id) && !lockedChatIdSet.has(c.id));
    return [...visible].sort((a, b) => {
      const aIdx = pinnedChatIds.indexOf(a.id);
      const bIdx = pinnedChatIds.indexOf(b.id);
      const aPinned = aIdx !== -1;
      const bPinned = bIdx !== -1;
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      if (aPinned && bPinned) return aIdx - bIdx;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [chats, hiddenChatIdSet, lockedChatIdSet, pinnedChatIds]);

  const showActionToast = useCallback((text: string) => {
    setActionToast(text);
    if (actionToastTimerRef.current !== null) {
      window.clearTimeout(actionToastTimerRef.current);
    }
    actionToastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
      actionToastTimerRef.current = null;
    }, 2200);
  }, []);

  const handleShareForwardPayload = useCallback(
    async (title: string, text: string, url?: string) => {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text, url } : { title, text });
          return;
        } catch {
          // User canceled or share unsupported; fall back to clipboard
        }
      }
      const combined = url ? `${text}\n${url}`.trim() : text.trim();
      try {
        await navigator.clipboard.writeText(combined);
        showActionToast(t.chatActionCopied);
      } catch {
        // Ignore clipboard errors
      }
    },
    [showActionToast, t.chatActionCopied],
  );

  const handlePinContactToTop = useCallback(
    async (contact: UserPublic) => {
      const existing = chats.find(
        (c) => c.type === 'direct' && c.participants.some((p) => p.id === contact.id),
      );
      if (existing) {
        if (hiddenChatIdSet.has(existing.id)) {
          await handleUnhideChat(existing.id);
        }
        await handleTogglePinChat(existing.id);
        setActiveTab('chats');
        setChatFolder('all');
        return;
      }
      try {
        const res = await createChat({ type: 'direct', participantIds: [contact.id] });
        setChats((prev) => (prev.some((c) => c.id === res.chat.id) ? prev : [res.chat, ...prev]));
        const pinRes = await pinChat(res.chat.id);
        setCurrentUser(pinRes.user);
        setActiveTab('chats');
        setChatFolder('all');
      } catch {
        // Ignore transient error
      }
    },
    [chats, hiddenChatIdSet, handleUnhideChat, handleTogglePinChat],
  );

  const hiddenChats = useMemo(
    () =>
      [...chats.filter((c) => hiddenChatIdSet.has(c.id) && !lockedChatIdSet.has(c.id))].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [chats, hiddenChatIdSet, lockedChatIdSet],
  );

  const lockedChats = useMemo(
    () =>
      [...chats.filter((c) => lockedChatIdSet.has(c.id))].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [chats, lockedChatIdSet],
  );

  const folderCounts = useMemo(
    () => ({
      all: visibleChats.length,
      direct: visibleChats.filter((c) => c.type === 'direct').length,
      group: visibleChats.filter((c) => c.type === 'group' || c.type === 'channel').length,
      unread: visibleChats.filter((c) => c.unreadCount > 0).length,
      archive: hiddenChats.length,
      locked: lockedChats.length,
    }),
    [visibleChats, hiddenChats, lockedChats],
  );

  const chatSearchTrimmed = chatSearch.trim();
  const chatSearchIsPhone = useMemo(() => isPhoneSearchQuery(chatSearchTrimmed), [chatSearchTrimmed]);
  const chatSearchNormalizedPhone = useMemo(
    () => (chatSearchIsPhone ? normalizePhone(chatSearchTrimmed) : null),
    [chatSearchIsPhone, chatSearchTrimmed],
  );
  const chatSearchMatchesSelf = useMemo(() => {
    if (!currentUser || !chatSearchNormalizedPhone) return false;
    const ownPrimary = currentUser.phone ? normalizePhone(currentUser.phone) : null;
    const ownSecondary = currentUser.secondaryPhone
      ? normalizePhone(currentUser.secondaryPhone)
      : null;
    return ownPrimary === chatSearchNormalizedPhone || ownSecondary === chatSearchNormalizedPhone;
  }, [currentUser, chatSearchNormalizedPhone]);

  const filteredChats = useMemo(() => {
    const byFolder =
      chatFolder === 'locked'
        ? lockedUnlockedInSession
          ? lockedChats
          : []
        : chatFolder === 'archive'
          ? hiddenChats
          : visibleChats.filter((c) => {
              if (chatFolder === 'direct') return c.type === 'direct';
              if (chatFolder === 'group') return c.type === 'group' || c.type === 'channel';
              if (chatFolder === 'unread') return c.unreadCount > 0;
              return true;
            });
    const q = chatSearch.trim().toLowerCase();
    if (!q || !currentUser) return byFolder;
    const phoneHitIds = chatSearchIsPhone ? new Set(phoneSearchResults.map((u) => u.id)) : null;
    const queryDigits = chatSearchIsPhone ? chatSearchTrimmed.replace(/\D/g, '') : '';
    return byFolder.filter((c) => {
      const title = getChatDisplayTitle(c, currentUser.id, t).toLowerCase();
      const last = c.lastMessage?.text?.toLowerCase() || '';
      const preview = formatMessagePreview(c.lastMessage, t).toLowerCase();
      if (title.includes(q) || last.includes(q) || preview.includes(q)) return true;
      if (phoneHitIds && c.type === 'direct') {
        const peer = c.participants.find((p) => p.id !== currentUser.id);
        if (peer) {
          if (phoneHitIds.has(peer.id)) return true;
          if (queryDigits.length >= 6) {
            const phones = [peer.maskedPhone, ...(peer.maskedPhones || [])].filter(Boolean) as string[];
            if (phones.some((p) => p.replace(/\D/g, '').includes(queryDigits))) return true;
          }
        }
      }
      return false;
    });
  }, [
    visibleChats,
    hiddenChats,
    lockedChats,
    lockedUnlockedInSession,
    chatFolder,
    chatSearch,
    chatSearchTrimmed,
    chatSearchIsPhone,
    phoneSearchResults,
    currentUser,
    t,
  ]);

  const openChatSafely = useCallback(
    (chatId: string, jumpMessageId?: string) => {
      if (lockedChatIdSet.has(chatId) && !lockedUnlockedInSession) {
        setPendingLockedChatOpen({ chatId, messageId: jumpMessageId });
        const hasPin = currentUserRef.current ? hasSavedPin(currentUserRef.current.id) : false;
        setLockedFolderPinPrompt(hasPin ? 'unlock' : 'setup');
        return;
      }
      setActiveTab('chats');
      setActiveChatId(chatId);
      if (jumpMessageId) {
        setJumpToMessageId(jumpMessageId);
      }
    },
    [lockedChatIdSet, lockedUnlockedInSession],
  );

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId],
  );

  const blockedUserIdSet = useMemo(
    () => new Set(currentUser?.blockedUserIds || []),
    [currentUser?.blockedUserIds],
  );

  const totalUnread = useMemo(
    () =>
      visibleChats.reduce((acc, c) => {
        const isDirectBlocked =
          c.type === 'direct' &&
          c.participants.some((p) => p.id !== currentUser?.id && blockedUserIdSet.has(p.id));
        return isDirectBlocked ? acc : acc + c.unreadCount;
      }, 0),
    [visibleChats, currentUser?.id, blockedUserIdSet],
  );

  useEffect(() => {
    if (!currentUser) {
      void syncAppBadge(0);
      return;
    }
    void syncAppBadge(totalUnread);
  }, [currentUser?.id, totalUnread]);

  const handleAccountDeleted = useCallback(() => {
    if (currentUserRef.current) {
      try {
        window.localStorage.removeItem(`tajchat_outbox_${currentUserRef.current.id}`);
      } catch {
        // Ignore storage error
      }
    }
    setQueuedMessages([]);
    setGlobalSearchResults([]);
    setJumpToMessageId(null);
    setAuthToken(null);
    setPinLocked(false);
    setCurrentUser(null);
    setChats([]);
    setContacts([]);
    setCalls([]);
    setActiveChatId(null);
    setActiveCall(null);
    setActiveGroupCall(null);
  }, []);

  // Persist offline outbox queue locally per user (non-sensitive text drafts only)
  useEffect(() => {
    if (!currentUser?.id) return;
    try {
      const key = `tajchat_outbox_${currentUser.id}`;
      if (queuedMessages.length === 0) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(queuedMessages.slice(-50)));
      }
    } catch {
      // Ignore storage error
    }
  }, [currentUser?.id, queuedMessages]);

  const handleQueueOfflineMessage = useCallback(
    (payload: { chatId: string; text: string; replyTo?: MessageReplyRef }) => {
      const localId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `out_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const entry: QueuedOutgoingMessage = {
        localId,
        chatId: payload.chatId,
        type: 'text',
        text: payload.text,
        replyTo: payload.replyTo,
        createdAt: new Date().toISOString(),
        status: 'queued',
      };
      setQueuedMessages((prev) => [...prev.slice(-49), entry]);
    },
    [],
  );

  const handleRemoveQueuedMessage = useCallback((localId: string) => {
    setQueuedMessages((prev) => prev.filter((item) => item.localId !== localId));
  }, []);

  const flushQueuedMessages = useCallback(
    async (onlyLocalId?: string) => {
      if (!isOnline || !currentUserRef.current || flushingOutboxRef.current) return;
      flushingOutboxRef.current = true;
      try {
        const snapshot = queuedMessages.filter((q) =>
          onlyLocalId ? q.localId === onlyLocalId : q.status === 'queued',
        );
        for (const item of snapshot) {
          if (!navigator.onLine) break;
          setQueuedMessages((prev) =>
            prev.map((q) => (q.localId === item.localId ? { ...q, status: 'sending' } : q)),
          );
          try {
            const res = await sendMessage(item.chatId, {
              type: 'text',
              text: item.text,
              replyToMessageId: item.replyTo?.messageId,
            });
            setQueuedMessages((prev) => prev.filter((q) => q.localId !== item.localId));
            setIncomingMessages((prev) => [...prev.slice(-80), res.message]);
            setChats((prev) =>
              prev.map((c) =>
                c.id === item.chatId
                  ? { ...c, lastMessage: res.message, updatedAt: res.message.createdAt }
                  : c,
              ),
            );
          } catch (err) {
            const isNetErr =
              err instanceof Error && 'status' in err && (err as { status?: number }).status === 0;
            if (isNetErr) {
              setQueuedMessages((prev) =>
                prev.map((q) => (q.localId === item.localId ? { ...q, status: 'queued' } : q)),
              );
              break;
            }
            setQueuedMessages((prev) =>
              prev.map((q) => (q.localId === item.localId ? { ...q, status: 'failed' } : q)),
            );
          }
        }
      } finally {
        flushingOutboxRef.current = false;
      }
    },
    [isOnline, queuedMessages],
  );

  useEffect(() => {
    if (!isOnline || !currentUser?.id) return;
    if (!queuedMessages.some((q) => q.status === 'queued')) return;
    void flushQueuedMessages();
  }, [isOnline, currentUser?.id, queuedMessages, flushQueuedMessages]);

  // Debounced cross-chat global message search when query >= 2 chars
  useEffect(() => {
    if (!currentUser || !isOnline) {
      setGlobalSearchResults([]);
      setGlobalSearchLoading(false);
      return;
    }
    const q = chatSearch.trim();
    if (q.length < 2) {
      setGlobalSearchResults([]);
      setGlobalSearchLoading(false);
      return;
    }
    let cancelled = false;
    setGlobalSearchLoading(true);
    const timer = window.setTimeout(() => {
      void searchGlobalMessages(q, 25)
        .then((res) => {
          if (!cancelled) {
            setGlobalSearchResults(res.results || []);
          }
        })
        .catch(() => {
          if (!cancelled) setGlobalSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setGlobalSearchLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentUser?.id, isOnline, chatSearch]);

  // Debounced phone number lookup in chat search to check Taj Chat registration
  useEffect(() => {
    if (!currentUser || !isOnline || !chatSearchIsPhone) {
      setPhoneSearchResults([]);
      setPhoneSearchLoading(false);
      setPhoneSearchChecked(false);
      return;
    }
    const q = chatSearchTrimmed;
    let cancelled = false;
    setPhoneSearchLoading(true);
    setPhoneSearchChecked(false);
    const timer = window.setTimeout(() => {
      void searchUsers(q)
        .then((res) => {
          if (!cancelled) {
            setPhoneSearchResults(res.users || []);
            setPhoneSearchChecked(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPhoneSearchResults([]);
            setPhoneSearchChecked(false);
          }
        })
        .finally(() => {
          if (!cancelled) setPhoneSearchLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentUser?.id, isOnline, chatSearchIsPhone, chatSearchTrimmed]);

  const renderPhoneSearchCard = () => {
    if (!chatSearchIsPhone || !currentUser) return null;
    const displayPhone = chatSearchNormalizedPhone || chatSearchTrimmed;
    return (
      <div className="mb-2 rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-surface-2)]/80 p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--tc-text-subtle)] px-0.5">
          <Phone className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0" />
          <span className="truncate">{t.phoneSearchSectionTitle}</span>
        </div>

        {chatSearchMatchesSelf ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-2">
            <Avatar
              name={currentUser.displayName}
              imageUrl={currentUser.avatarUrl}
              color={currentUser.avatarColor}
              size="md"
              isOnline
            />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold text-[var(--tc-text)] truncate">
                {currentUser.displayName}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.phoneSearchYourNumber}</span>
              </div>
              <div className="text-[11px] font-mono-tabular text-[var(--tc-text-muted)] truncate">
                {displayPhone}
              </div>
            </div>
          </div>
        ) : phoneSearchLoading ? (
          <div className="px-2 py-2.5 text-xs text-[var(--tc-text-muted)]">...</div>
        ) : phoneSearchResults.length > 0 ? (
          <div className="space-y-1.5">
            {phoneSearchResults.slice(0, 5).map((u) => {
              const phoneLabel =
                u.maskedPhones?.join(' · ') || u.maskedPhone || displayPhone;
              return (
                <div
                  key={u.id}
                  className="flex items-center gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-2"
                >
                  <Avatar
                    name={u.displayName}
                    imageUrl={u.avatarUrl}
                    color={u.avatarColor}
                    size="md"
                    isOnline={Boolean(u.isOnline)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--tc-text)] truncate">
                      {u.displayName}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.phoneSearchRegistered}</span>
                    </div>
                    <div className="text-[10.5px] font-mono-tabular text-[var(--tc-text-muted)] truncate">
                      {phoneLabel}
                      {u.username ? ` · @${u.username}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleStartContactChat(u)}
                    className="min-h-[32px] px-3 rounded-lg tc-gradient-bg text-white text-[11px] font-bold shrink-0 cursor-pointer tc-press"
                  >
                    {t.phoneSearchOpenChat}
                  </button>
                </div>
              );
            })}
          </div>
        ) : chatSearchNormalizedPhone && phoneSearchChecked ? (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-2.5 py-2.5 space-y-2">
            <div className="flex items-start gap-2">
              <UserX className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold font-mono-tabular text-[var(--tc-text)] truncate">
                  {displayPhone}
                </div>
                <div className="text-[11.5px] font-semibold text-amber-700 dark:text-amber-300">
                  {t.phoneSearchNotRegistered}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleInviteToTajChat()}
                className="min-h-[32px] px-3 rounded-lg tc-gradient-bg text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer tc-press"
              >
                <Share className="w-3 h-3 shrink-0" />
                <span>{t.inviteToTajChatButton}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoneContact1(displayPhone);
                  setPhoneContact2('');
                  setPhoneContactName('');
                  setPhoneContactError('');
                  setAddContactTab('phones');
                  setAddContactOpen(true);
                }}
                className="min-h-[32px] px-3 rounded-lg bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer tc-press"
              >
                <UserPlus className="w-3 h-3 shrink-0" />
                <span>{t.addContactButton}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="px-2 py-1.5 text-[11.5px] text-[var(--tc-text-muted)]">
            {t.phoneSearchEnterMore}
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    chatFolderRef.current = chatFolder;
  }, [chatFolder]);

  useEffect(() => {
    if (typeof window === 'undefined' || !currentUser || legalPageTab) return;
    const navKey = `${activeTab}:${chatFolder}:${activeChatId || ''}`;
    if (navKey === prevNavKeyRef.current) return;
    prevNavKeyRef.current = navKey;

    if (isHandlingPopStateRef.current) {
      isHandlingPopStateRef.current = false;
      return;
    }

    if (navKey !== 'chats:all:') {
      try {
        window.history.pushState(
          { tajchatNav: true, tab: activeTab, folder: chatFolder, chatId: activeChatId },
          '',
          window.location.pathname + window.location.search,
        );
      } catch {
        // Ignore history pushState restrictions
      }
    }
  }, [activeTab, chatFolder, activeChatId, currentUser, legalPageTab]);

  useEffect(() => {
    const onPopState = () => {
      const nextLegal = getInitialLegalRoute();
      setLegalPageTab(nextLegal);
      if (nextLegal || !currentUserRef.current) return;

      if (activeChatIdRef.current) {
        isHandlingPopStateRef.current = true;
        setActiveChatId(null);
      } else if (activeTabRef.current !== 'chats') {
        isHandlingPopStateRef.current = true;
        setActiveTab('chats');
      } else if (chatFolderRef.current !== 'all') {
        isHandlingPopStateRef.current = true;
        setChatFolder('all');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (legalPageTab) {
    return (
      <LegalDocsView
        mode="page"
        initialTab={legalPageTab}
        lang={lang}
        onChangeLang={handleChangeLang}
        t={t}
        currentUser={currentUser}
        onAccountDeleted={handleAccountDeleted}
        onClose={() => {
          setLegalPageTab(null);
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.pushState(null, '', '/');
          }
        }}
      />
    );
  }

  if (!currentUser) {
    if (authBooting) {
      return (
        <div className="h-[100dvh] w-full bg-[var(--tc-bg)] text-[var(--tc-text)] flex flex-col items-center justify-center gap-3">
          <TajChatLogo
            size={56}
            className="rounded-[16px] ring-1 ring-black/10 dark:ring-white/15 animate-pulse"
          />
          <span className="font-display text-base font-bold tracking-tight text-[var(--tc-text-muted)]">
            {t.appName}
          </span>
        </div>
      );
    }
    return (
      <AuthScreen
        lang={lang}
        onChangeLang={handleChangeLang}
        t={t}
        onAuthenticated={(user, pendingContactUsername) => {
          justAuthenticatedRef.current = true;
          if (pendingContactUsername) {
            pendingProfileUsernameRef.current = pendingContactUsername;
          }
          setCurrentUser(user);
          setActiveTab('chats');
        }}
      />
    );
  }

  const showMobileChat = Boolean((activeChat || assistantOpen) && activeTab !== 'profile');
  const canGoBackInSidebar = activeTab !== 'chats' || chatFolder !== 'all';
  const handleSidebarBack = () => {
    if (activeTab !== 'chats') {
      setActiveTab('chats');
    } else if (chatFolder !== 'all') {
      setChatFolder('all');
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-[var(--tc-surface)] text-[var(--tc-text)] flex overflow-hidden pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {/* Left Sidebar (Mobile List Screen OR Desktop Sidebar) */}
      <aside
        className={`${
          showMobileChat ? 'hidden md:flex' : 'flex'
        } relative flex-col w-full md:w-80 lg:w-96 h-full border-r border-[var(--tc-border)] bg-[var(--tc-surface)] shrink-0`}
      >
        {/* Top App Bar (48px) */}
        <header className="h-12 shrink-0 px-1.5 sm:px-2 border-b border-[var(--tc-border)] flex items-center justify-between gap-1 bg-[var(--tc-surface)]">
          <div className="flex items-center gap-1 min-w-0">
            {canGoBackInSidebar ? (
              <button
                type="button"
                onClick={handleSidebarBack}
                aria-label={t.backButton}
                title={t.backButton}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] tc-press cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-[18px] h-[18px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('chats');
                  setStoryComposerOpen(true);
                }}
                aria-label={t.addStoryButton}
                title={t.addStoryButton}
                className="relative flex items-center justify-center rounded-full p-[1.5px] border border-dashed border-[var(--tc-border-strong)] hover:border-[var(--tc-accent-cyan)] tc-press cursor-pointer shrink-0"
              >
                <Avatar
                  name={currentUser.displayName}
                  imageUrl={currentUser.avatarUrl}
                  color={currentUser.avatarColor}
                  size="xs"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full tc-gradient-bg text-white border-[1.5px] border-[var(--tc-surface)] flex items-center justify-center">
                  <Plus className="w-2.5 h-2.5" />
                </span>
              </button>
            )}
            <TajChatLogo size={24} className="shrink-0 rounded-[8px] ring-1 ring-black/10 dark:ring-white/15" />
            <span className="hidden min-[360px]:inline md:hidden font-display text-[14px] font-bold tracking-tight text-[var(--tc-text)] truncate">
              {t.appName}
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {/* Compact Language Cycle Switch (RU -> TJ -> EN -> 中文) */}
            <button
              type="button"
              onClick={() => {
                const order = ['ru', 'tj', 'en', 'zh'] as const;
                const next = order[(order.indexOf(lang) + 1) % order.length];
                handleChangeLang(next);
              }}
              aria-label={t.languageLabel}
              title={t.languageLabel}
              className="h-[26px] sm:h-7 px-1.5 rounded-lg bg-[var(--tc-input)] border border-[var(--tc-border)] text-[9.5px] font-bold text-[var(--tc-text)] hover:border-[var(--tc-border-strong)] cursor-pointer whitespace-nowrap shrink-0 tc-press"
            >
              {lang === 'zh' ? '中文' : lang.toUpperCase()}
            </button>

            {/* Download App Button */}
            {!isStandalone && (
              <button
                type="button"
                onClick={() => void handleDownloadAppClick()}
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 flex items-center justify-center rounded-lg bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] hover:opacity-90 tc-press cursor-pointer shrink-0"
                aria-label={t.installAppButton}
                title={t.installAppButton}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Three-dots Menu Button (last) */}
            <button
              type="button"
              onClick={() => setAppMenuOpen(true)}
              aria-label="Menu"
              className="w-[24px] h-[26px] sm:w-7 sm:h-7 flex items-center justify-center rounded-lg text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] tc-press cursor-pointer shrink-0"
            >
              <MoreVertical className="w-[17px] h-[17px]" />
            </button>
          </div>
        </header>

        {/* Live Online Weather Forecast & Rotating FX/Gold Ticker Bar */}
        <WeatherBar
          lang={lang}
          t={t}
          onOpenRatesSettings={() => setRatesModalOpen(true)}
        />

        {/* Desktop 3-Tab Segmented Navigation */}
        <div className="hidden md:grid grid-cols-3 gap-1 p-1 border-b border-[var(--tc-border)] bg-[var(--tc-input)]">
          <button
            type="button"
            onClick={() => setActiveTab('chats')}
            className={`min-h-[38px] px-1 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer whitespace-nowrap tc-press ${
              activeTab === 'chats'
                ? 'bg-[var(--tc-surface)] text-[var(--tc-accent-cyan)] border border-[var(--tc-border)] shadow-xs'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>{t.chatsTab}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('calls')}
            className={`min-h-[38px] px-1 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer whitespace-nowrap tc-press ${
              activeTab === 'calls'
                ? 'bg-[var(--tc-surface)] text-[var(--tc-accent-cyan)] border border-[var(--tc-border)] shadow-xs'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{t.callsTab}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contacts')}
            className={`min-h-[38px] px-1 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer whitespace-nowrap tc-press ${
              activeTab === 'contacts'
                ? 'bg-[var(--tc-surface)] text-[var(--tc-accent-cyan)] border border-[var(--tc-border)] shadow-xs'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{t.contactsTab}</span>
          </button>
        </div>

        {/* Gentle prompt for legacy accounts without a phone number */}
        {!currentUser.phone && !phoneBannerDismissed && activeTab !== 'profile' && (
          <div className="mx-3 mt-3 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-3 flex items-start gap-2.5">
            <Phone className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-[var(--tc-text)] leading-relaxed">{t.missingPhoneBanner}</p>
              <button
                type="button"
                onClick={() => setAppMenuOpen(true)}
                className="mt-1.5 text-xs font-bold text-[var(--tc-accent-cyan)] underline underline-offset-2 cursor-pointer"
              >
                {t.addPhoneAction}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPhoneBannerDismissed(true)}
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer"
              aria-label={t.closeButton}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* iPhone Safari Home Screen Hint for Web Push */}
        {showIosGuide && !iosBannerDismissed && activeTab !== 'profile' && (
          <div className="mx-3 mt-3 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-3 flex items-start gap-2.5">
            <Share className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-[var(--tc-text)] leading-snug">
                {t.installIosHint}
              </div>
              <p className="text-[11px] text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                {t.installIosSteps}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIosBannerDismissed(true)}
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer"
              aria-label={t.closeButton}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Offline / Reconnected & PWA Update Banners */}
        {!isOnline && (
          <div className="mx-3 mt-2.5 rounded-2xl bg-amber-500/12 border border-amber-500/35 px-3 py-2 flex items-center gap-2.5">
            <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-200 truncate">
                {t.offlineBannerTitle}
              </div>
              <div className="text-[11px] text-amber-700/85 dark:text-amber-300/85 truncate">
                {t.offlineBannerHint}
              </div>
            </div>
          </div>
        )}

        {isOnline && justCameOnline && (
          <div className="mx-3 mt-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 flex items-center gap-2">
            <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-200 truncate">
              {t.onlineRestoredNotice}
            </span>
          </div>
        )}

        {pwaUpdateAvailable && (
          <div className="mx-3 mt-2.5 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <RefreshCw className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--tc-text)] truncate">
                  {t.pwaUpdateTitle}
                </div>
                <div className="text-[11px] text-[var(--tc-text-muted)] truncate">
                  {t.pwaUpdateHint}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void handleApplyAppUpdate();
                }}
                className="min-h-[34px] px-3 rounded-xl tc-gradient-bg text-white text-xs font-bold cursor-pointer tc-press whitespace-nowrap"
              >
                {t.pwaUpdateButton}
              </button>
              <button
                type="button"
                onClick={() => setPwaUpdateAvailable(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer"
                aria-label={t.closeButton}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Sidebar Content Area */}
        {activeTab === 'profile' ? (
          <>
            {/* On Mobile, Profile renders directly inside this pane */}
            <div className="flex-1 overflow-hidden md:hidden">
              <ProfileView
                user={currentUser}
                lang={lang}
                onChangeLang={handleChangeLang}
                theme={theme}
                onChangeTheme={handleChangeTheme}
                t={t}
                hiddenChats={hiddenChats}
                onUnhideChat={handleUnhideChat}
                onUserUpdated={handleCurrentUserUpdated}
                onLockAppNow={() => setPinLocked(true)}
                onApplyCloudSettings={handleApplyCloudSettings}
                onCheckForUpdate={handleCheckForUpdate}
                onApplyUpdate={handleApplyAppUpdate}
                pwaUpdateAvailable={pwaUpdateAvailable}
                onAccountDeleted={handleAccountDeleted}
                onOpenStarred={() => setStarredModalOpen(true)}
                onOpenBroadcasts={() => setBroadcastModalOpen(true)}
                onOpenDiscover={() => setDiscoverModalOpen(true)}
                onBack={() => setActiveTab('chats')}
                onLogout={handleLogout}
              />
            </div>

            {/* On Desktop, sidebar still shows Chats while main pane shows ProfileView */}
            <div className="hidden md:flex flex-col flex-1 overflow-hidden">
              <div className="px-2.5 py-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--tc-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder={t.searchChatsPlaceholder}
                    className="w-full min-h-[36px] pl-8.5 pr-8 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs sm:text-[13px] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                  {chatSearch && (
                    <button
                      type="button"
                      onClick={() => setChatSearch('')}
                      aria-label="Clear"
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--tc-text-subtle)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div
                onClick={() => {
                  if (swipeOpenKey) setSwipeOpenKey(null);
                }}
                className="flex-1 overflow-y-auto overflow-x-hidden px-1.5 space-y-0.5"
              >
                {renderPhoneSearchCard()}
                {filteredChats.map((chat) => {
                  const title = getChatDisplayTitle(chat, currentUser.id, t);
                  const peer =
                    chat.type === 'direct'
                      ? chat.participants.find((p) => p.id !== currentUser.id)
                      : undefined;
                  const directoryPeer = peer
                    ? allDirectoryUsers.find((u) => u.id === peer.id) ||
                      contacts.find((u) => u.id === peer.id)
                    : undefined;
                  const peerAvatarUrl = peer?.avatarUrl || directoryPeer?.avatarUrl;
                  const effectiveBirthday =
                    peer?.birthday ||
                    directoryPeer?.birthday ||
                    (peer ? localContactBirthdays[peer.id] : undefined);
                  const isPeerBirthdayToday =
                    Boolean(effectiveBirthday) && getDaysUntilBirthday(effectiveBirthday!) === 0;
                  const isActive = activeChatId === chat.id;
                  const typingUsersHere = typingByChat[chat.id] || [];
                  const isTypingHere = typingUsersHere.length > 0;
                  const isPinned = pinnedChatIdSet.has(chat.id);
                  return (
                    <SwipeToDeleteRow
                      key={chat.id}
                      itemKey={`sidebar-chat:${chat.id}`}
                      openKey={swipeOpenKey}
                      onOpenChange={setSwipeOpenKey}
                      onDelete={() => handleHideChat(chat.id)}
                      onLongPress={() => setLongPressMenu({ kind: 'chat', chat })}
                      deleteLabel={t.deleteMessage}
                      enabled={chat.type !== 'saved' && chatFolder !== 'archive'}
                      roundedClassName="rounded-xl"
                    >
                      <div className="relative group">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatId(chat.id);
                          setActiveTab('chats');
                        }}
                        className={`w-full min-h-[58px] flex items-center gap-2.5 px-2.5 py-1.5 pr-9 rounded-xl text-left transition-all cursor-pointer tc-press ${
                          isActive
                            ? 'tc-gradient-soft border border-[var(--tc-border-strong)]'
                            : 'hover:bg-[var(--tc-surface-2)] border border-transparent'
                        }`}
                      >
                        <Avatar
                          name={title}
                          imageUrl={peerAvatarUrl}
                          color={peer?.avatarColor || chat.avatarColor}
                          size="lg"
                          isOnline={Boolean(peer?.isOnline)}
                          isSaved={chat.type === 'saved'}
                          isGroup={chat.type === 'group' || chat.type === 'channel'}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1 min-w-0">
                              <span className="text-[14px] font-semibold text-[var(--tc-text)] truncate">
                                {title}
                              </span>
                              {isPeerBirthdayToday && (
                                <Cake
                                  className="w-3.5 h-3.5 text-rose-500 shrink-0"
                                  aria-label={t.birthdaysTodayFriendShort}
                                />
                              )}
                            </span>
                            {chat.lastMessage && (
                              <span className="text-[10.5px] font-mono-tabular text-[var(--tc-text-subtle)] shrink-0">
                                {formatChatTime(chat.lastMessage.createdAt, lang)}
                              </span>
                            )}
                          </div>
                          <div className="text-[12.5px] text-[var(--tc-text-muted)] truncate mt-0.5">
                            {isTypingHere ? (
                              <TypingIndicator
                                typingUserIds={typingUsersHere}
                                participants={chat.participants}
                                currentUserId={currentUser.id}
                                chatType={chat.type}
                                t={t}
                                compact
                                className="text-[var(--tc-accent-cyan)] font-semibold"
                              />
                            ) : (
                              formatMessagePreview(chat.lastMessage, t)
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTogglePinChat(chat.id);
                        }}
                        className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center transition-opacity cursor-pointer tc-press ${
                          isPinned
                            ? 'opacity-100 text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface)]'
                            : 'opacity-0 group-hover:opacity-100 focus:opacity-100 text-[var(--tc-text-subtle)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface)]'
                        }`}
                        aria-label={isPinned ? t.unpinChatAction : t.pinChatAction}
                        title={isPinned ? t.unpinChatAction : t.pinChatAction}
                      >
                        {isPinned ? <Pin className="w-3 h-3 fill-current" /> : <Pin className="w-3 h-3" />}
                      </button>
                      </div>
                    </SwipeToDeleteRow>
                  );
                })}
                {chatSearch.trim().length >= 2 && (
                  <div className="pt-3 mt-2 border-t border-[var(--tc-border)] space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--tc-text-subtle)]">
                      {t.globalSearchMessagesTitle}
                    </div>
                    {globalSearchLoading ? (
                      <div className="px-3 py-3 text-xs text-[var(--tc-text-muted)]">...</div>
                    ) : globalSearchResults.length === 0 ? (
                      <div className="px-3 py-3 text-xs text-[var(--tc-text-muted)]">
                        {t.globalSearchNoMessages}
                      </div>
                    ) : (
                      globalSearchResults.map((hit) => (
                        <button
                          key={`${hit.chatId}:${hit.messageId}`}
                          type="button"
                          onClick={() => {
                            setActiveTab('chats');
                            setActiveChatId(hit.chatId);
                            setJumpToMessageId(hit.messageId);
                          }}
                          className="w-full px-3 py-2 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left transition-colors cursor-pointer tc-press"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--tc-accent-cyan)] truncate">
                              {hit.chatTitle}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-[var(--tc-text-subtle)] shrink-0">
                              {formatChatTime(hit.createdAt, lang)}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--tc-text)] truncate mt-0.5">
                            <span className="font-semibold text-[var(--tc-text-muted)]">
                              {hit.senderName}:{' '}
                            </span>
                            <span>{hit.text}</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : activeTab === 'calls' ? (
          <div key="calls" className="flex-1 flex flex-col overflow-hidden tc-screen-enter">
            <div className="flex-1 overflow-y-auto px-2 py-2 pb-24 md:pb-4 divide-y divide-[var(--tc-border)]">
              {callsLoading ? (
                <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">...</div>
              ) : calls.length === 0 ? (
                <div className="py-14 text-center px-6 flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center mb-3">
                    <Phone className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-[var(--tc-text)]">{t.noCallsTitle}</p>
                  <p className="text-xs text-[var(--tc-text-muted)] mt-1 max-w-xs leading-relaxed">
                    {t.noCallsSubtitle}
                  </p>
                </div>
              ) : (
                calls.map((call) => {
                  const isMissed = call.status !== 'completed';
                  const peerName = call.peer?.displayName || t.appName;
                  const dirLabel = isMissed
                    ? t.callHistoryMissed
                    : call.direction === 'outgoing'
                      ? t.callOutgoing
                      : t.callIncoming;

                  return (
                    <div
                      key={call.id}
                      className="min-h-[58px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--tc-surface-2)] transition-colors"
                    >
                      <Avatar
                        name={peerName}
                        imageUrl={call.peer?.avatarUrl}
                        color={call.peer?.avatarColor}
                        size="lg"
                        isOnline={Boolean(call.peer?.isOnline)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[var(--tc-text)] truncate">
                            {peerName}
                          </span>
                          <span className="text-[10.5px] font-mono-tabular text-[var(--tc-text-subtle)] shrink-0">
                            {formatChatTime(call.createdAt, lang)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5 text-xs">
                          {isMissed ? (
                            <PhoneMissed className="w-3 h-3 text-rose-500 dark:text-rose-400 shrink-0" />
                          ) : call.direction === 'outgoing' ? (
                            <PhoneOutgoing className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0" />
                          ) : (
                            <PhoneIncoming className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                          )}
                          <span
                            className={`truncate ${
                              isMissed
                                ? 'text-rose-600 dark:text-rose-400 font-medium'
                                : 'text-[var(--tc-text-muted)]'
                            }`}
                          >
                            {dirLabel}
                            {call.status === 'completed' && call.durationSec
                              ? ` · ${formatCallDurationShort(call.durationSec, t)}`
                              : ''}
                          </span>
                        </div>
                      </div>

                      {call.peer && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartCall(call.chatId, call.peer!, 'audio')}
                            className="w-9 h-9 rounded-full tc-gradient-soft text-[var(--tc-accent-cyan)] hover:tc-gradient-bg hover:text-white flex items-center justify-center transition-all cursor-pointer tc-press"
                            aria-label={t.callVoiceButton}
                            title={t.callVoiceButton}
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartCall(call.chatId, call.peer!, 'video')}
                            className="w-9 h-9 rounded-full bg-sky-500/12 text-sky-600 dark:text-sky-300 hover:tc-gradient-bg hover:text-white flex items-center justify-center transition-all cursor-pointer tc-press"
                            aria-label={t.callVideoButton}
                            title={t.callVideoButton}
                          >
                            <Video className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : activeTab === 'contacts' ? (() => {
          const savedIdSet = new Set(currentUser.contactIds || []);
          const hasQuery = contactSearch.trim().length > 0;
          const mergedDirectory = (() => {
            if (hasQuery) return contacts;
            const byId = new Map<string, UserPublic>();
            for (const u of contacts) byId.set(u.id, u);
            for (const u of allDirectoryUsers) {
              if (!byId.has(u.id)) byId.set(u.id, u);
            }
            return Array.from(byId.values());
          })();
          const savedContacts = mergedDirectory.filter((u) => savedIdSet.has(u.id));
          const otherUsers = mergedDirectory.filter((u) => !savedIdSet.has(u.id));
          const totalSavedCount = (currentUser.contactIds || []).length;

          const renderContactCard = (contact: UserPublic) => {
            const isSaved = savedIdSet.has(contact.id);
            const isBlocked = blockedUserIdSet.has(contact.id);
            const isBusy = contactSavingId === contact.id;
            const effectiveBirthday = contact.birthday || localContactBirthdays[contact.id];
            const bdayDays = effectiveBirthday ? getDaysUntilBirthday(effectiveBirthday) : null;
            const bdayDisplay = effectiveBirthday ? formatBirthdayDisplay(effectiveBirthday, lang) : '';
            const phonesList =
              contact.maskedPhones && contact.maskedPhones.length > 0
                ? contact.maskedPhones
                : contact.maskedPhone
                  ? [contact.maskedPhone]
                  : [];
            return (
              <SwipeToDeleteRow
                key={contact.id}
                itemKey={`contact:${contact.id}`}
                openKey={swipeOpenKey}
                onOpenChange={setSwipeOpenKey}
                onDelete={() => handleToggleSavedContact(contact.id, contact)}
                onLongPress={() => setLongPressMenu({ kind: 'contact', contact })}
                deleteLabel={t.deleteMessage}
                enabled={isSaved}
                roundedClassName="rounded-2xl"
              >
                <div className="rounded-2xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] p-3 transition-colors hover:border-[var(--tc-border-strong)]">
                <div className="flex items-center gap-3">
                  <Avatar
                    name={contact.displayName}
                    imageUrl={contact.avatarUrl}
                    color={contact.avatarColor}
                    size="lg"
                    isOnline={contact.isOnline && !isBlocked}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold text-[var(--tc-text)] truncate">
                        {contact.displayName}
                      </span>
                      {bdayDays === 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-500 text-[10px] font-bold shrink-0">
                          <Cake className="w-3 h-3" />
                          <span>{t.birthdaysTodayBadge}</span>
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--tc-text-muted)] truncate mt-0.5">
                      @{contact.username}
                      {contact.bio && phonesList.length === 0 ? ` · ${contact.bio}` : ''}
                    </div>
                    {bdayDisplay && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--tc-text-muted)]">
                        <Cake className="w-3 h-3 text-rose-500 shrink-0" />
                        <span>
                          {bdayDisplay}
                          {bdayDays === 0 ? ` · ${t.birthdaysTodayFriendShort}` : ''}
                        </span>
                      </div>
                    )}
                    {phonesList.length > 0 && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
                        {phonesList.map((mp) => (
                          <span key={mp} className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{mp}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    {isBlocked && (
                      <div className="mt-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/12 border border-rose-500/30 text-[11px] font-semibold text-rose-500">
                          <Ban className="w-3 h-3 shrink-0" />
                          <span>{t.blockedContactStatus}</span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {bdayDays === 0 && !isBlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setBirthdayComposerTarget(contact);
                        setBirthdaysModalOpen(true);
                      }}
                      className="w-full min-h-[40px] px-3.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                    >
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.birthdaysCongratulateAction}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleStartContactChat(contact)}
                    className="flex-1 min-w-[110px] min-h-[44px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow tc-press text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.startChatAction}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleSavedContact(contact.id, contact)}
                    className={`flex-1 min-w-[130px] min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer tc-press ${
                      isSaved
                        ? 'tc-gradient-soft border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)]'
                        : 'bg-[var(--tc-surface)] border-[var(--tc-border)] text-[var(--tc-text)] hover:bg-[var(--tc-surface-elevated)]'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.inContactsBadge}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.addToContactsAction}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setContactBlockConfirm({
                        mode: isBlocked ? 'unblock' : 'block',
                        user: contact,
                      })
                    }
                    className={`w-full min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer tc-press ${
                      isBlocked
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                        : 'bg-[var(--tc-surface)] border-[var(--tc-border)] text-rose-600 dark:text-rose-400 hover:border-rose-500/35 hover:bg-rose-500/10'
                    }`}
                  >
                    {isBlocked ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.unblockContactAction}</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.blockContactAction}</span>
                      </>
                    )}
                  </button>
                </div>
                </div>
              </SwipeToDeleteRow>
            );
          };

          return (
            <div key="contacts" className="flex-1 flex flex-col overflow-hidden tc-screen-enter">
              <div className="p-3 border-b border-[var(--tc-border)] space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    placeholder={t.searchContactsPlaceholder}
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                  {hasQuery && (
                    <button
                      type="button"
                      onClick={() => setContactSearch('')}
                      aria-label={t.showAllContactsAction}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddContactQuery('');
                      setAddContactTab('search');
                      setPhoneContactError('');
                      setAddContactOpen(true);
                    }}
                    className="flex-1 min-h-[40px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow tc-press text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>{t.addContactButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void loadContacts(contactSearch, true);
                      if (hasQuery) {
                        void searchUsers('')
                          .then((res) => setAllDirectoryUsers(res.users))
                          .catch(() => {});
                      }
                    }}
                    title={t.refreshContactsAction}
                    aria-label={t.refreshContactsAction}
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-semibold text-[var(--tc-text)] flex items-center gap-1.5 cursor-pointer tc-press shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${contactsRefreshing ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">{t.refreshContactsAction}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrContactModalOpen(true)}
                    title={t.qrFindTab}
                    aria-label={t.qrFindTab}
                    className="min-h-[40px] w-10 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] flex items-center justify-center cursor-pointer tc-press shrink-0"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBirthdayComposerTarget(null);
                      setBirthdaysModalOpen(true);
                    }}
                    title={t.birthdaysTitle}
                    aria-label={t.birthdaysTitle}
                    className="relative min-h-[40px] w-10 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-rose-500 flex items-center justify-center cursor-pointer tc-press shrink-0"
                  >
                    <Cake className="w-4 h-4" />
                    {(todayBirthdayEntries.length > 0 || isMyBirthdayToday) && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-[var(--tc-surface)]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(true)}
                    title={t.inviteToTajChatButton}
                    aria-label={t.inviteToTajChatButton}
                    className="min-h-[40px] w-10 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] flex items-center justify-center cursor-pointer tc-press shrink-0"
                  >
                    <Share className="w-4 h-4" />
                  </button>
                </div>

                {hasQuery && totalSavedCount > savedContacts.length && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs">
                    <span className="text-[var(--tc-text-muted)] truncate">
                      {t.savedContactsSectionTitle}: {totalSavedCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setContactSearch('')}
                      className="font-bold text-[var(--tc-accent-cyan)] hover:underline shrink-0 cursor-pointer"
                    >
                      {t.showAllContactsAction}
                    </button>
                  </div>
                )}
              </div>

              <div
                onClick={() => {
                  if (swipeOpenKey) setSwipeOpenKey(null);
                }}
                className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2.5 pb-24 md:pb-4 space-y-4"
              >
                {(() => {
                  const rawPhoneContacts = currentUser.savedPhoneContacts || [];
                  const qLower = contactSearch.trim().toLowerCase();
                  const qDigits = contactSearch.replace(/\D/g, '');
                  const filteredPhoneContacts = !qLower
                    ? rawPhoneContacts
                    : rawPhoneContacts.filter((entry) => {
                        const nameHit = entry.name.toLowerCase().includes(qLower);
                        const linkedHit =
                          entry.linkedUser &&
                          (entry.linkedUser.displayName.toLowerCase().includes(qLower) ||
                            entry.linkedUser.username.toLowerCase().includes(qLower));
                        const p1Digits = entry.phone1.replace(/\D/g, '');
                        const p2Digits = (entry.phone2 || '').replace(/\D/g, '');
                        const phoneHit =
                          entry.phone1.toLowerCase().includes(qLower) ||
                          (entry.phone2 || '').toLowerCase().includes(qLower) ||
                          (qDigits.length >= 2 &&
                            (p1Digits.includes(qDigits) || p2Digits.includes(qDigits)));
                        return Boolean(nameHit || linkedHit || phoneHit);
                      });

                  if (contactsLoading && mergedDirectory.length === 0 && filteredPhoneContacts.length === 0) {
                    return <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">...</div>;
                  }

                  if (mergedDirectory.length === 0 && filteredPhoneContacts.length === 0) {
                    return isPhoneSearchQuery(contactSearch) ? (
                      <div className="py-10 text-center px-5 flex flex-col items-center">
                        <div className="w-14 h-14 rounded-full tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] flex items-center justify-center mb-3.5">
                          <Phone className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-bold text-[var(--tc-text)] max-w-xs leading-relaxed">
                          {t.phoneNotFoundTitle}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPhoneContact1(contactSearch.trim());
                              setPhoneContact2('');
                              setPhoneContactName('');
                              setPhoneContactError('');
                              setAddContactTab('phones');
                              setAddContactOpen(true);
                            }}
                            className="min-h-[44px] px-4 rounded-full tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] text-xs font-bold inline-flex items-center gap-2 cursor-pointer tc-press"
                          >
                            <UserPlus className="w-4 h-4 shrink-0" />
                            <span>{t.addWithTwoPhonesButton}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleInviteToTajChat()}
                            className="min-h-[44px] px-5 rounded-full tc-gradient-bg tc-shadow-glow tc-press text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                          >
                            <Share className="w-4 h-4 shrink-0" />
                            <span>{t.inviteToTajChatButton}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center px-6 space-y-3">
                        <p className="text-sm font-bold text-[var(--tc-text)]">{t.noContactsTitle}</p>
                        <p className="text-xs text-[var(--tc-text-muted)] mt-1">{t.noContactsSubtitle}</p>
                        {hasQuery && (
                          <button
                            type="button"
                            onClick={() => setContactSearch('')}
                            className="min-h-[40px] px-4 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-bold text-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                          >
                            {t.showAllContactsAction}
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <>
                      {filteredPhoneContacts.length > 0 && (
                        <div className="space-y-2">
                          <div className="px-2 flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--tc-accent-cyan)]">
                              {t.phoneBookContactsTitle} ({filteredPhoneContacts.length})
                            </span>
                          </div>
                          <div className="space-y-2">
                            {filteredPhoneContacts.map((entry) => {
                              const linked = entry.linkedUser;
                              const isRemoving = phoneContactRemovingId === entry.id;
                              return (
                                <SwipeToDeleteRow
                                  key={entry.id}
                                  itemKey={`phone-contact:${entry.id}`}
                                  openKey={swipeOpenKey}
                                  onOpenChange={setSwipeOpenKey}
                                  onDelete={() => handleRemovePhoneContact(entry.id)}
                                  deleteLabel={t.deleteContactAction}
                                  enabled={!isRemoving}
                                  roundedClassName="rounded-2xl"
                                >
                                  <div className="rounded-2xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] p-3 transition-colors hover:border-[var(--tc-border-strong)]">
                                  <div className="flex items-center gap-3">
                                    <Avatar
                                      name={linked?.displayName || entry.name}
                                      imageUrl={linked?.avatarUrl}
                                      color={linked?.avatarColor || '#0D9488'}
                                      size="lg"
                                      isOnline={linked?.isOnline}
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-bold text-[var(--tc-text)] truncate">
                                          {entry.name}
                                        </span>
                                        <span
                                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                                            linked
                                              ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
                                              : 'bg-[var(--tc-surface)] border-[var(--tc-border)] text-[var(--tc-text-muted)]'
                                          }`}
                                        >
                                          {linked ? t.inTajChatBadge : t.notInTajChatBadge}
                                        </span>
                                      </div>
                                      {linked && (
                                        <div className="text-xs text-[var(--tc-text-muted)] truncate mt-0.5">
                                          @{linked.username} · {linked.displayName}
                                        </div>
                                      )}
                                      <div className="mt-1.5 flex flex-col gap-0.5 text-xs font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
                                        <div className="inline-flex items-center gap-1.5">
                                          <Phone className="w-3 h-3 shrink-0" />
                                          <span>{entry.phone1}</span>
                                        </div>
                                        {entry.phone2 && (
                                          <div className="inline-flex items-center gap-1.5">
                                            <Phone className="w-3 h-3 shrink-0" />
                                            <span>{entry.phone2}</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="mt-3 flex flex-wrap items-center gap-2">
                                    {linked ? (
                                      <button
                                        type="button"
                                        onClick={() => void handleStartContactChat(linked)}
                                        className="flex-1 min-w-[120px] min-h-[42px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow tc-press text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                      >
                                        <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
                                        <span>{t.startChatAction}</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => void handleInviteToTajChat()}
                                        className="flex-1 min-w-[120px] min-h-[42px] px-3.5 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                                      >
                                        <Share className="w-3.5 h-3.5 shrink-0" />
                                        <span>{t.inviteToTajChatButton}</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={isRemoving}
                                      onClick={() => void handleRemovePhoneContact(entry.id)}
                                      className="min-h-[42px] px-3.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-rose-500/40 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tc-press disabled:opacity-50"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                      <span>{t.deleteContactAction}</span>
                                    </button>
                                  </div>
                                  </div>
                                </SwipeToDeleteRow>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="px-2 flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--tc-accent-cyan)]">
                            {t.savedContactsSectionTitle} ({savedContacts.length})
                          </span>
                        </div>
                        {savedContacts.length > 0 ? (
                          <div className="space-y-2">{savedContacts.map(renderContactCard)}</div>
                        ) : (
                          !hasQuery && (
                            <div className="rounded-2xl bg-[var(--tc-surface-2)]/40 border border-dashed border-[var(--tc-border)] px-3.5 py-3 text-xs text-[var(--tc-text-muted)] leading-relaxed">
                              {t.noSavedContactsHint}
                            </div>
                          )
                        )}
                      </div>

                      {otherUsers.length > 0 && (
                        <div className="space-y-2">
                          <div className="px-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--tc-text-subtle)]">
                              {t.otherUsersSectionTitle} ({otherUsers.length})
                            </span>
                          </div>
                          <div className="space-y-2">{otherUsers.map(renderContactCard)}</div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          );
        })() : (
          <div key="chats" className="flex-1 flex flex-col overflow-hidden tc-screen-enter">
            <StoriesStrip
              stories={stories}
              currentUser={currentUser}
              t={t}
              composerOpen={storyComposerOpen}
              onComposerOpenChange={setStoryComposerOpen}
              onStoryCreated={(created) =>
                setStories((prev) =>
                  prev.some((s) => s.id === created.id) ? prev : [created, ...prev],
                )
              }
              onStoryDeleted={(storyId) =>
                setStories((prev) => prev.filter((s) => s.id !== storyId))
              }
              onStoryViewed={(storyId, viewerId) =>
                setStories((prev) =>
                  prev.map((s) =>
                    s.id === storyId && !s.viewerIds.includes(viewerId)
                      ? { ...s, viewerIds: [...s.viewerIds, viewerId] }
                      : s,
                  ),
                )
              }
            />

            {(todayBirthdayEntries.length > 0 || isMyBirthdayToday) && !birthdayBannerDismissed && (
              <div className="mx-2.5 mt-2 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] px-3 py-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setBirthdaysModalOpen(true)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <PartyPopper className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--tc-text)] truncate">
                      {todayBirthdayEntries.length > 0
                        ? `${t.birthdaysTodayBannerPrefix} ${todayBirthdayEntries
                            .map((e) => e.user.displayName)
                            .join(', ')}`
                        : t.birthdaysHappyOwnBanner}
                    </div>
                  </div>
                  {todayBirthdayEntries.length > 0 && (
                    <span className="text-[11px] font-bold text-[var(--tc-accent-cyan)] shrink-0 flex items-center gap-1">
                      <Gift className="w-3.5 h-3.5" />
                      <span>{t.birthdaysCongratulateAction}</span>
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setBirthdayBannerDismissed(true)}
                  aria-label={t.closeButton}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="px-2.5 pt-2 pb-1.5 border-b border-[var(--tc-border)] space-y-1.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--tc-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder={t.searchChatsPlaceholder}
                  className="w-full min-h-[36px] pl-8.5 pr-8 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs sm:text-[13px] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                />
                {chatSearch && (
                  <button
                    type="button"
                    onClick={() => setChatSearch('')}
                    aria-label="Clear"
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--tc-text-subtle)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Chat Folder Filter Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActiveTab('contacts')}
                  aria-label={t.contactsTab}
                  title={t.contactsTab}
                  className="min-h-[28px] w-[28px] flex items-center justify-center rounded-lg bg-[var(--tc-input)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] hover:border-[var(--tc-border-strong)] shrink-0 transition-all cursor-pointer tc-press"
                >
                  <Users className="w-3.5 h-3.5" />
                </button>
                {(
                  [
                    { id: 'all', label: t.folderAll, count: folderCounts.all },
                    { id: 'direct', label: t.folderDirect, count: folderCounts.direct },
                    { id: 'group', label: t.folderGroups, count: folderCounts.group },
                    { id: 'unread', label: t.folderUnread, count: folderCounts.unread },
                  ] as Array<{ id: ChatFolder; label: string; count: number }>
                ).map((folder) => {
                  const active = chatFolder === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setChatFolder(folder.id)}
                      className={`min-h-[28px] px-2 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-all cursor-pointer tc-press ${
                        active
                          ? 'tc-gradient-bg text-white shadow-sm'
                          : 'bg-[var(--tc-input)] border border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:border-[var(--tc-border-strong)] hover:text-[var(--tc-text)]'
                      }`}
                    >
                      <span>{folder.label}</span>
                      {folder.count > 0 && (
                        <span
                          className={`text-[9.5px] font-mono-tabular px-1 rounded-full ${
                            active ? 'bg-white/20 text-white' : 'bg-[var(--tc-surface-2)] text-[var(--tc-text-subtle)]'
                          }`}
                        >
                          {folder.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              onClick={() => {
                if (swipeOpenKey) setSwipeOpenKey(null);
              }}
              className="flex-1 overflow-y-auto overflow-x-hidden px-1.5 py-1 pb-20 md:pb-3 space-y-0.5"
            >
              {renderPhoneSearchCard()}
              {!chatSearchIsPhone &&
                chatFolder === 'all' &&
                (() => {
                  const q = chatSearch.trim().toLowerCase();
                  const copy = ASSISTANT_COPY[lang] || ASSISTANT_COPY.ru;
                  const matches =
                    !q ||
                    copy.name.toLowerCase().includes(q) ||
                    'помощник'.includes(q) ||
                    'assistant'.includes(q) ||
                    'gemini'.includes(q) ||
                    'чимини'.includes(q) ||
                    'ёвар'.includes(q) ||
                    'ai'.includes(q) ||
                    'ии'.includes(q);
                  if (!matches) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChatId(null);
                        setActiveTab('chats');
                        setAssistantOpen(true);
                      }}
                      className={`w-full min-h-[58px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-all cursor-pointer tc-press ${
                        assistantOpen
                          ? 'tc-gradient-soft border border-[var(--tc-border-strong)]'
                          : 'hover:bg-[var(--tc-surface-2)] border border-transparent'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-full tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[var(--tc-text)] truncate">
                            {copy.name}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] shrink-0">
                            AI
                          </span>
                        </div>
                        <div className="text-[12.5px] text-[var(--tc-text-muted)] truncate mt-0.5">
                          {copy.listPreview}
                        </div>
                      </div>
                    </button>
                  );
                })()}
              {filteredChats.length === 0 && !chatSearchIsPhone && chatSearch.trim().length < 2 ? (
                chatFolder === 'locked' ? (
                  <div className="py-12 text-center px-6 space-y-1">
                    <Lock className="w-7 h-7 text-amber-500 mx-auto mb-2" />
                    <p className="text-sm font-bold text-[var(--tc-text)]">{t.folderLocked}</p>
                    <p className="text-xs text-[var(--tc-text-muted)]">{t.lockedChatsEmpty}</p>
                    <p className="text-[11px] text-[var(--tc-text-subtle)] pt-1">{t.lockedChatsHint}</p>
                  </div>
                ) : chatFolder === 'archive' ? (
                  <div className="py-12 text-center px-6">
                    <p className="text-sm font-bold text-[var(--tc-text)]">{t.folderArchive}</p>
                    <p className="text-xs text-[var(--tc-text-muted)] mt-1">{t.archivedChatsEmpty}</p>
                  </div>
                ) : (
                  <div className="py-12 text-center px-6">
                    <p className="text-sm font-bold text-[var(--tc-text)]">{t.noChatsTitle}</p>
                    <p className="text-xs text-[var(--tc-text-muted)] mt-1">{t.noChatsSubtitle}</p>
                    <button
                      type="button"
                      onClick={() => setNewChatOpen(true)}
                      className="mt-4 min-h-[40px] px-4 rounded-full tc-gradient-bg tc-shadow-glow tc-press text-white text-xs font-bold cursor-pointer"
                    >
                      {t.newChatButton}
                    </button>
                  </div>
                )
              ) : (
                filteredChats.map((chat) => {
                  const title = getChatDisplayTitle(chat, currentUser.id, t);
                  const peer =
                    chat.type === 'direct'
                      ? chat.participants.find((p) => p.id !== currentUser.id)
                      : undefined;
                  const directoryPeer = peer
                    ? allDirectoryUsers.find((u) => u.id === peer.id) ||
                      contacts.find((u) => u.id === peer.id)
                    : undefined;
                  const peerAvatarUrl = peer?.avatarUrl || directoryPeer?.avatarUrl;
                  const effectiveBirthday =
                    peer?.birthday ||
                    directoryPeer?.birthday ||
                    (peer ? localContactBirthdays[peer.id] : undefined);
                  const isPeerBirthdayToday =
                    Boolean(effectiveBirthday) && getDaysUntilBirthday(effectiveBirthday!) === 0;
                  const isActive = activeChatId === chat.id;
                  const isTypingHere = (typingByChat[chat.id] || []).length > 0;
                  const isPinned = pinnedChatIdSet.has(chat.id);
                  const isMuted = mutedChatIdSet.has(chat.id);

                  return (
                    <SwipeToDeleteRow
                      key={chat.id}
                      itemKey={`chat:${chat.id}`}
                      openKey={swipeOpenKey}
                      onOpenChange={setSwipeOpenKey}
                      onDelete={() => handleHideChat(chat.id)}
                      onLongPress={() => setLongPressMenu({ kind: 'chat', chat })}
                      deleteLabel={t.deleteMessage}
                      enabled={chat.type !== 'saved' && chatFolder !== 'archive'}
                      roundedClassName="rounded-xl"
                    >
                      <div className="relative group">
                      <button
                        type="button"
                        onClick={() => {
                          setAssistantOpen(false);
                          setActiveChatId(chat.id);
                        }}
                        className={`w-full min-h-[58px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-all cursor-pointer tc-press ${
                          isActive
                            ? 'tc-gradient-soft border border-[var(--tc-border-strong)]'
                            : 'hover:bg-[var(--tc-surface-2)] border border-transparent'
                        }`}
                      >
                        <Avatar
                          name={title}
                          imageUrl={peerAvatarUrl}
                          color={peer?.avatarColor || chat.avatarColor}
                          size="lg"
                          isOnline={Boolean(peer?.isOnline)}
                          isSaved={chat.type === 'saved'}
                          isGroup={chat.type === 'group' || chat.type === 'channel'}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1 min-w-0">
                              <span className="text-[14px] font-semibold text-[var(--tc-text)] truncate">
                                {title}
                              </span>
                              {isPeerBirthdayToday && (
                                <Cake
                                  className="w-3.5 h-3.5 text-rose-500 shrink-0"
                                  aria-label={t.birthdaysTodayFriendShort}
                                />
                              )}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {isMuted && (
                                <BellOff className="w-2.5 h-2.5 text-[var(--tc-text-subtle)] shrink-0" />
                              )}
                              {isPinned && (
                                <Pin className="w-2.5 h-2.5 text-[var(--tc-accent-cyan)] fill-current shrink-0" />
                              )}
                              {chat.lastMessage && (
                                <span
                                  className={`text-[10.5px] font-mono-tabular shrink-0 ${
                                    chat.unreadCount > 0 && !isMuted
                                      ? 'text-[var(--tc-accent-cyan)] font-semibold'
                                      : 'text-[var(--tc-text-subtle)]'
                                  }`}
                                >
                                  {formatChatTime(chat.lastMessage.createdAt, lang)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <div className="text-[12.5px] truncate min-w-0 flex-1">
                              {isTypingHere ? (
                                <TypingIndicator
                                  typingUserIds={typingByChat[chat.id] || []}
                                  participants={chat.participants}
                                  currentUserId={currentUser.id}
                                  chatType={chat.type}
                                  t={t}
                                  compact
                                  className="text-[var(--tc-accent-cyan)] font-semibold"
                                />
                              ) : (
                                <span className="text-[var(--tc-text-muted)]">
                                  {formatMessagePreview(chat.lastMessage, t)}
                                </span>
                              )}
                            </div>
                            {chat.unreadCount > 0 && (
                              <span
                                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono-tabular font-bold flex items-center justify-center shrink-0 ${
                                  isMuted
                                    ? 'bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-text-muted)]'
                                    : 'tc-gradient-bg tc-shadow-glow text-white'
                                }`}
                              >
                                {chat.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      {chatFolder === 'archive' ? (
                        <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 flex items-center gap-1 absolute right-2 bottom-1.5 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleUnhideChat(chat.id);
                            }}
                            className="h-6 px-2 rounded-md bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] flex items-center gap-1 text-[10.5px] font-semibold text-[var(--tc-accent-cyan)] hover:opacity-90 cursor-pointer tc-press"
                            aria-label={t.unarchiveChatAction}
                            title={t.unarchiveChatAction}
                          >
                            <ArchiveRestore className="w-3 h-3" />
                            <span className="hidden sm:inline">{t.unarchiveChatAction}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 hidden md:flex items-center gap-1 absolute right-2 bottom-1.5 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleMuteChat(chat.id);
                            }}
                            className="w-6 h-6 rounded-md bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                            aria-label={isMuted ? t.unmuteChatAction : t.muteChatAction}
                            title={isMuted ? t.unmuteChatAction : t.muteChatAction}
                          >
                            {isMuted ? <Bell className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleTogglePinChat(chat.id);
                            }}
                            className="w-6 h-6 rounded-md bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                            aria-label={isPinned ? t.unpinChatAction : t.pinChatAction}
                            title={isPinned ? t.unpinChatAction : t.pinChatAction}
                          >
                            {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleHideChat(chat.id);
                            }}
                            className="w-6 h-6 rounded-md bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] cursor-pointer tc-press"
                            aria-label={t.archiveChatAction}
                            title={t.archiveChatAction}
                          >
                            <Archive className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      </div>
                    </SwipeToDeleteRow>
                  );
                })
              )}

              {chatSearch.trim().length >= 2 && (
                <div className="pt-2.5 mt-2 border-t border-[var(--tc-border)] space-y-1">
                  <div className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--tc-text-subtle)]">
                    {t.globalSearchMessagesTitle}
                  </div>
                  {globalSearchLoading ? (
                    <div className="px-3 py-3 text-xs text-[var(--tc-text-muted)]">...</div>
                  ) : globalSearchResults.filter(
                      (hit) => lockedUnlockedInSession || !lockedChatIdSet.has(hit.chatId),
                    ).length === 0 ? (
                    <div className="px-3 py-3 text-xs text-[var(--tc-text-muted)]">
                      {t.globalSearchNoMessages}
                    </div>
                  ) : (
                    globalSearchResults
                      .filter(
                        (hit) => lockedUnlockedInSession || !lockedChatIdSet.has(hit.chatId),
                      )
                      .map((hit) => (
                        <button
                          key={`${hit.chatId}:${hit.messageId}`}
                          type="button"
                          onClick={() => openChatSafely(hit.chatId, hit.messageId)}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-[var(--tc-surface-2)] text-left transition-colors cursor-pointer tc-press"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--tc-accent-cyan)] truncate">
                              {hit.chatTitle}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-[var(--tc-text-subtle)] shrink-0">
                              {formatChatTime(hit.createdAt, lang)}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--tc-text)] truncate mt-0.5">
                            <span className="font-semibold text-[var(--tc-text-muted)]">
                              {hit.senderName}:{' '}
                            </span>
                            <span>{hit.text}</span>
                          </div>
                        </button>
                      ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Floating Gradient "New Chat" Button (WhatsApp FAB size) */}
        {!showMobileChat && activeTab !== 'profile' && (
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            className="md:hidden fixed bottom-[68px] right-3.5 z-30 w-12 h-12 rounded-2xl tc-gradient-bg text-white tc-shadow-glow tc-press flex items-center justify-center cursor-pointer"
            aria-label={t.newChatButton}
            title={t.newChatButton}
          >
            <Plus className="w-5 h-5 stroke-[2.25]" />
          </button>
        )}

        {/* Mobile Bottom 3-Tab Navigation Bar (56px) */}
        {!showMobileChat && (
          <nav
            className="md:hidden fixed bottom-0 left-0 right-0 min-h-[56px] pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] z-30 bg-[var(--tc-surface)]/95 backdrop-blur-md border-t border-[var(--tc-border)] grid grid-cols-3 items-center"
            aria-label="Primary Navigation"
          >
            <button
              type="button"
              onClick={() => setActiveTab('chats')}
              className={`h-full min-h-[40px] flex flex-col items-center justify-center gap-0.5 relative cursor-pointer tc-press ${
                activeTab === 'chats' ? 'text-[var(--tc-accent-cyan)]' : 'text-[var(--tc-text-muted)]'
              }`}
            >
              <div
                className={`relative w-9 h-6 rounded-lg flex items-center justify-center transition-all ${
                  activeTab === 'chats' ? 'tc-gradient-bg text-white shadow-sm' : ''
                }`}
              >
                <MessageSquareText className="w-[17px] h-[17px]" />
                {totalUnread > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full tc-gradient-bg ring-2 ring-[var(--tc-surface)] text-white text-[9px] font-mono-tabular font-bold flex items-center justify-center">
                    {totalUnread}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-semibold leading-tight ${
                  activeTab === 'chats' ? 'text-[var(--tc-accent-cyan)] font-bold' : ''
                }`}
              >
                {t.chatsTab}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('calls')}
              className={`h-full min-h-[40px] flex flex-col items-center justify-center gap-0.5 cursor-pointer tc-press ${
                activeTab === 'calls' ? 'text-[var(--tc-accent-cyan)]' : 'text-[var(--tc-text-muted)]'
              }`}
            >
              <div
                className={`w-9 h-6 rounded-lg flex items-center justify-center transition-all ${
                  activeTab === 'calls' ? 'tc-gradient-bg text-white shadow-sm' : ''
                }`}
              >
                <Phone className="w-[17px] h-[17px]" />
              </div>
              <span
                className={`text-[10px] font-semibold leading-tight ${
                  activeTab === 'calls' ? 'text-[var(--tc-accent-cyan)] font-bold' : ''
                }`}
              >
                {t.callsTab}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('contacts')}
              className={`h-full min-h-[40px] flex flex-col items-center justify-center gap-0.5 cursor-pointer tc-press ${
                activeTab === 'contacts' ? 'text-[var(--tc-accent-cyan)]' : 'text-[var(--tc-text-muted)]'
              }`}
            >
              <div
                className={`w-9 h-6 rounded-lg flex items-center justify-center transition-all ${
                  activeTab === 'contacts' ? 'tc-gradient-bg text-white shadow-sm' : ''
                }`}
              >
                <Users className="w-[17px] h-[17px]" />
              </div>
              <span
                className={`text-[10px] font-semibold leading-tight ${
                  activeTab === 'contacts' ? 'text-[var(--tc-accent-cyan)] font-bold' : ''
                }`}
              >
                {t.contactsTab}
              </span>
            </button>
          </nav>
        )}
      </aside>

      {/* Main Conversation / Profile Pane */}
      <main
        className={`${
          showMobileChat ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col h-full min-h-0 min-w-0 overflow-hidden bg-[var(--tc-bg)]`}
      >
        {!activeChat && !assistantOpen && (
          <div className="md:hidden shrink-0">
            <WeatherBar lang={lang} t={t} />
          </div>
        )}
        {activeTab === 'profile' && !activeChat && !assistantOpen ? (
          <ProfileView
            user={currentUser}
            lang={lang}
            onChangeLang={handleChangeLang}
            theme={theme}
            onChangeTheme={handleChangeTheme}
            t={t}
            hiddenChats={hiddenChats}
            onUnhideChat={handleUnhideChat}
            onUserUpdated={handleCurrentUserUpdated}
            onLockAppNow={() => setPinLocked(true)}
            onApplyCloudSettings={handleApplyCloudSettings}
            onCheckForUpdate={handleCheckForUpdate}
            onApplyUpdate={handleApplyAppUpdate}
            pwaUpdateAvailable={pwaUpdateAvailable}
            onAccountDeleted={handleAccountDeleted}
            onOpenStarred={() => setStarredModalOpen(true)}
            onOpenBroadcasts={() => setBroadcastModalOpen(true)}
            onOpenDiscover={() => setDiscoverModalOpen(true)}
            onBack={() => setActiveTab('chats')}
            onLogout={handleLogout}
          />
        ) : assistantOpen ? (
          <AssistantChatView
            userId={currentUser.id}
            lang={lang}
            onBack={() => setAssistantOpen(false)}
          />
        ) : activeChat ? (
          <ChatWindow
            chat={activeChat}
            chats={visibleChats}
            currentUser={currentUser}
            lang={lang}
            t={t}
            isOffline={!isOnline}
            scrollToMessageId={jumpToMessageId}
            onScrolledToMessage={() => setJumpToMessageId(null)}
            queuedMessages={queuedMessages}
            onQueueOfflineMessage={handleQueueOfflineMessage}
            onRetryQueuedMessage={(localId) => void flushQueuedMessages(localId)}
            onRemoveQueuedMessage={handleRemoveQueuedMessage}
            typingUserIds={typingByChat[activeChat.id] || []}
            onBackMobile={() => setActiveChatId(null)}
            onEmitTyping={emitTyping}
            onMessagesLoaded={handleMessagesLoaded}
            onStartCall={handleStartCall}
            onStartGroupCall={handleStartGroupCall}
            groupCallState={groupCallStatesByChatId[activeChat.id] || null}
            onHideChat={handleHideChat}
            isChatPinned={pinnedChatIdSet.has(activeChat.id)}
            onTogglePinChat={handleTogglePinChat}
            isChatMuted={mutedChatIdSet.has(activeChat.id)}
            onToggleMuteChat={handleToggleMuteChat}
            isChatLocked={lockedChatIdSet.has(activeChat.id)}
            onToggleLockChat={handleToggleLockChat}
            onStartDirectChat={(uid) => {
              void createChat({ type: 'direct', participantIds: [uid] }).then((res) => {
                setChats((prev) =>
                  prev.some((c) => c.id === res.chat.id) ? prev : [res.chat, ...prev],
                );
                openChatSafely(res.chat.id);
              });
            }}
            onUpdateDisappearingTimer={handleUpdateDisappearingTimer}
            onChatUpdated={(updated) => {
              setChats((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            }}
            onChatRemoved={(cid) => {
              setChats((prev) => prev.filter((c) => c.id !== cid));
              setActiveChatId((p) => (p === cid ? null : p));
            }}
            onForwardComplete={(createdMsgs) => {
              if (createdMsgs.length === 0) return;
              setIncomingMessages((prev) => [...prev.slice(-80), ...createdMsgs]);
              setChats((prev) => {
                const byChatId = new Map<string, MessageItem>();
                for (const m of createdMsgs) {
                  byChatId.set(m.chatId, m);
                }
                return prev.map((c) => {
                  const latest = byChatId.get(c.id);
                  return latest
                    ? { ...c, lastMessage: latest, updatedAt: latest.createdAt }
                    : c;
                });
              });
            }}
            isPeerBlocked={Boolean(
              activeChat.type === 'direct' &&
                activeChat.participants.some(
                  (p) => p.id !== currentUser.id && blockedUserIdSet.has(p.id),
                ),
            )}
            onBlockContact={handleBlockContact}
            onUnblockContact={handleUnblockContact}
            incomingMessages={incomingMessages}
            updatedMessages={updatedMessages}
            deletedMessageIds={deletedMessageIds}
            reactionUpdates={reactionUpdates}
            peerBirthday={(() => {
              if (activeChat.type !== 'direct') return undefined;
              const p = activeChat.participants.find((u) => u.id !== currentUser.id);
              if (!p) return undefined;
              const dir =
                allDirectoryUsers.find((u) => u.id === p.id) ||
                contacts.find((u) => u.id === p.id);
              return p.birthday || dir?.birthday || localContactBirthdays[p.id];
            })()}
            onCongratulateBirthday={(targetUser) => {
              setBirthdayComposerTarget(targetUser);
              setBirthdaysModalOpen(true);
            }}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center px-8 tc-screen-enter">
            <div className="max-w-md w-full rounded-[28px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-8 tc-shadow-card flex flex-col items-center">
              <TajChatLogo size={68} className="mb-5 tc-logo-float tc-shadow-glow rounded-[20px]" />
              <h2 className="font-display text-2xl font-extrabold text-[var(--tc-text)] [text-wrap:balance]">
                {t.selectChatTitle}
              </h2>
              <p className="text-sm text-[var(--tc-text-muted)] mt-2 leading-relaxed">
                {t.selectChatSubtitle}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  className="min-h-[44px] px-5 rounded-xl tc-gradient-bg tc-shadow-glow tc-press text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <MessageSquarePlus className="w-4 h-4 shrink-0" />
                  <span>{t.newChatButton}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDiscoverModalOpen(true)}
                  className="min-h-[44px] px-4 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-sm font-semibold text-[var(--tc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap tc-press"
                >
                  <Compass className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span>{t.discoverTitle}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <NewChatModal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        t={t}
        directoryVersion={directoryVersion}
        onChatCreated={(chat) => {
          setChats((prev) => (prev.some((c) => c.id === chat.id) ? prev : [chat, ...prev]));
          setActiveChatId(chat.id);
          setActiveTab('chats');
        }}
      />

      <CallOverlay
        session={activeCall}
        t={t}
        sendWsMessage={sendWsMessage}
        registerSignalHandler={registerCallSignalHandler}
        onUpdateSession={setActiveCall}
        onClose={() => setActiveCall(null)}
      />

      <GroupCallOverlay
        session={activeGroupCall}
        groupCallState={activeGroupCall ? groupCallStatesByChatId[activeGroupCall.chatId] || null : null}
        currentUserId={currentUser.id}
        t={t}
        sendWsMessage={sendWsMessage}
        registerGroupSignalHandler={registerGroupSignalHandler}
        onClose={() => setActiveGroupCall(null)}
      />

      {inAppNotifToast && (
        <div
          role="status"
          onClick={() => {
            const targetId = inAppNotifToast.chatId;
            setInAppNotifToast(null);
            if (targetId) {
              setActiveTab('chats');
              setActiveChatId(targetId);
            }
          }}
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,390px)] rounded-2xl bg-[var(--tc-surface-elevated)]/95 backdrop-blur-md border border-[var(--tc-border-strong)] p-3 tc-shadow-card flex items-center gap-3 cursor-pointer tc-screen-enter"
        >
          <Avatar
            name={inAppNotifToast.avatarName}
            imageUrl={inAppNotifToast.avatarUrl}
            color={inAppNotifToast.avatarColor}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-[var(--tc-text)] truncate">
              {inAppNotifToast.title}
            </div>
            <div className="text-xs text-[var(--tc-text-muted)] truncate mt-0.5">
              {inAppNotifToast.body}
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInAppNotifToast(null);
            }}
            aria-label={t.closeButton}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {incomingGroupCallBanner && !activeGroupCall && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-80 z-50 rounded-2xl bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] p-3.5 tc-shadow-card flex items-center justify-between gap-3 tc-screen-enter">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl tc-gradient-bg text-white flex items-center justify-center shrink-0 animate-pulse">
              {incomingGroupCallBanner.mediaType === 'video' ? (
                <Video className="w-5 h-5" />
              ) : (
                <Phone className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--tc-text)] truncate">
                {incomingGroupCallBanner.chatTitle}
              </div>
              <div className="text-[11px] text-[var(--tc-text-muted)] truncate">
                {t.incomingGroupCall} · {incomingGroupCallBanner.caller.displayName}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleStartGroupCall(
                  incomingGroupCallBanner.chatId,
                  incomingGroupCallBanner.mediaType,
                )
              }
              className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              {t.groupCallJoinButton}
            </button>
            <button
              type="button"
              onClick={() => setIncomingGroupCallBanner(null)}
              className="w-9 h-9 rounded-xl text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] flex items-center justify-center cursor-pointer"
              aria-label={t.closeButton}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <NotificationPermissionModal
        open={notifModalOpen}
        loading={notifModalLoading}
        t={t}
        onEnable={() => void handleEnableNotifFromModal()}
        onLater={handleDismissNotifModal}
      />

      {inviteModalOpen && (() => {
        const origin = getPublicShareOrigin();
        const personalLink =
          currentUser?.username && origin
            ? `${origin}/?u=${encodeURIComponent(currentUser.username)}`
            : origin;
        return (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setInviteModalOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 tc-shadow-card tc-screen-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
                    {t.crossAppShareTitle}
                  </h2>
                  <p className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                    {t.crossAppShareHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press shrink-0"
                  aria-label={t.closeButton}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
                    {t.personalLinkLabel}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3 min-h-[44px]">
                      <Link2 className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                      <input
                        type="text"
                        readOnly
                        value={personalLink}
                        onFocus={(e) => e.currentTarget.select()}
                        className="w-full bg-transparent text-xs font-mono text-[var(--tc-text)] outline-none truncate"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(personalLink);
                          setPersonalInviteCopied(true);
                          window.setTimeout(() => setPersonalInviteCopied(false), 2000);
                        } catch {
                          // Ignore clipboard failure
                        }
                      }}
                      className="min-h-[44px] px-3.5 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer tc-press shrink-0 whitespace-nowrap"
                    >
                      {personalInviteCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{personalInviteCopied ? t.linkCopiedNotice : t.copyLinkButton}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
                    {t.appLinkLabel}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3 min-h-[42px] flex items-center">
                      <input
                        type="text"
                        readOnly
                        value={origin}
                        onFocus={(e) => e.currentTarget.select()}
                        className="w-full bg-transparent text-xs font-mono text-[var(--tc-text-muted)] outline-none truncate"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyInvite()}
                      className="min-h-[42px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] flex items-center gap-1.5 cursor-pointer tc-press shrink-0 whitespace-nowrap"
                    >
                      {inviteCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{inviteCopied ? t.inviteCopiedNotice : t.copyInviteButton}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(personalLink)}&text=${encodeURIComponent(t.inviteShareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-text)] flex items-center justify-center gap-1.5 tc-press"
                >
                  <Share className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                  <span>Telegram</span>
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${t.inviteShareText} ${personalLink}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-text)] flex items-center justify-center gap-1.5 tc-press"
                >
                  <Share className="w-3.5 h-3.5 text-emerald-500" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {linkApproveModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!linkApproveModal.busy) setLinkApproveModal(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-[var(--tc-text)]">
                  {t.linkDeviceApproveTitle}
                </h3>
                <p className="text-xs text-[var(--tc-text-muted)]">
                  @{currentUser.username}
                </p>
              </div>
            </div>

            {linkApproveModal.done ? (
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
                <Check className="w-4 h-4 shrink-0" />
                <span>{t.linkDeviceSuccessNotice}</span>
              </div>
            ) : (
              <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                {t.linkedDevicesSubtitle}
              </p>
            )}

            {linkApproveModal.error && (
              <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                {linkApproveModal.error}
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={linkApproveModal.busy}
                onClick={() => setLinkApproveModal(null)}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] cursor-pointer tc-press disabled:opacity-50"
              >
                {linkApproveModal.done ? t.closeButton : t.cancelButton}
              </button>
              {!linkApproveModal.done && (
                <button
                  type="button"
                  disabled={linkApproveModal.busy}
                  onClick={async () => {
                    setLinkApproveModal((prev) => (prev ? { ...prev, busy: true, error: '' } : prev));
                    try {
                      await approveQrLinkChallenge({ qrPayload: linkApproveModal.payload });
                      setLinkApproveModal((prev) =>
                        prev ? { ...prev, busy: false, done: true } : prev,
                      );
                    } catch {
                      setLinkApproveModal((prev) =>
                        prev
                          ? { ...prev, busy: false, error: t.linkDeviceErrorNotice }
                          : prev,
                      );
                    }
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold cursor-pointer tc-press disabled:opacity-60"
                >
                  {linkApproveModal.busy ? '...' : t.linkDeviceApproveConfirm}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {addContactOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAddContactOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[85vh] rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 flex flex-col gap-3.5 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[var(--tc-text)] truncate">
                    {t.addContactButton}
                  </h3>
                  <p className="text-[11px] text-[var(--tc-text-muted)] line-clamp-2">
                    {t.addContactModalSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddContactOpen(false)}
                aria-label={t.closeButton}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
              <button
                type="button"
                onClick={() => {
                  setAddContactTab('search');
                  setPhoneContactError('');
                }}
                className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer tc-press ${
                  addContactTab === 'search'
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                }`}
              >
                {t.addContactFindTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddContactTab('phones');
                  setPhoneContactError('');
                }}
                className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer tc-press ${
                  addContactTab === 'phones'
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                }`}
              >
                {t.addContactByPhonesTab}
              </button>
            </div>

            {addContactTab === 'search' ? (
              <>
                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    value={addContactQuery}
                    onChange={(e) => setAddContactQuery(e.target.value)}
                    placeholder={t.searchContactsPlaceholder}
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                  {addContactQuery && (
                    <button
                      type="button"
                      onClick={() => setAddContactQuery('')}
                      aria-label={t.closeButton}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-[180px]">
                  {addContactLoading ? (
                    <div className="py-10 text-center text-sm text-[var(--tc-text-muted)]">...</div>
                  ) : addContactResults.length === 0 ? (
                    <div className="py-8 text-center px-3 space-y-3">
                      <p className="text-xs font-semibold text-[var(--tc-text-muted)]">
                        {isPhoneSearchQuery(addContactQuery) ? t.phoneNotFoundTitle : t.noContactsTitle}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {isPhoneSearchQuery(addContactQuery) && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhoneContact1(addContactQuery.trim());
                              setPhoneContactError('');
                              setAddContactTab('phones');
                            }}
                            className="min-h-[40px] px-4 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tc-press"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>{t.addWithTwoPhonesButton}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setAddContactOpen(false);
                            setInviteModalOpen(true);
                          }}
                          className="min-h-[40px] px-4 rounded-xl tc-gradient-bg text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tc-press"
                        >
                          <Share className="w-3.5 h-3.5" />
                          <span>{t.inviteToTajChatButton}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    addContactResults.map((user) => {
                      const isSaved = (currentUser.contactIds || []).includes(user.id);
                      const isBusy = contactSavingId === user.id;
                      const userPhones =
                        user.maskedPhones && user.maskedPhones.length > 0
                          ? user.maskedPhones.join(' · ')
                          : user.maskedPhone;
                      return (
                        <div
                          key={user.id}
                          className="rounded-2xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] p-2.5 flex items-center gap-3"
                        >
                          <Avatar
                            name={user.displayName}
                            imageUrl={user.avatarUrl}
                            color={user.avatarColor}
                            size="md"
                            isOnline={user.isOnline}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                              {user.displayName}
                            </div>
                            <div className="text-xs text-[var(--tc-text-muted)] truncate">
                              @{user.username}
                              {userPhones ? ` · ${userPhones}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleSavedContact(user.id, user)}
                            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer tc-press shrink-0 ${
                              isSaved
                                ? 'tc-gradient-soft border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)]'
                                : 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                            }`}
                          >
                            {isSaved ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                            <span>{isSaved ? t.inContactsBadge : t.addToContactsAction}</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <form onSubmit={handleSavePhoneContact} className="space-y-3 overflow-y-auto pr-0.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1">
                    {t.contactNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={phoneContactName}
                    onChange={(e) => setPhoneContactName(e.target.value)}
                    placeholder={t.contactNamePlaceholder}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1">
                    {t.phone1Label}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      value={phoneContact1}
                      onChange={(e) => setPhoneContact1(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm font-mono-tabular text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1">
                    {t.phone2Label}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={phoneContact2}
                      onChange={(e) => setPhoneContact2(e.target.value)}
                      placeholder={t.secondaryPhonePlaceholder}
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm font-mono-tabular text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                    />
                  </div>
                </div>

                {phoneContactError && (
                  <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                    {phoneContactError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={phoneContactSaving}
                  className="w-full min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {phoneContactSaving ? '...' : t.savePhoneContactButton}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {contactBlockConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!contactBlockBusy) setContactBlockConfirm(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-block-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  contactBlockConfirm.mode === 'block'
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-emerald-500/15 text-emerald-500'
                }`}
              >
                {contactBlockConfirm.mode === 'block' ? (
                  <Ban className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3
                  id="contact-block-dialog-title"
                  className="text-base font-extrabold text-[var(--tc-text)] truncate"
                >
                  {contactBlockConfirm.mode === 'block'
                    ? t.blockContactAction
                    : t.unblockContactAction}
                </h3>
                <p className="text-xs text-[var(--tc-text-muted)] truncate">
                  {contactBlockConfirm.user.displayName}
                </p>
              </div>
            </div>

            <p className="text-sm text-[var(--tc-text-muted)] leading-relaxed">
              {contactBlockConfirm.mode === 'block'
                ? t.blockConfirmMessage
                : t.unblockConfirmMessage}
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={contactBlockBusy}
                onClick={() => setContactBlockConfirm(null)}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] transition-opacity cursor-pointer tc-press disabled:opacity-50"
              >
                {t.cancelButton}
              </button>
              <button
                type="button"
                disabled={contactBlockBusy}
                onClick={async () => {
                  if (contactBlockBusy) return;
                  setContactBlockBusy(true);
                  try {
                    if (contactBlockConfirm.mode === 'block') {
                      await handleBlockContact(contactBlockConfirm.user.id);
                    } else {
                      await handleUnblockContact(contactBlockConfirm.user.id);
                    }
                    setContactBlockConfirm(null);
                  } catch {
                    // Ignore transient failure
                  } finally {
                    setContactBlockBusy(false);
                  }
                }}
                className={`flex-1 min-h-[44px] px-4 rounded-2xl text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60 ${
                  contactBlockConfirm.mode === 'block'
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : 'tc-gradient-bg tc-shadow-glow'
                }`}
              >
                {contactBlockBusy
                  ? '...'
                  : contactBlockConfirm.mode === 'block'
                    ? t.blockContactAction
                    : t.unblockContactAction}
              </button>
            </div>
          </div>
        </div>
      )}
      {pinLocked && (
        <PinLockModal
          mode="unlock"
          userId={currentUser.id}
          t={t}
          onUnlocked={() => {
            setPinLocked(false);
            setLockedUnlockedInSession(false);
          }}
        />
      )}

      {lockedFolderPinPrompt && (
        <PinLockModal
          mode={lockedFolderPinPrompt}
          userId={currentUser.id}
          t={t}
          onCancel={() => {
            setLockedFolderPinPrompt(null);
            setPendingLockedChatOpen(null);
          }}
          onUnlocked={() => {
            setLockedFolderPinPrompt(null);
            setLockedUnlockedInSession(true);
            setChatFolder('locked');
            if (pendingLockedChatOpen) {
              setActiveTab('chats');
              setActiveChatId(pendingLockedChatOpen.chatId);
              if (pendingLockedChatOpen.messageId) {
                setJumpToMessageId(pendingLockedChatOpen.messageId);
              }
              setPendingLockedChatOpen(null);
            }
          }}
        />
      )}

      <StarredMessagesModal
        open={starredModalOpen}
        t={t}
        onClose={() => setStarredModalOpen(false)}
        onJumpToMessage={(cid, mid) => {
          setStarredModalOpen(false);
          openChatSafely(cid, mid);
        }}
        onMessageUnstarred={(cid, mid) => {
          setUpdatedMessages((prev) => [
            ...prev.slice(-80),
            ...(chatsRef.current
              .find((c) => c.id === cid)
              ?.lastMessage?.id === mid && chatsRef.current.find((c) => c.id === cid)?.lastMessage
              ? [
                  {
                    ...chatsRef.current.find((c) => c.id === cid)!.lastMessage!,
                    starredByUserIds: (
                      chatsRef.current.find((c) => c.id === cid)!.lastMessage!.starredByUserIds || []
                    ).filter((id) => id !== currentUser.id),
                  },
                ]
              : []),
          ]);
        }}
      />

      <BroadcastListsModal
        open={broadcastModalOpen}
        t={t}
        onClose={() => setBroadcastModalOpen(false)}
        onBroadcastSent={() => {
          void loadChats();
        }}
      />

      <CommunitiesChannelsModal
        open={discoverModalOpen}
        currentUserId={currentUser.id}
        myChats={chats}
        t={t}
        onClose={() => setDiscoverModalOpen(false)}
        onOpenChat={(openedChat) => {
          setChats((prev) =>
            prev.some((c) => c.id === openedChat.id)
              ? prev.map((c) => (c.id === openedChat.id ? openedChat : c))
              : [openedChat, ...prev],
          );
          openChatSafely(openedChat.id);
        }}
      />

      {/* Join Group/Channel Invite Preview Modal (?join=code) */}
      {joinModalState && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!joinModalState.joining) setJoinModalState(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[var(--tc-text)]">{t.joinGroupTitle}</h3>
              <button
                type="button"
                disabled={joinModalState.joining}
                onClick={() => setJoinModalState(null)}
                className="w-9 h-9 rounded-xl text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] flex items-center justify-center cursor-pointer"
                aria-label={t.closeButton}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {joinModalState.loading ? (
              <div className="py-8 text-center text-sm text-[var(--tc-text-muted)]">...</div>
            ) : joinModalState.error ? (
              <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-3 text-xs text-rose-400">
                {joinModalState.error}
              </div>
            ) : joinModalState.preview ? (
              <div className="flex items-center gap-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-3.5">
                <Avatar
                  name={joinModalState.preview.title}
                  color={joinModalState.preview.avatarColor}
                  size="lg"
                  isGroup
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                    {joinModalState.preview.title}
                  </div>
                  <div className="text-xs text-[var(--tc-text-muted)] mt-0.5">
                    {joinModalState.preview.participantCount} {t.joinMembersCount}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={joinModalState.joining}
                onClick={() => setJoinModalState(null)}
                className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] cursor-pointer"
              >
                {t.cancelButton}
              </button>
              {joinModalState.preview && (
                <button
                  type="button"
                  disabled={joinModalState.joining}
                  onClick={async () => {
                    if (!joinModalState.preview || joinModalState.joining) return;
                    setJoinModalState((prev) => (prev ? { ...prev, joining: true, error: '' } : prev));
                    try {
                      const res = await joinChatByInvite(joinModalState.code);
                      setChats((prev) =>
                        prev.some((c) => c.id === res.chat.id)
                          ? prev.map((c) => (c.id === res.chat.id ? res.chat : c))
                          : [res.chat, ...prev],
                      );
                      setActiveTab('chats');
                      setActiveChatId(res.chat.id);
                      setJoinModalState(null);
                    } catch {
                      setJoinModalState((prev) =>
                        prev ? { ...prev, joining: false, error: t.inviteInvalidNotice } : prev,
                      );
                    }
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {joinModalState.joining ? '...' : t.joinGroupAction}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profile QR Link Modal (?u=username) */}
      {profilePreviewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!profilePreviewModal.opening) setProfilePreviewModal(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center gap-3.5">
              <Avatar
                name={profilePreviewModal.user.displayName}
                imageUrl={profilePreviewModal.user.avatarUrl}
                color={profilePreviewModal.user.avatarColor}
                size="lg"
                isOnline={Boolean(profilePreviewModal.user.isOnline)}
              />
              <div className="min-w-0 flex-1">
                <div className="text-base font-extrabold text-[var(--tc-text)] truncate">
                  {profilePreviewModal.user.displayName}
                </div>
                <div className="text-xs font-mono-tabular text-[var(--tc-accent-cyan)] truncate">
                  @{profilePreviewModal.user.username}
                </div>
                {profilePreviewModal.user.bio && (
                  <div className="text-xs text-[var(--tc-text-muted)] mt-1 line-clamp-2">
                    {profilePreviewModal.user.bio}
                  </div>
                )}
                {(() => {
                  const previewBday =
                    profilePreviewModal.user.birthday ||
                    localContactBirthdays[profilePreviewModal.user.id];
                  const previewDisplay = previewBday ? formatBirthdayDisplay(previewBday, lang) : '';
                  const previewToday = previewBday ? getDaysUntilBirthday(previewBday) === 0 : false;
                  if (!previewDisplay) return null;
                  return (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-500">
                      <Cake className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {previewDisplay}
                        {previewToday ? ` · ${t.birthdaysTodayFriendShort}` : ''}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>

            {(() => {
              const previewBday =
                profilePreviewModal.user.birthday ||
                localContactBirthdays[profilePreviewModal.user.id];
              const previewToday = previewBday ? getDaysUntilBirthday(previewBday) === 0 : false;
              if (!previewToday || profilePreviewModal.user.id === currentUser.id) return null;
              return (
                <button
                  type="button"
                  onClick={() => {
                    const target = profilePreviewModal.user;
                    setProfilePreviewModal(null);
                    setBirthdayComposerTarget(target);
                    setBirthdaysModalOpen(true);
                  }}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{t.birthdaysCongratulateAction}</span>
                </button>
              );
            })()}

            <div className="flex flex-wrap items-center gap-2">
              {profilePreviewModal.user.id !== currentUser.id && (
                <button
                  type="button"
                  disabled={profilePreviewModal.opening || contactSavingId === profilePreviewModal.user.id}
                  onClick={() => void handleToggleSavedContact(profilePreviewModal.user.id, profilePreviewModal.user)}
                  className={`min-h-[44px] px-3.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer tc-press ${
                    (currentUser.contactIds || []).includes(profilePreviewModal.user.id)
                      ? 'tc-gradient-soft border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)]'
                      : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)] text-[var(--tc-text)]'
                  }`}
                >
                  {(currentUser.contactIds || []).includes(profilePreviewModal.user.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.inContactsBadge}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.addToContactsAction}</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                disabled={profilePreviewModal.opening}
                onClick={() => setProfilePreviewModal(null)}
                className="min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-sm font-semibold text-[var(--tc-text)] cursor-pointer"
              >
                {t.cancelButton}
              </button>
              <button
                type="button"
                disabled={profilePreviewModal.opening}
                onClick={async () => {
                  if (profilePreviewModal.opening) return;
                  setProfilePreviewModal((prev) => (prev ? { ...prev, opening: true } : prev));
                  try {
                    const res = await createChat({
                      type: 'direct',
                      participantIds: [profilePreviewModal.user.id],
                    });
                    setChats((prev) =>
                      prev.some((c) => c.id === res.chat.id) ? prev : [res.chat, ...prev],
                    );
                    setActiveTab('chats');
                    setActiveChatId(res.chat.id);
                    setProfilePreviewModal(null);
                  } catch {
                    setProfilePreviewModal((prev) => (prev ? { ...prev, opening: false } : prev));
                  }
                }}
                className="flex-1 min-w-[120px] min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {profilePreviewModal.opening ? '...' : t.openProfileAction}
              </button>
            </div>
          </div>
        </div>
      )}

      {qrContactModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrContactModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setQrContactModalOpen(false)}
                aria-label={t.closeButton}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <QrContactFinder
              t={t}
              mode="in-app"
              savedContactIds={currentUser.contactIds || []}
              busyContactId={contactSavingId}
              onToggleSavedContact={(u) => void handleToggleSavedContact(u.id, u)}
              onStartChat={(u) => {
                setQrContactModalOpen(false);
                void handleStartContactChat(u);
              }}
            />
          </div>
        </div>
      )}

      <MenuQrModal
        open={menuQrModalOpen}
        user={currentUser}
        t={t}
        onClose={() => setMenuQrModalOpen(false)}
      />

      <RatesSettingsModal
        open={ratesModalOpen}
        lang={lang}
        onClose={() => setRatesModalOpen(false)}
      />

      {appMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
          onClick={() => setAppMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-[min(94vw,420px)] h-full bg-[var(--tc-surface)] border-l border-[var(--tc-border)] flex flex-col tc-shadow-card tc-screen-enter"
          >
            <div className="p-4 border-b border-[var(--tc-border)] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <Avatar
                  name={currentUser.displayName}
                  imageUrl={currentUser.avatarUrl}
                  color={currentUser.avatarColor}
                  size="lg"
                  isOnline
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-[var(--tc-text)] truncate">
                    {currentUser.displayName}
                  </div>
                  <div className="text-xs font-mono-tabular text-[var(--tc-accent-cyan)] truncate">
                    @{currentUser.username}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAppMenuOpen(false)}
                aria-label={t.closeButton}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setMenuQrModalOpen(true);
                }}
                className="w-full min-h-[48px] px-3.5 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <div className="w-9 h-9 rounded-xl tc-gradient-bg text-white flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                    {t.qrLoginTab}
                  </div>
                  <div className="text-[11px] text-[var(--tc-text-muted)] truncate">
                    {t.myQrOpenButton} · {t.linkDeviceButton}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setQrContactModalOpen(true);
                }}
                className="w-full min-h-[48px] px-3.5 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <div className="w-9 h-9 rounded-xl tc-gradient-bg text-white flex items-center justify-center shrink-0">
                  <ScanLine className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                    {t.qrFindTab}
                  </div>
                  <div className="text-[11px] text-[var(--tc-text-muted)] truncate">
                    {t.qrFindTitle}
                  </div>
                </div>
              </button>

              <div className="my-2 border-t border-[var(--tc-border)]" />

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setActiveChatId(null);
                  setActiveTab('chats');
                  setAssistantOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center justify-between gap-2.5 cursor-pointer tc-press"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Sparkles className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                    {(ASSISTANT_COPY[lang] || ASSISTANT_COPY.ru).name}
                  </span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] shrink-0">
                  AI
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setNewChatOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <MessageSquarePlus className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.newChatButton}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setActiveTab('contacts');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <Users className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.contactsTab}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setBirthdaysModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center justify-between gap-2.5 cursor-pointer tc-press"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Cake className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                    {t.birthdaysTitle}
                  </span>
                </span>
                {(todayBirthdayEntries.length > 0 || isMyBirthdayToday) && (
                  <span className="px-2 py-0.5 rounded-full tc-gradient-bg text-white text-[10px] font-bold font-mono-tabular shrink-0">
                    {Math.max(1, todayBirthdayEntries.length)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setStarredModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <Star className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.starredMessagesTitle}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setActiveTab('chats');
                  setChatFolder((prev) => (prev === 'archive' ? 'all' : 'archive'));
                }}
                className={`w-full min-h-[44px] px-3.5 rounded-2xl text-left flex items-center justify-between gap-3 cursor-pointer tc-press ${
                  activeTab === 'chats' && chatFolder === 'archive'
                    ? 'bg-[var(--tc-surface-2)]'
                    : 'hover:bg-[var(--tc-surface-2)]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Archive className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                    {t.folderArchive}
                  </span>
                </span>
                {folderCounts.archive > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-text-2)] text-[10px] font-bold font-mono-tabular shrink-0">
                    {folderCounts.archive}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setActiveTab('chats');
                  if (!lockedUnlockedInSession) {
                    setPendingLockedChatOpen(null);
                    setLockedFolderPinPrompt(
                      hasSavedPin(currentUser.id) ? 'unlock' : 'setup',
                    );
                    return;
                  }
                  setChatFolder((prev) => (prev === 'locked' ? 'all' : 'locked'));
                }}
                className={`w-full min-h-[44px] px-3.5 rounded-2xl text-left flex items-center justify-between gap-3 cursor-pointer tc-press ${
                  activeTab === 'chats' && chatFolder === 'locked'
                    ? 'bg-[var(--tc-surface-2)]'
                    : 'hover:bg-[var(--tc-surface-2)]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Lock className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                    {t.folderLocked}
                  </span>
                </span>
                {folderCounts.locked > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-text-2)] text-[10px] font-bold font-mono-tabular shrink-0">
                    {folderCounts.locked}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setDiscoverModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <Compass className="w-4 h-4 text-sky-500 shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.discoverTitle}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setInviteCopied(false);
                  setPersonalInviteCopied(false);
                  setInviteModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <Share2 className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.inviteToTajChatButton}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setRatesModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {TICKER_LABELS[lang].menuTitle}
                </span>
              </button>

              <div className="my-2 border-t border-[var(--tc-border)]" />

              {/* Full Profile & Settings embedded inside three-dots menu */}
              <ProfileView
                embedded
                user={currentUser}
                lang={lang}
                onChangeLang={handleChangeLang}
                theme={theme}
                onChangeTheme={handleChangeTheme}
                t={t}
                hiddenChats={hiddenChats}
                onUnhideChat={handleUnhideChat}
                onUserUpdated={handleCurrentUserUpdated}
                onLockAppNow={() => {
                  setAppMenuOpen(false);
                  setPinLocked(true);
                }}
                onApplyCloudSettings={handleApplyCloudSettings}
                onCheckForUpdate={handleCheckForUpdate}
                onApplyUpdate={handleApplyAppUpdate}
                pwaUpdateAvailable={pwaUpdateAvailable}
                onAccountDeleted={() => {
                  setAppMenuOpen(false);
                  handleAccountDeleted();
                }}
                onOpenStarred={() => {
                  setAppMenuOpen(false);
                  setStarredModalOpen(true);
                }}
                onOpenBroadcasts={() => {
                  setAppMenuOpen(false);
                  setBroadcastModalOpen(true);
                }}
                onOpenDiscover={() => {
                  setAppMenuOpen(false);
                  setDiscoverModalOpen(true);
                }}
                onLogout={() => {
                  setAppMenuOpen(false);
                  void handleLogout();
                }}
              />

              <div className="my-2 border-t border-[var(--tc-border)]" />

              {!isStandalone && (
                <button
                  type="button"
                  onClick={() => {
                    setAppMenuOpen(false);
                    void handleDownloadAppClick();
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-left flex items-center gap-3 cursor-pointer tc-press"
                >
                  <Download className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-sm font-bold text-[var(--tc-text)] truncate">
                    {t.installAppButton}
                  </span>
                </button>
              )}

              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={menuUpdateStatus === 'checking'}
                  onClick={async () => {
                    if (pwaUpdateAvailable) {
                      setAppMenuOpen(false);
                      await handleApplyAppUpdate();
                      return;
                    }
                    setMenuUpdateStatus('checking');
                    try {
                      const found = await handleCheckForUpdate();
                      if (found) {
                        setMenuUpdateStatus('idle');
                        setAppMenuOpen(false);
                        await handleApplyAppUpdate();
                      } else {
                        setMenuUpdateStatus('up-to-date');
                      }
                    } catch {
                      setMenuUpdateStatus('up-to-date');
                    }
                  }}
                  className={`w-full min-h-[44px] px-3.5 rounded-2xl text-left flex items-center justify-between gap-2.5 cursor-pointer tc-press disabled:opacity-60 ${
                    pwaUpdateAvailable
                      ? 'tc-gradient-soft border border-[var(--tc-border-strong)]'
                      : 'hover:bg-[var(--tc-surface-2)]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <RefreshCw
                      className={`w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 ${
                        menuUpdateStatus === 'checking' ? 'animate-spin' : ''
                      }`}
                    />
                    <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                      {menuUpdateStatus === 'checking'
                        ? t.pwaCheckingUpdateNotice
                        : t.pwaUpdateAppAction}
                    </span>
                  </span>
                  {pwaUpdateAvailable && (
                    <span className="px-2 py-0.5 rounded-full tc-gradient-bg text-white text-[10px] font-bold shrink-0">
                      {t.pwaUpdateButton}
                    </span>
                  )}
                </button>

                {menuUpdateStatus === 'up-to-date' && !pwaUpdateAvailable && (
                  <div className="px-3.5 py-1.5 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium leading-snug">
                      {t.pwaUpToDateNotice}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppMenuOpen(false);
                        void handleApplyAppUpdate();
                      }}
                      className="px-2.5 py-1 rounded-lg tc-gradient-bg text-white text-[10.5px] font-bold shrink-0 cursor-pointer tc-press"
                    >
                      {t.pwaUpdateButton}
                    </button>
                  </div>
                )}
              </div>

              <div className="my-2 border-t border-[var(--tc-border)]" />

              {/* Google Cloud Sync */}
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setCloudNotice('');
                  setCloudError('');
                  setCloudSyncModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center justify-between gap-2.5 cursor-pointer tc-press"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Cloud className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                    {t.cloudSyncTitle}
                  </span>
                </span>
                {cloudUser?.email && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                )}
              </button>

              {/* Help & Feedback */}
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setHelpModalOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <HelpCircle className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.helpFeedbackTitle}
                </span>
              </button>

              {/* Privacy Policy */}
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setMenuLegalModalTab('privacy');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.privacyPolicyLink}
                </span>
              </button>

              {/* Terms of Service */}
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setMenuLegalModalTab('terms');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <FileText className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.termsOfServiceLink}
                </span>
              </button>

              {/* Delete Account */}
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  setMenuLegalModalTab('delete-account');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-red-500/12 text-left flex items-center gap-3 cursor-pointer tc-press"
              >
                <Trash2 className="w-4 h-4 text-red-500 shrink-0" />
                <span className="text-sm font-semibold text-red-600 dark:text-red-300 truncate">
                  {t.deleteAccountLink}
                </span>
              </button>

              <div className="my-2 border-t border-[var(--tc-border)]" />

              {/* Logout */}
              <button
                type="button"
                onClick={() => {
                  setAppMenuOpen(false);
                  void handleLogout();
                }}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/30 text-red-600 dark:text-red-300 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{t.logoutButton}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Cloud Sync Modal (opened from three-dots menu) */}
      {cloudSyncModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCloudSyncModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[var(--tc-text)] truncate">
                    {t.cloudSyncTitle}
                  </h2>
                  <p className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed truncate">
                    {cloudUser?.email ? cloudUser.email : t.cloudSyncHint}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCloudSyncModalOpen(false)}
                aria-label={t.closeButton}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cloudNotice && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                <Check className="w-4 h-4 shrink-0" />
                <span>{cloudNotice}</span>
              </div>
            )}

            {cloudError && (
              <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                {cloudError}
              </div>
            )}

            {!cloudUser ? (
              <button
                type="button"
                disabled={cloudBusy}
                onClick={async () => {
                  setCloudBusy(true);
                  setCloudNotice('');
                  setCloudError('');
                  try {
                    const fbUser = await signInWithGoogleCloud();
                    await saveUserCloudSettings(fbUser.uid, {
                      tajchatUserId: currentUser.id,
                      preferredLang: lang,
                      themeMode: theme,
                      appIconVariant:
                        currentUser.appearanceSettings?.appIconVariant || getSavedAppIconVariant(),
                      wallpaper: currentUser.appearanceSettings?.wallpaper || 'aurora',
                      fontSize: currentUser.appearanceSettings?.fontSize || 'medium',
                      showContactPhotoWatermark:
                        currentUser.appearanceSettings?.showContactPhotoWatermark ?? false,
                      mutedChatIds: currentUser.mutedChatIds || [],
                    });
                    setCloudNotice(t.cloudSyncSavedNotice);
                  } catch {
                    setCloudError(t.cloudSyncErrorNotice);
                  } finally {
                    setCloudBusy(false);
                  }
                }}
                className="w-full min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
              >
                <Cloud className="w-4 h-4" />
                <span>{cloudBusy ? '...' : t.cloudSyncConnectButton}</span>
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={async () => {
                    setCloudBusy(true);
                    setCloudNotice('');
                    setCloudError('');
                    try {
                      await saveUserCloudSettings(cloudUser.uid, {
                        tajchatUserId: currentUser.id,
                        preferredLang: lang,
                        themeMode: theme,
                        appIconVariant:
                          currentUser.appearanceSettings?.appIconVariant || getSavedAppIconVariant(),
                        wallpaper: currentUser.appearanceSettings?.wallpaper || 'aurora',
                        fontSize: currentUser.appearanceSettings?.fontSize || 'medium',
                        showContactPhotoWatermark:
                          currentUser.appearanceSettings?.showContactPhotoWatermark ?? false,
                        mutedChatIds: currentUser.mutedChatIds || [],
                      });
                      setCloudNotice(t.cloudSyncSavedNotice);
                    } catch {
                      setCloudError(t.cloudSyncErrorNotice);
                    } finally {
                      setCloudBusy(false);
                    }
                  }}
                  className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold cursor-pointer tc-press disabled:opacity-60"
                >
                  {cloudBusy ? '...' : t.cloudSyncNowButton}
                </button>

                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={async () => {
                    setCloudBusy(true);
                    setCloudNotice('');
                    setCloudError('');
                    try {
                      const loaded = await loadUserCloudSettings(cloudUser.uid);
                      if (!loaded) {
                        setCloudNotice(t.cloudSyncEmptyNotice);
                      } else {
                        await handleApplyCloudSettings(loaded);
                        setCloudNotice(t.cloudSyncRestoredNotice);
                      }
                    } catch {
                      setCloudError(t.cloudSyncErrorNotice);
                    } finally {
                      setCloudBusy(false);
                    }
                  }}
                  className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] cursor-pointer tc-press disabled:opacity-60"
                >
                  {t.cloudSyncRestoreButton}
                </button>

                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={async () => {
                    setCloudBusy(true);
                    setCloudNotice('');
                    setCloudError('');
                    try {
                      await signOutGoogleCloud();
                    } finally {
                      setCloudBusy(false);
                    }
                  }}
                  className="min-h-[44px] px-3.5 rounded-2xl bg-red-500/12 border border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/20 cursor-pointer tc-press disabled:opacity-60"
                >
                  {t.cloudSyncDisconnectButton}
                </button>
              </div>
            )}

            <p className="text-[11px] text-[var(--tc-text-muted)] leading-relaxed pt-2 border-t border-[var(--tc-border)]">
              {t.dbReadyNote}
            </p>
          </div>
        </div>
      )}

      <HelpFeedbackModal
        open={helpModalOpen}
        lang={lang}
        t={t}
        onClose={() => setHelpModalOpen(false)}
      />

      {menuLegalModalTab && (
        <LegalDocsView
          mode="modal"
          initialTab={menuLegalModalTab}
          lang={lang}
          onChangeLang={handleChangeLang}
          t={t}
          currentUser={currentUser}
          onAccountDeleted={() => {
            setMenuLegalModalTab(null);
            handleAccountDeleted();
          }}
          onClose={() => setMenuLegalModalTab(null)}
        />
      )}
      <BirthdaysModal
        open={birthdaysModalOpen}
        onClose={() => {
          setBirthdaysModalOpen(false);
          setBirthdayComposerTarget(null);
        }}
        currentUser={currentUser}
        contacts={birthdayContacts}
        lang={lang}
        t={t}
        localBirthdays={localContactBirthdays}
        onSaveLocalBirthday={handleSaveLocalBirthday}
        onRemoveLocalBirthday={handleRemoveLocalBirthday}
        onMyBirthdayUpdated={handleCurrentUserUpdated}
        onCongratulate={handleSendBirthdayGreeting}
        initialTargetUser={birthdayComposerTarget}
      />

      {selfBirthdayModalOpen && isMyBirthdayToday && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelfBirthdayModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] p-6 text-center space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl tc-gradient-bg tc-shadow-glow text-white flex items-center justify-center">
              <PartyPopper className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-[var(--tc-text)]">
                {t.birthdaysAppCongratsTitle.replace('{name}', currentUser.displayName)}
              </h3>
              {currentUser.birthday && getTurningAge(currentUser.birthday) !== null && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)]">
                  <Cake className="w-3.5 h-3.5" />
                  <span>
                    {t.birthdaysTurnsAge.replace(
                      '{age}',
                      String(getTurningAge(currentUser.birthday)),
                    )}
                  </span>
                </div>
              )}
              <p className="text-xs sm:text-sm text-[var(--tc-text-muted)] leading-relaxed">
                {t.birthdaysAppCongratsBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelfBirthdayModalOpen(false)}
              className="w-full min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
            >
              <Gift className="w-4 h-4" />
              <span>{t.birthdaysAppCongratsThanks}</span>
            </button>
          </div>
        </div>
      )}

      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        t={t}
        isIOS={isIOS}
        isAndroid={isAndroid}
        canInstallNative={canInstallNative}
        onPromptInstall={promptInstall}
      />

      {/* Press-and-Hold Contact / Chat Action Sheet */}
      {longPressMenu && (() => {
        const isChat = longPressMenu.kind === 'chat';
        const chatItem = isChat ? longPressMenu.chat : null;
        const contactItem = !isChat
          ? longPressMenu.contact
          : chatItem && chatItem.type === 'direct'
            ? chatItem.participants.find((p) => p.id !== currentUser.id)
            : undefined;
        const existingDirectChat = contactItem
          ? chats.find((c) => c.type === 'direct' && c.participants.some((p) => p.id === contactItem.id))
          : undefined;
        const targetChat = chatItem || existingDirectChat;
        const isPinnedNow = targetChat ? pinnedChatIdSet.has(targetChat.id) : false;
        const title = chatItem
          ? getChatDisplayTitle(chatItem, currentUser.id, t)
          : contactItem?.displayName || '';
        const subtitle = chatItem
          ? formatMessagePreview(chatItem.lastMessage, t)
          : contactItem?.username
            ? `@${contactItem.username}`
            : '';

        return (
          <div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onClick={() => setLongPressMenu(null)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-[var(--tc-surface)] border border-[var(--tc-border)] shadow-2xl overflow-hidden tc-screen-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-[var(--tc-border)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={title}
                    imageUrl={contactItem?.avatarUrl}
                    color={contactItem?.avatarColor || chatItem?.avatarColor || '#0D9488'}
                    size="md"
                    isOnline={Boolean(contactItem?.isOnline)}
                    isSaved={chatItem?.type === 'saved'}
                    isGroup={chatItem?.type === 'group' || chatItem?.type === 'channel'}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--tc-text)] truncate">{title}</div>
                    {subtitle && (
                      <div className="text-[11.5px] text-[var(--tc-text-muted)] truncate">
                        {subtitle}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLongPressMenu(null)}
                  aria-label={t.closeButton}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-2 space-y-1">
                {/* 1. Pin / Unpin (places #1 directly after Помощник) */}
                <button
                  type="button"
                  onClick={() => {
                    setLongPressMenu(null);
                    if (chatItem) {
                      if (hiddenChatIdSet.has(chatItem.id)) {
                        void handleUnhideChat(chatItem.id).then(() => handleTogglePinChat(chatItem.id));
                      } else {
                        void handleTogglePinChat(chatItem.id);
                      }
                      setActiveTab('chats');
                      setChatFolder('all');
                    } else if (contactItem) {
                      void handlePinContactToTop(contactItem);
                    }
                  }}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
                >
                  {isPinnedNow ? (
                    <PinOff className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  ) : (
                    <Pin className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-[var(--tc-text)]">
                    {isPinnedNow ? t.chatActionUnpinContact : t.chatActionPinContact}
                  </span>
                </button>

                {/* 2. Reply */}
                <button
                  type="button"
                  onClick={() => {
                    setLongPressMenu(null);
                    setAssistantOpen(false);
                    if (chatItem) {
                      setActiveChatId(chatItem.id);
                      setActiveTab('chats');
                    } else if (contactItem) {
                      void handleStartContactChat(contactItem);
                    }
                  }}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
                >
                  <Reply className="w-4 h-4 text-sky-500 shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)]">
                    {t.chatActionReply}
                  </span>
                </button>

                {/* 3. Forward / Share */}
                <button
                  type="button"
                  onClick={() => {
                    setLongPressMenu(null);
                    const origin = getPublicShareOrigin();
                    if (contactItem?.username) {
                      const shareUrl = `${origin}/?u=${encodeURIComponent(contactItem.username)}`;
                      const text = chatItem?.lastMessage?.text
                        ? `${title}: ${chatItem.lastMessage.text}`
                        : `${title} (@${contactItem.username})`;
                      void handleShareForwardPayload(title, text, shareUrl);
                    } else {
                      const text = chatItem?.lastMessage?.text
                        ? `${title}: ${chatItem.lastMessage.text}`
                        : title;
                      void handleShareForwardPayload(title, text, origin);
                    }
                  }}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
                >
                  <Forward className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="text-sm font-semibold text-[var(--tc-text)]">
                    {t.chatActionForward}
                  </span>
                </button>

                {/* 4. Hide Contact */}
                {(!chatItem || chatItem.type !== 'saved') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLongPressMenu(null);
                      if (chatItem) {
                        void handleHideChat(chatItem.id);
                      } else if (existingDirectChat) {
                        void handleHideChat(existingDirectChat.id);
                      } else if (contactItem && (currentUser.contactIds || []).includes(contactItem.id)) {
                        void handleToggleSavedContact(contactItem.id, contactItem);
                      }
                    }}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl hover:bg-[var(--tc-surface-2)] text-left flex items-center gap-3 cursor-pointer tc-press"
                  >
                    <EyeOff className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-sm font-semibold text-[var(--tc-text)]">
                      {t.chatActionHide}
                    </span>
                  </button>
                )}

                {/* 5. Delete */}
                {(!chatItem || chatItem.type !== 'saved') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLongPressMenu(null);
                      if (chatItem) {
                        void handleHideChat(chatItem.id);
                      } else if (contactItem) {
                        if ((currentUser.contactIds || []).includes(contactItem.id)) {
                          void handleToggleSavedContact(contactItem.id, contactItem);
                        } else if (existingDirectChat) {
                          void handleHideChat(existingDirectChat.id);
                        }
                      }
                    }}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl hover:bg-rose-500/12 text-left flex items-center gap-3 cursor-pointer tc-press"
                  >
                    <Trash2 className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                      {t.chatActionDelete}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Brief floating toast confirmation */}
      {actionToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[var(--tc-surface)] border border-[var(--tc-border-strong)] shadow-xl text-xs font-bold text-[var(--tc-text)] pointer-events-none tc-screen-enter">
          {actionToast}
        </div>
      )}
    </div>
  );
}
