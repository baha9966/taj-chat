import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Ban,
  Bell,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  Globe,
  HelpCircle,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  MessageSquareCode,
  Monitor,
  Moon,
  Palette,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Share,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ApiError,
  approveQrLinkChallenge,
  changeAccountPassword,
  fetchBlockedUsers,
  fetchMySessions,
  logoutOtherSessions,
  requestBindPhoneCode,
  terminateSession,
  unblockContact,
  updateBusinessProfile,
  updateMyProfile,
  uploadMediaDataUrl,
  uploadRawMediaFile,
  verifyBindPhoneCode,
} from '../api/client';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { TranslationDict } from '../i18n/translations';
import { InstallAppModal } from './InstallAppModal';
import type {
  AppIconVariant,
  AppearanceSettings,
  BusinessProfile,
  ChatSummary,
  ChatWallpaperId,
  Language,
  MessageFontSize,
  NotificationSettings,
  PrivacyLevel,
  PrivacySettings,
  SelfUser,
  ThemeMode,
  UserPublic,
  UserSessionItem,
} from '../types';
import {
  APP_ICON_VARIANTS,
  getSavedAppIconVariant,
  saveAppIconVariant,
} from '../utils/appIcon';
import { normalizePhone } from '../utils/phone';
import { getPublicShareOrigin } from '../utils/publicOrigin';
import {
  ensurePushSubscription,
  getActivePushSubscription,
  getNotificationPermission,
  isPushSupported,
  type BrowserPushPermission,
} from '../utils/pushClient';
import {
  getSoundPrefs,
  playIncomingMessageSound,
  saveSoundPrefs,
  showLocalBrowserNotification,
  triggerVibration,
  type LocalSoundPreferences,
  type SoundToneId,
} from '../utils/soundEngine';
import { Avatar } from './Avatar';
import { HelpFeedbackModal } from './HelpFeedbackModal';
import { LegalDocsView, type LegalDocTab } from './LegalDocsView';
import { clearSavedPin, hasSavedPin, PinLockModal } from './PinLockModal';
import { QrInviteModal } from './QrInviteModal';
import {
  clearSavedPasskey,
  hasSavedPasskey,
  isPlatformBiometricSupported,
  registerPlatformPasskey,
} from '../utils/webauthn';
import {
  loadUserCloudSettings,
  saveUserCloudSettings,
  signInWithGoogleCloud,
  signOutGoogleCloud,
  subscribeCloudAuth,
  type UserCloudSettings,
} from '../lib/firebase';
import type { User as FirebaseAuthUser } from 'firebase/auth';

interface ProfileViewProps {
  user: SelfUser;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  t: TranslationDict;
  hiddenChats: ChatSummary[];
  onUnhideChat: (chatId: string) => Promise<void>;
  onUserUpdated: (user: SelfUser) => void;
  onLockAppNow?: () => void;
  onApplyCloudSettings?: (settings: UserCloudSettings) => Promise<void>;
  onCheckForUpdate?: () => Promise<boolean>;
  onApplyUpdate?: () => Promise<void>;
  pwaUpdateAvailable?: boolean;
  onAccountDeleted?: () => void;
  onBack?: () => void;
  onLogout: () => void;
}

function getHiddenChatTitle(chat: ChatSummary, currentUserId: string, t: TranslationDict): string {
  if (chat.type === 'saved') return t.savedMessagesTitle;
  if (chat.type === 'group') return chat.title || t.groupChatMode;
  if (chat.type === 'channel') return chat.title || t.channelChatMode;
  const peer = chat.participants.find((p) => p.id !== currentUserId) || chat.participants[0];
  return peer?.displayName || t.appName;
}

function getHiddenChatPreview(chat: ChatSummary, t: TranslationDict): string {
  const msg = chat.lastMessage;
  if (!msg) return t.noMessagesYet;
  if (msg.type === 'call') {
    if (msg.callStatus !== 'completed') return t.callHistoryMissed;
    return msg.callType === 'video' ? t.callHistoryVideo : t.callHistoryVoice;
  }
  if (msg.type === 'voice') return t.voiceMessage;
  if (msg.type === 'image') return msg.text || t.photoMessage;
  if (msg.type === 'file') return msg.fileName || msg.text || t.fileMessageLabel;
  if (msg.type === 'location') return msg.locationName || msg.text || t.locationMessageLabel;
  if (msg.type === 'sticker') return `✨ ${msg.text || t.stickerTabLabel}`;
  return msg.text || t.noMessagesYet;
}

export function ProfileView({
  user,
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  t,
  hiddenChats,
  onUnhideChat,
  onUserUpdated,
  onLockAppNow,
  onApplyCloudSettings,
  onCheckForUpdate,
  onApplyUpdate,
  pwaUpdateAvailable = false,
  onAccountDeleted,
  onBack,
  onLogout,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [allowFindByPhone, setAllowFindByPhone] = useState(user.allowFindByPhone !== false);
  const [bio, setBio] = useState(user.bio);
  const [birthday, setBirthday] = useState(user.birthday || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // SMS Phone Binding State
  const [phoneInput, setPhoneInput] = useState(user.phone || '');
  const [secondaryPhoneInput, setSecondaryPhoneInput] = useState(user.secondaryPhone || '');
  const [secondarySaving, setSecondarySaving] = useState(false);
  const [secondarySuccessMsg, setSecondarySuccessMsg] = useState('');
  const [secondaryErrorMsg, setSecondaryErrorMsg] = useState('');
  const [pendingPhone, setPendingPhone] = useState('');
  const [bindCode, setBindCode] = useState('');
  const [bindLoading, setBindLoading] = useState(false);
  const [bindCooldownSec, setBindCooldownSec] = useState(0);
  const [bindDevCode, setBindDevCode] = useState('');
  const [bindErrorMsg, setBindErrorMsg] = useState('');
  const [bindSuccessMsg, setBindSuccessMsg] = useState('');

  // Notifications & PWA State
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(
    user.notificationSettings || {
      messages: true,
      calls: true,
      sound: true,
      showMessageText: true,
    },
  );
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    showLastSeen: user.privacySettings?.showLastSeen ?? 'everyone',
    allowCallsFrom: user.privacySettings?.allowCallsFrom ?? 'everyone',
    allowGroupInvitesFrom: user.privacySettings?.allowGroupInvitesFrom ?? 'everyone',
    readReceipts: user.privacySettings?.readReceipts ?? true,
    showAvatar: user.privacySettings?.showAvatar ?? 'everyone',
    showBio: user.privacySettings?.showBio ?? 'everyone',
  });
  const [appearanceSettings, setAppearanceSettings] = useState<AppearanceSettings>(
    user.appearanceSettings || {
      wallpaper: 'default',
      fontSize: 'medium',
      showContactPhotoWatermark: true,
      appIconVariant: getSavedAppIconVariant(),
    },
  );
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(() => hasSavedPin(user.id));
  const [pinNotice, setPinNotice] = useState('');
  const [bioEnabled, setBioEnabled] = useState(() => hasSavedPasskey(user.id));
  const [bioBusy, setBioBusy] = useState(false);
  const [pushPerm, setPushPerm] = useState<BrowserPushPermission>(() => getNotificationPermission());
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [unhidingChatId, setUnhidingChatId] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<FirebaseAuthUser | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudNotice, setCloudNotice] = useState('');
  const [cloudError, setCloudError] = useState('');

  // Account Password & Session Revocation State
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [secBusy, setSecBusy] = useState(false);
  const [secNotice, setSecNotice] = useState('');
  const [secError, setSecError] = useState('');

  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [terminatingSessionId, setTerminatingSessionId] = useState<string | null>(null);

  // Linked device QR approval state
  const [linkQrOpen, setLinkQrOpen] = useState(false);
  const [linkQrInput, setLinkQrInput] = useState('');
  const [linkQrBusy, setLinkQrBusy] = useState(false);
  const [linkQrNotice, setLinkQrNotice] = useState('');
  const [linkQrError, setLinkQrError] = useState('');
  const [qrScanActive, setQrScanActive] = useState(false);
  const qrVideoRef = useRef<HTMLVideoElement | null>(null);

  // Business Profile state
  const [business, setBusiness] = useState<BusinessProfile>({
    enabled: user.businessProfile?.enabled ?? false,
    category: user.businessProfile?.category ?? '',
    address: user.businessProfile?.address ?? '',
    workingHours: user.businessProfile?.workingHours ?? '',
    greetingMessage: user.businessProfile?.greetingMessage ?? '',
    awayMessage: user.businessProfile?.awayMessage ?? '',
    awayEnabled: user.businessProfile?.awayEnabled ?? false,
    quickReplies: user.businessProfile?.quickReplies ?? [],
    catalog: user.businessProfile?.catalog ?? [],
  });
  const [bizShortcut, setBizShortcut] = useState('');
  const [bizReplyText, setBizReplyText] = useState('');
  const [bizItemTitle, setBizItemTitle] = useState('');
  const [bizItemPrice, setBizItemPrice] = useState('');
  const [bizItemDesc, setBizItemDesc] = useState('');
  const [bizItemImage, setBizItemImage] = useState('');
  const [bizSaving, setBizSaving] = useState(false);
  const [bizNotice, setBizNotice] = useState('');
  const bizFileInputRef = useRef<HTMLInputElement | null>(null);

  const [blockedUsers, setBlockedUsers] = useState<UserPublic[]>([]);
  const [blockedLoading, setBlockedLoading] = useState(false);
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);

  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [myQrOpen, setMyQrOpen] = useState(false);
  const [personalLinkCopied, setPersonalLinkCopied] = useState(false);
  const [appLinkCopied, setAppLinkCopied] = useState(false);
  const [soundPrefs, setSoundPrefs] = useState<LocalSoundPreferences>(getSoundPrefs);
  const [testNotifNotice, setTestNotifNotice] = useState(false);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<'idle' | 'checking' | 'up-to-date'>('idle');
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const { isStandalone, isIOS, isAndroid, canInstallNative, showIosGuide, promptInstall } =
    usePWAInstall();

  useEffect(() => {
    const unsub = subscribeCloudAuth((fbUser) => {
      setCloudUser(fbUser);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    setPinEnabled(hasSavedPin(user.id));
    setBioEnabled(hasSavedPasskey(user.id));
  }, [user.id]);

  useEffect(() => {
    let active = true;
    setSessionsLoading(true);
    void fetchMySessions()
      .then((res) => {
        if (active) setSessions(res.sessions || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSessionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const blockedIdsKey = (user.blockedUserIds || []).join(',');
  useEffect(() => {
    if (!user.blockedUserIds || user.blockedUserIds.length === 0) {
      setBlockedUsers([]);
      return;
    }
    let active = true;
    setBlockedLoading(true);
    void fetchBlockedUsers()
      .then((res) => {
        if (active) setBlockedUsers(res.users || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setBlockedLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, blockedIdsKey]);

  useEffect(() => {
    setPhoneInput(user.phone || '');
  }, [user.phone]);

  useEffect(() => {
    setSecondaryPhoneInput(user.secondaryPhone || '');
  }, [user.secondaryPhone]);

  useEffect(() => {
    setBirthday(user.birthday || '');
  }, [user.birthday]);

  useEffect(() => {
    if (user.notificationSettings) {
      setNotifSettings(user.notificationSettings);
    }
  }, [user.notificationSettings]);

  useEffect(() => {
    if (user.privacySettings) {
      setPrivacySettings({
        showLastSeen: user.privacySettings.showLastSeen ?? 'everyone',
        allowCallsFrom: user.privacySettings.allowCallsFrom ?? 'everyone',
        allowGroupInvitesFrom: user.privacySettings.allowGroupInvitesFrom ?? 'everyone',
        readReceipts: user.privacySettings.readReceipts ?? true,
        showAvatar: user.privacySettings.showAvatar ?? 'everyone',
        showBio: user.privacySettings.showBio ?? 'everyone',
      });
    }
  }, [user.privacySettings]);

  useEffect(() => {
    if (user.businessProfile) {
      setBusiness(user.businessProfile);
    }
  }, [user.businessProfile]);

  useEffect(() => {
    if (!qrScanActive) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    let timer: number | null = null;

    async function startScan() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled || !qrVideoRef.current) return;
        qrVideoRef.current.srcObject = stream;
        await qrVideoRef.current.play();

        type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
          detect: (img: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
        };
        const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
          .BarcodeDetector;
        if (!Detector) return;
        const detector = new Detector({ formats: ['qr_code'] });

        timer = window.setInterval(() => {
          if (!qrVideoRef.current || qrVideoRef.current.readyState < 2) return;
          void detector
            .detect(qrVideoRef.current)
            .then((codes) => {
              const found = codes.find(
                (c) => c.rawValue?.startsWith('tajchat-link:') || c.rawValue?.includes('link='),
              );
              if (found?.rawValue) {
                setLinkQrInput(found.rawValue);
                setQrScanActive(false);
              }
            })
            .catch(() => {});
        }, 400);
      } catch {
        setQrScanActive(false);
      }
    }
    void startScan();
    return () => {
      cancelled = true;
      if (timer !== null) window.clearInterval(timer);
      if (stream) {
        for (const track of stream.getTracks()) track.stop();
      }
    };
  }, [qrScanActive]);

  useEffect(() => {
    if (user.appearanceSettings) {
      setAppearanceSettings(user.appearanceSettings);
    }
  }, [user.appearanceSettings]);

  const [legalModalTab, setLegalModalTab] = useState<LegalDocTab | null>(null);

  useEffect(() => {
    let active = true;
    setPushPerm(getNotificationPermission());
    void getActivePushSubscription().then((sub) => {
      if (active) setPushSubscribed(Boolean(sub));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (bindCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setBindCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [bindCooldownSec]);

  function mapBindError(err: unknown): string {
    if (err instanceof ApiError) {
      const mapped = (t.errors as Record<string, string>)[err.code] || t.errors.GENERIC;
      if (err.code === 'INVALID_CODE' && typeof err.attemptsLeft === 'number') {
        return `${mapped} (${t.attemptsLeftLabel} ${err.attemptsLeft})`;
      }
      if (err.code === 'COOLDOWN_ACTIVE' && typeof err.retryAfterSec === 'number') {
        return `${mapped} (${err.retryAfterSec}${t.secondsShort})`;
      }
      return mapped;
    }
    return t.errors.NETWORK_ERROR;
  }

  function compressAvatarDataUrl(rawDataUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('CANVAS_UNAVAILABLE'));
            return;
          }
          const minSide = Math.min(img.naturalWidth || size, img.naturalHeight || size);
          const sx = Math.max(0, ((img.naturalWidth || size) - minSide) / 2);
          const sy = Math.max(0, ((img.naturalHeight || size) - minSide) / 2);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          const compact = canvas.toDataURL('image/jpeg', 0.84);
          if (compact.length > 320_000) {
            resolve(canvas.toDataURL('image/jpeg', 0.68));
          } else {
            resolve(compact);
          }
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
      img.src = rawDataUrl;
    });
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        let finalAvatarUrl = '';
        try {
          finalAvatarUrl = await compressAvatarDataUrl(dataUrl);
        } catch {
          const uploaded = await uploadMediaDataUrl(dataUrl);
          finalAvatarUrl = uploaded.url;
        }
        setAvatarUrl(finalAvatarUrl);
        const res = await updateMyProfile({ avatarUrl: finalAvatarUrl });
        onUserUpdated(res.user);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2500);
      } catch {
        setErrorMsg(t.uploadError);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await updateMyProfile({
        displayName,
        bio,
        birthday,
        avatarUrl,
        allowFindByPhone,
      });
      onUserUpdated(res.user);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = (t.errors as Record<string, string>)[err.code];
        setErrorMsg(mapped || t.errors.GENERIC);
      } else {
        setErrorMsg(t.errors.NETWORK_ERROR);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestBindCode(e?: FormEvent) {
    if (e) e.preventDefault();
    setBindErrorMsg('');
    setBindSuccessMsg('');

    const normalized = normalizePhone(phoneInput);
    if (!normalized) {
      setBindErrorMsg(t.errors.INVALID_PHONE);
      return;
    }

    setBindLoading(true);
    try {
      const res = await requestBindPhoneCode(normalized);
      setPhoneInput(normalized);
      setPendingPhone(normalized);
      setBindCode('');
      setBindCooldownSec(res.cooldownSec || 60);
      setBindDevCode(res.devPreviewCode || '');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'COOLDOWN_ACTIVE' && err.retryAfterSec) {
        setBindCooldownSec(err.retryAfterSec);
      }
      setBindErrorMsg(mapBindError(err));
    } finally {
      setBindLoading(false);
    }
  }

  async function handleVerifyBindCode(e: FormEvent) {
    e.preventDefault();
    setBindErrorMsg('');
    const targetPhone = pendingPhone || normalizePhone(phoneInput);
    const cleanCode = bindCode.replace(/\D/g, '');
    if (!targetPhone) {
      setBindErrorMsg(t.errors.INVALID_PHONE);
      return;
    }
    if (cleanCode.length !== 6) {
      setBindErrorMsg(t.errors.INVALID_CODE);
      return;
    }

    setBindLoading(true);
    try {
      const res = await verifyBindPhoneCode(targetPhone, cleanCode);
      onUserUpdated(res.user);
      setPendingPhone('');
      setBindCode('');
      setBindDevCode('');
      setBindCooldownSec(0);
      setBindSuccessMsg(t.phoneBindSuccess);
    } catch (err) {
      setBindErrorMsg(mapBindError(err));
    } finally {
      setBindLoading(false);
    }
  }

  async function handleSaveSecondaryPhone(e: FormEvent) {
    e.preventDefault();
    setSecondaryErrorMsg('');
    setSecondarySuccessMsg('');
    const trimmed = secondaryPhoneInput.trim();
    const normalized = trimmed ? normalizePhone(trimmed) : '';
    if (trimmed && !normalized) {
      setSecondaryErrorMsg(t.errors.INVALID_PHONE);
      return;
    }
    setSecondarySaving(true);
    try {
      const res = await updateMyProfile({ secondaryPhone: normalized || '' });
      onUserUpdated(res.user);
      setSecondaryPhoneInput(res.user.secondaryPhone || '');
      setSecondarySuccessMsg(t.secondaryPhoneSavedNotice);
      setTimeout(() => setSecondarySuccessMsg(''), 2500);
    } catch (err) {
      setSecondaryErrorMsg(mapBindError(err));
    } finally {
      setSecondarySaving(false);
    }
  }

  async function handleTogglePhoneSearch() {
    const next = !allowFindByPhone;
    setAllowFindByPhone(next);
    setErrorMsg('');
    try {
      const res = await updateMyProfile({ allowFindByPhone: next });
      onUserUpdated(res.user);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch {
      setAllowFindByPhone(!next);
      setErrorMsg(t.errors.NETWORK_ERROR);
    }
  }

  async function handleToggleNotifSetting(key: keyof NotificationSettings) {
    const next: NotificationSettings = {
      ...notifSettings,
      [key]: !notifSettings[key],
    };
    setNotifSettings(next);
    setErrorMsg('');
    try {
      const res = await updateMyProfile({ notificationSettings: next });
      onUserUpdated(res.user);
    } catch {
      setNotifSettings(notifSettings);
      setErrorMsg(t.errors.NETWORK_ERROR);
    }
  }

  async function handleUpdatePrivacy<K extends keyof PrivacySettings>(
    key: K,
    value: PrivacySettings[K],
  ) {
    const prev = privacySettings;
    const next: PrivacySettings = {
      ...privacySettings,
      [key]: value,
    };
    setPrivacySettings(next);
    setErrorMsg('');
    try {
      const res = await updateMyProfile({ privacySettings: next });
      onUserUpdated(res.user);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } catch {
      setPrivacySettings(prev);
      setErrorMsg(t.errors.NETWORK_ERROR);
    }
  }

  async function handleApproveQrLink(e: FormEvent) {
    e.preventDefault();
    if (linkQrBusy || !linkQrInput.trim()) return;
    setLinkQrBusy(true);
    setLinkQrNotice('');
    setLinkQrError('');
    try {
      await approveQrLinkChallenge({ qrPayload: linkQrInput.trim() });
      setLinkQrInput('');
      setLinkQrNotice(t.linkDeviceSuccessNotice);
      const refreshed = await fetchMySessions().catch(() => null);
      if (refreshed) setSessions(refreshed.sessions || []);
    } catch {
      setLinkQrError(t.linkDeviceErrorNotice);
    } finally {
      setLinkQrBusy(false);
    }
  }

  async function handleSaveBusiness(nextBusiness: BusinessProfile) {
    setBizSaving(true);
    setBizNotice('');
    try {
      const res = await updateBusinessProfile(nextBusiness);
      onUserUpdated(res.user);
      if (res.user.businessProfile) {
        setBusiness(res.user.businessProfile);
      }
      setBizNotice(t.businessSavedNotice);
      setTimeout(() => setBizNotice(''), 2500);
    } finally {
      setBizSaving(false);
    }
  }

  async function handleUpdateAppearance<K extends keyof AppearanceSettings>(
    key: K,
    value: AppearanceSettings[K],
  ) {
    const prev = appearanceSettings;
    const next: AppearanceSettings = {
      ...appearanceSettings,
      [key]: value,
    };
    setAppearanceSettings(next);
    setErrorMsg('');
    try {
      const res = await updateMyProfile({ appearanceSettings: next });
      onUserUpdated(res.user);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } catch {
      setAppearanceSettings(prev);
      setErrorMsg(t.errors.NETWORK_ERROR);
    }
  }

  async function handleEnablePushFromProfile() {
    setPushLoading(true);
    try {
      const result = await ensurePushSubscription(lang, true);
      setPushPerm(getNotificationPermission());
      setPushSubscribed(result.status === 'subscribed');
    } finally {
      setPushLoading(false);
    }
  }

  const normalizedInput = normalizePhone(phoneInput);
  const needsVerification =
    !user.phone || !user.phoneVerified || (Boolean(normalizedInput) && normalizedInput !== user.phone);

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8 tc-screen-enter">
      <div className="max-w-xl mx-auto space-y-5 pb-24 md:pb-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label={t.backButton}
                title={t.backButton}
                className="w-9 h-9 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] flex items-center justify-center text-[var(--tc-text)] cursor-pointer tc-press shrink-0"
              >
                <ArrowLeft className="w-[18px] h-[18px]" />
              </button>
            )}
            <h1 className="text-xl font-extrabold text-[var(--tc-text)] truncate">{t.profileTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMyQrOpen(true)}
              className="min-h-[38px] px-3 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center gap-1.5 cursor-pointer tc-press whitespace-nowrap shrink-0"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{t.myQrOpenButton}</span>
            </button>
            <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
              @{user.username}
            </span>
          </div>
        </div>

        {/* Avatar & Basic Info Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-6 tc-shadow-card">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative">
              <Avatar
                name={displayName || user.displayName}
                imageUrl={avatarUrl}
                color={user.avatarColor}
                size="xl"
                isOnline
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full tc-gradient-bg tc-shadow-glow tc-press text-white flex items-center justify-center border-2 border-[var(--tc-surface)] cursor-pointer"
                aria-label={t.changePhoto}
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            <div className="text-center sm:text-left min-w-0 flex-1">
              <div className="text-lg font-bold text-[var(--tc-text)] truncate">{user.displayName}</div>
              <div className="text-sm text-[var(--tc-accent-cyan)] font-mono-tabular font-medium">
                @{user.username}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold tc-gradient-text hover:opacity-80 cursor-pointer"
              >
                {t.changePhoto}
              </button>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                {t.displayNameLabel}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                {t.bioLabel}
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t.bioPlaceholder}
                className="w-full px-4 py-3 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                {t.birthdayLabel}
              </label>
              <input
                type="date"
                min="1900-01-01"
                max={new Date().toISOString().slice(0, 10)}
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
              />
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200">
                {errorMsg}
              </div>
            )}

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                <Check className="w-4 h-4 shrink-0" />
                <span>{t.profileSaved}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              {saving ? '...' : t.saveChanges}
            </button>
          </form>
        </div>

        {/* Cross-App Chat Link Card */}
        {(() => {
          const origin = getPublicShareOrigin();
          const personalChatLink = origin
            ? `${origin}/?u=${encodeURIComponent(user.username)}`
            : `/?u=${encodeURIComponent(user.username)}`;
          return (
            <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                  <Share2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[var(--tc-text)]">
                    {t.crossAppShareTitle}
                  </div>
                  <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                    {t.crossAppShareHint}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
                  {t.personalLinkLabel}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-2 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3 min-h-[44px]">
                    <Link2 className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                    <input
                      type="text"
                      readOnly
                      value={personalChatLink}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full bg-transparent text-xs font-mono text-[var(--tc-text)] outline-none truncate"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(personalChatLink);
                        setPersonalLinkCopied(true);
                        window.setTimeout(() => setPersonalLinkCopied(false), 2000);
                      } catch {
                        // Ignore clipboard failure
                      }
                    }}
                    className="min-h-[44px] px-3.5 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tc-press shrink-0 whitespace-nowrap"
                  >
                    {personalLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{personalLinkCopied ? t.linkCopiedNotice : t.copyLinkButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMyQrOpen(true)}
                    aria-label={t.myQrOpenButton}
                    title={t.myQrOpenButton}
                    className="w-11 h-11 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] flex items-center justify-center cursor-pointer tc-press shrink-0"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
                  {t.appLinkLabel}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-2 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3 min-h-[42px]">
                    <Globe className="w-4 h-4 text-[var(--tc-text-subtle)] shrink-0" />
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
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(origin);
                        setAppLinkCopied(true);
                        window.setTimeout(() => setAppLinkCopied(false), 2000);
                      } catch {
                        // Ignore clipboard failure
                      }
                    }}
                    className="min-h-[42px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] inline-flex items-center gap-1.5 cursor-pointer tc-press shrink-0 whitespace-nowrap"
                  >
                    {appLinkCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{appLinkCopied ? t.inviteCopiedNotice : t.copyInviteButton}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(personalChatLink)}&text=${encodeURIComponent(t.inviteShareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] min-h-[42px] px-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-1.5 tc-press"
                >
                  <Share className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                  <span>Telegram</span>
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${t.inviteShareText} ${personalChatLink}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] min-h-[42px] px-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-1.5 tc-press"
                >
                  <Share className="w-3.5 h-3.5 text-emerald-500" />
                  <span>WhatsApp</span>
                </a>
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.share({
                        title: t.appName,
                        text: t.inviteShareText,
                        url: personalChatLink,
                      }).catch(() => {});
                    }}
                    className="min-h-[42px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                    aria-label={t.shareInviteTitle}
                  >
                    <Share2 className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Theme Switcher Card (Dark / Light) */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 flex flex-wrap items-center justify-between gap-4 tc-shadow-card">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--tc-text)]">{t.themeLabel}</div>
              <div className="text-xs text-[var(--tc-text-muted)]">
                {theme === 'dark' ? t.themeDark : t.themeLight}
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] shrink-0"
            role="group"
            aria-label={t.themeLabel}
          >
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                theme === 'dark'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{t.themeDark}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                theme === 'light'
                  ? 'tc-gradient-bg text-white tc-shadow-glow'
                  : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{t.themeLight}</span>
            </button>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 flex flex-wrap items-center justify-between gap-4 tc-shadow-card">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--tc-text)]">{t.languageLabel}</div>
              <div className="text-xs text-[var(--tc-text-muted)]">
                {lang === 'ru'
                  ? t.russianName
                  : lang === 'tj'
                    ? t.tajikName
                    : lang === 'zh'
                      ? t.chineseName
                      : t.englishName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] shrink-0">
            {(['ru', 'tj', 'en', 'zh'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                  lang === code
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                }`}
              >
                {code === 'zh' ? '中文' : code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Phone Binding & SMS Verification Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-6 space-y-4 tc-shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <span className="text-sm font-semibold text-[var(--tc-text)] truncate">{t.phoneLabel}</span>
            </div>
            {user.phone && user.phoneVerified && !needsVerification && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.phoneVerifiedBadge}</span>
              </span>
            )}
          </div>

          <form onSubmit={handleRequestBindCode} className="space-y-3">
            <div className="relative">
              <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  setBindSuccessMsg('');
                }}
                placeholder={t.phonePlaceholder}
                className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm font-mono-tabular text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
              />
            </div>
            <p className="text-[11px] text-[var(--tc-text-subtle)] leading-relaxed">{t.phoneHint}</p>

            {needsVerification && !pendingPhone && (
              <button
                type="submit"
                disabled={bindLoading || bindCooldownSec > 0}
                className="w-full min-h-[44px] rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] text-xs font-bold transition-opacity cursor-pointer whitespace-nowrap disabled:opacity-50 tc-press"
              >
                {bindLoading
                  ? '...'
                  : bindCooldownSec > 0
                    ? `${t.resendInSeconds} ${bindCooldownSec}${t.secondsShort}`
                    : t.bindPhoneButton}
              </button>
            )}
          </form>

          {pendingPhone && (
            <form onSubmit={handleVerifyBindCode} className="space-y-3 pt-2 border-t border-[var(--tc-border)]">
              {bindDevCode && (
                <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                      {t.devSmsPreviewTitle}
                    </div>
                    <div className="text-base font-bold font-mono-tabular tracking-widest text-[var(--tc-text)] mt-0.5">
                      {bindDevCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBindCode(bindDevCode)}
                    className="min-h-[38px] px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-800 dark:text-emerald-100 text-xs font-semibold whitespace-nowrap cursor-pointer tc-press"
                  >
                    {bindDevCode}
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                  {t.smsCodeLabel}
                </label>
                <div className="relative">
                  <MessageSquareCode className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={bindCode}
                    onChange={(e) => setBindCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={t.smsCodePlaceholder}
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-base font-mono-tabular tracking-[0.25em] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="submit"
                  disabled={bindLoading}
                  className="flex-1 min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {bindLoading ? '...' : t.verifyCodeButton}
                </button>
                <button
                  type="button"
                  disabled={bindLoading || bindCooldownSec > 0}
                  onClick={() => handleRequestBindCode()}
                  className="min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 disabled:opacity-50 text-xs font-semibold text-[var(--tc-accent-cyan)] transition-opacity cursor-pointer whitespace-nowrap tc-press"
                >
                  {bindCooldownSec > 0
                    ? `${t.resendInSeconds} ${bindCooldownSec}${t.secondsShort}`
                    : t.resendCodeButton}
                </button>
              </div>
            </form>
          )}

          {bindErrorMsg && (
            <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200">
              {bindErrorMsg}
            </div>
          )}

          {bindSuccessMsg && (
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-200">
              <Check className="w-4 h-4 shrink-0" />
              <span>{bindSuccessMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveSecondaryPhone} className="space-y-2.5 pt-3 border-t border-[var(--tc-border)]">
            <label className="block text-xs font-semibold text-[var(--tc-text-muted)]">
              {t.secondaryPhoneLabel}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={secondaryPhoneInput}
                  onChange={(e) => {
                    setSecondaryPhoneInput(e.target.value);
                    setSecondarySuccessMsg('');
                    setSecondaryErrorMsg('');
                  }}
                  placeholder={t.secondaryPhonePlaceholder}
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm font-mono-tabular text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
                />
              </div>
              <button
                type="submit"
                disabled={secondarySaving || secondaryPhoneInput.trim() === (user.secondaryPhone || '')}
                className="min-h-[44px] px-4 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] text-xs font-bold whitespace-nowrap cursor-pointer tc-press disabled:opacity-45"
              >
                {secondarySaving ? '...' : t.saveSecondaryPhoneButton}
              </button>
            </div>
            {secondaryErrorMsg && (
              <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                {secondaryErrorMsg}
              </div>
            )}
            {secondarySuccessMsg && (
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                <Check className="w-4 h-4 shrink-0" />
                <span>{secondarySuccessMsg}</span>
              </div>
            )}
          </form>
        </div>

        {/* Phone Privacy Toggle */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 flex items-center justify-between gap-4 tc-shadow-card">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--tc-text)]">{t.allowFindByPhoneLabel}</div>
              <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                {t.allowFindByPhoneHint}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={allowFindByPhone}
            aria-label={t.allowFindByPhoneLabel}
            onClick={handleTogglePhoneSearch}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
              allowFindByPhone ? 'tc-gradient-bg tc-shadow-glow' : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                allowFindByPhone ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Granular Privacy Settings Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-[var(--tc-text)]">
              {t.privacySettingsTitle}
            </span>
          </div>

          <div className="space-y-3">
            {(
              [
                { key: 'showLastSeen', label: t.privacyShowLastSeenLabel },
                { key: 'showAvatar', label: t.privacyShowAvatarLabel },
                { key: 'showBio', label: t.privacyShowBioLabel },
                { key: 'allowCallsFrom', label: t.privacyAllowCallsLabel },
                { key: 'allowGroupInvitesFrom', label: t.privacyAllowGroupInvitesLabel },
              ] as Array<{
                key: 'showLastSeen' | 'showAvatar' | 'showBio' | 'allowCallsFrom' | 'allowGroupInvitesFrom';
                label: string;
              }>
            ).map((row) => (
              <div key={row.key} className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--tc-text-muted)]">{row.label}</div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
                  {(
                    [
                      { value: 'everyone', label: t.privacyEveryone },
                      { value: 'contacts', label: t.privacyContacts },
                      { value: 'nobody', label: t.privacyNobody },
                    ] as Array<{ value: PrivacyLevel; label: string }>
                  ).map((opt) => {
                    const active = privacySettings[row.key] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => void handleUpdatePrivacy(row.key, opt.value)}
                        className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer truncate tc-press ${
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
              </div>
            ))}

            <div className="pt-2 border-t border-[var(--tc-border)] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--tc-text)]">
                  {t.privacyReadReceiptsLabel}
                </div>
                <div className="text-[11px] text-[var(--tc-text-subtle)] mt-0.5 leading-relaxed">
                  {t.privacyReadReceiptsHint}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={privacySettings.readReceipts}
                aria-label={t.privacyReadReceiptsLabel}
                onClick={() => void handleUpdatePrivacy('readReceipts', !privacySettings.readReceipts)}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                  privacySettings.readReceipts
                    ? 'tc-gradient-bg tc-shadow-glow'
                    : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    privacySettings.readReceipts ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Chat Personalization Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-[var(--tc-text)]">
              {t.appearanceSettingsTitle}
            </span>
          </div>

          {/* Wallpaper picker */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--tc-text-muted)]">{t.wallpaperLabel}</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'default', label: t.wallpaperDefault, swatch: 'from-slate-500/20 to-slate-700/20' },
                  { id: 'aurora', label: t.wallpaperAurora, swatch: 'from-teal-500/35 to-sky-500/35' },
                  { id: 'midnight', label: t.wallpaperMidnight, swatch: 'from-blue-600/40 to-indigo-800/45' },
                  { id: 'emerald', label: t.wallpaperEmerald, swatch: 'from-emerald-500/35 to-teal-700/35' },
                  { id: 'warm', label: t.wallpaperWarm, swatch: 'from-amber-500/35 to-rose-500/35' },
                ] as Array<{ id: ChatWallpaperId; label: string; swatch: string }>
              ).map((wp) => {
                const active = appearanceSettings.wallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => void handleUpdateAppearance('wallpaper', wp.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer tc-press ${
                      active
                        ? 'tc-gradient-soft border-[var(--tc-accent-cyan)] text-[var(--tc-text)] font-bold'
                        : 'bg-[var(--tc-input)] border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-gradient-to-br ${wp.swatch} border border-[var(--tc-border-strong)] shrink-0`}
                    />
                    <span className="text-xs truncate">{wp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font size picker */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[var(--tc-text-muted)]">{t.fontSizeLabel}</div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
              {(
                [
                  { id: 'small', label: t.fontSizeSmall },
                  { id: 'medium', label: t.fontSizeMedium },
                  { id: 'large', label: t.fontSizeLarge },
                ] as Array<{ id: MessageFontSize; label: string }>
              ).map((sz) => {
                const active = appearanceSettings.fontSize === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => void handleUpdateAppearance('fontSize', sz.id)}
                    className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer truncate tc-press ${
                      active
                        ? 'tc-gradient-bg text-white tc-shadow-glow'
                        : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                    }`}
                  >
                    {sz.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contact Photo Watermark Toggle */}
          <div className="pt-1 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--tc-text)]">{t.showWatermarkLabel}</div>
              <div className="text-[11px] text-[var(--tc-text-subtle)] mt-0.5 leading-relaxed">
                {t.showWatermarkHint}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={appearanceSettings.showContactPhotoWatermark}
              aria-label={t.showWatermarkLabel}
              onClick={() =>
                void handleUpdateAppearance(
                  'showContactPhotoWatermark',
                  !appearanceSettings.showContactPhotoWatermark,
                )
              }
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                appearanceSettings.showContactPhotoWatermark
                  ? 'tc-gradient-bg tc-shadow-glow'
                  : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  appearanceSettings.showContactPhotoWatermark ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* App Icon Theme Picker (#1 - #7 + Default) */}
          <div className="pt-3 border-t border-[var(--tc-border)] space-y-2.5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tc-text)]">
                <Sparkles className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                <span>{t.appIconTitle}</span>
              </div>
              <div className="text-[11px] text-[var(--tc-text-subtle)] mt-0.5 leading-relaxed">
                {t.appIconSubtitle}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {APP_ICON_VARIANTS.map((opt) => {
                const activeVariant: AppIconVariant =
                  appearanceSettings.appIconVariant || getSavedAppIconVariant();
                const isSelected = activeVariant === opt.id;
                const labelMap: Record<AppIconVariant, string> = {
                  default: t.appIconDefault,
                  '1': t.appIconVariant1,
                  '2': t.appIconVariant2,
                  '3': t.appIconVariant3,
                  '4': t.appIconVariant4,
                  '5': t.appIconVariant5,
                  '6': t.appIconVariant6,
                  '7': t.appIconVariant7,
                };
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      saveAppIconVariant(opt.id);
                      void handleUpdateAppearance('appIconVariant', opt.id);
                    }}
                    aria-pressed={isSelected}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center gap-2 transition-all cursor-pointer tc-press ${
                      isSelected
                        ? 'tc-gradient-soft border-[var(--tc-accent-cyan)] ring-2 ring-[var(--tc-accent-cyan)]/30'
                        : 'bg-[var(--tc-input)] border-[var(--tc-border)] hover:border-[var(--tc-border-strong)]'
                    }`}
                  >
                    <div className="relative">
                      <img
                        src={opt.src192}
                        alt={labelMap[opt.id]}
                        className="w-12 h-12 rounded-[14px] object-cover shadow-md"
                      />
                      {isSelected && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full tc-gradient-bg text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--tc-text)] text-center leading-tight line-clamp-2">
                      {labelMap[opt.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* PIN Lock Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)] truncate">{t.pinLockTitle}</div>
                <div className="text-xs text-[var(--tc-text-muted)] leading-relaxed">{t.pinLockHint}</div>
              </div>
            </div>
            {pinEnabled && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.pinEnabledBadge}</span>
              </span>
            )}
          </div>

          {pinNotice && (
            <div className="rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] px-3 py-2 text-xs text-[var(--tc-text-muted)]">
              {pinNotice}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setPinNotice('');
                setPinModalOpen(true);
              }}
              className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold cursor-pointer tc-press"
            >
              {pinEnabled ? t.pinChangeButton : t.pinEnableButton}
            </button>

            {pinEnabled && onLockAppNow && (
              <button
                type="button"
                onClick={onLockAppNow}
                className="min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] cursor-pointer tc-press"
              >
                {t.lockAppNowButton}
              </button>
            )}

            {pinEnabled && (
              <button
                type="button"
                onClick={() => {
                  clearSavedPin(user.id);
                  clearSavedPasskey(user.id);
                  setPinEnabled(false);
                  setBioEnabled(false);
                  setPinNotice(t.pinDisabledNotice);
                }}
                className="min-h-[44px] px-4 rounded-2xl bg-red-500/12 border border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/20 cursor-pointer tc-press"
              >
                {t.pinDisableButton}
              </button>
            )}
          </div>

          {pinEnabled && (
            <div className="pt-3 border-t border-[var(--tc-border)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <Fingerprint className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--tc-text)] flex items-center gap-1.5">
                    <span>{t.biometricTitle}</span>
                    {bioEnabled && (
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        · {t.biometricEnabledBadge}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--tc-text-muted)] leading-snug mt-0.5">
                    {t.biometricHint}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={bioBusy}
                onClick={async () => {
                  if (bioBusy) return;
                  setPinNotice('');
                  if (bioEnabled) {
                    clearSavedPasskey(user.id);
                    setBioEnabled(false);
                    return;
                  }
                  setBioBusy(true);
                  try {
                    const supported = await isPlatformBiometricSupported();
                    if (!supported) {
                      setPinNotice(t.biometricUnavailableNotice);
                      return;
                    }
                    const ok = await registerPlatformPasskey(
                      user.id,
                      user.username,
                      user.displayName,
                    );
                    if (ok) {
                      setBioEnabled(true);
                      setPinNotice(t.biometricEnabledBadge);
                    }
                  } catch {
                    setPinNotice(t.biometricUnavailableNotice);
                  } finally {
                    setBioBusy(false);
                  }
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold cursor-pointer tc-press disabled:opacity-50 ${
                  bioEnabled
                    ? 'bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-300'
                    : 'tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)]'
                }`}
              >
                {bioBusy
                  ? '...'
                  : bioEnabled
                    ? t.biometricDisableButton
                    : t.biometricEnableButton}
              </button>
            </div>
          )}
        </div>

        {/* Linked Devices Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--tc-text)]">
                    {t.linkedDevicesTitle}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] text-[11px] font-bold font-mono-tabular">
                    {sessions.length}
                  </span>
                </div>
                <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                  {t.linkedDevicesSubtitle}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setLinkQrOpen((prev) => !prev);
              setLinkQrNotice('');
              setLinkQrError('');
            }}
            className="w-full min-h-[46px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
          >
            <QrCode className="w-4 h-4 shrink-0" />
            <span>{t.linkDeviceButton}</span>
          </button>

          {linkQrOpen && (
            <form onSubmit={handleApproveQrLink} className="space-y-2.5 pt-2 border-t border-[var(--tc-border)]">
              <p className="text-[11px] text-[var(--tc-text-muted)] leading-relaxed">
                {t.linkDeviceHint}
              </p>
              {typeof window !== 'undefined' && 'BarcodeDetector' in window && (
                <button
                  type="button"
                  onClick={() => setQrScanActive((prev) => !prev)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] inline-flex items-center gap-2 cursor-pointer tc-press"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.linkDeviceScanCamera}</span>
                </button>
              )}
              {qrScanActive && (
                <video
                  ref={qrVideoRef}
                  playsInline
                  muted
                  className="w-full max-h-48 rounded-2xl bg-black object-cover"
                />
              )}
              <input
                type="text"
                value={linkQrInput}
                onChange={(e) => setLinkQrInput(e.target.value)}
                placeholder={t.linkDeviceInputPlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs font-mono text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
              {linkQrNotice && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{linkQrNotice}</span>
                </div>
              )}
              {linkQrError && (
                <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                  {linkQrError}
                </div>
              )}
              <button
                type="submit"
                disabled={linkQrBusy || !linkQrInput.trim()}
                className="w-full min-h-[44px] rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] text-xs font-bold disabled:opacity-50 cursor-pointer tc-press"
              >
                {linkQrBusy ? '...' : t.linkDeviceConfirmButton}
              </button>
            </form>
          )}

          {linkQrNotice && !linkQrOpen && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
              <Check className="w-4 h-4 shrink-0" />
              <span>{linkQrNotice}</span>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--tc-border)] space-y-2">
            {sessionsLoading ? (
              <div className="py-2 text-xs text-[var(--tc-text-subtle)]">...</div>
            ) : (
              <>
                {sessions.map((s) => {
                  const isBusy = terminatingSessionId === s.id;
                  const isMobileLabel = /android|iphone|ipad|mobile|ios/i.test(s.deviceLabel);
                  const localeStr =
                    lang === 'tj' ? 'tg-TJ' : lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'ru-RU';
                  const lastActiveStr = new Date(s.lastActiveAt).toLocaleString(localeStr, {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <div
                      key={s.id}
                      className="rounded-2xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] px-3 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                          {isMobileLabel ? (
                            <Smartphone className="w-4 h-4" />
                          ) : (
                            <Monitor className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[var(--tc-text)] truncate">
                              {s.deviceLabel}
                            </span>
                            {s.isCurrent && (
                              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                {t.sessionCurrentBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--tc-text-muted)] truncate">
                            {s.ipHint ? `${s.ipHint} · ` : ''}
                            {t.sessionLastActiveLabel}: {lastActiveStr}
                          </div>
                        </div>
                      </div>

                      {!s.isCurrent && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            if (isBusy) return;
                            setTerminatingSessionId(s.id);
                            setSecError('');
                            setSecNotice('');
                            try {
                              await terminateSession(s.id);
                              setSessions((prev) => prev.filter((item) => item.id !== s.id));
                              setLinkQrNotice(t.sessionTerminatedNotice);
                            } catch (err) {
                              setSecError(mapBindError(err));
                            } finally {
                              setTerminatingSessionId(null);
                            }
                          }}
                          className="min-h-[36px] px-3 rounded-xl bg-red-500/12 border border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/20 shrink-0 cursor-pointer tc-press disabled:opacity-50 whitespace-nowrap"
                        >
                          {isBusy ? '...' : t.unlinkDeviceAction}
                        </button>
                      )}
                    </div>
                  );
                })}

                {sessions.filter((s) => !s.isCurrent).length === 0 ? (
                  <p className="text-[11px] text-[var(--tc-text-subtle)] px-1 pt-0.5 leading-relaxed">
                    {t.linkedDevicesEmpty}
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={secBusy}
                    onClick={async () => {
                      setSecBusy(true);
                      setSecError('');
                      setSecNotice('');
                      setLinkQrNotice('');
                      try {
                        await logoutOtherSessions();
                        setLinkQrNotice(t.logoutOtherSessionsNotice);
                        const refreshed = await fetchMySessions().catch(() => null);
                        if (refreshed) setSessions(refreshed.sessions || []);
                      } catch (err) {
                        setSecError(mapBindError(err));
                      } finally {
                        setSecBusy(false);
                      }
                    }}
                    className="w-full min-h-[42px] px-4 rounded-2xl bg-amber-500/12 border border-amber-500/35 hover:bg-amber-500/20 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>{secBusy ? '...' : t.logoutOtherSessionsButton}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Account & Session Security Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[var(--tc-text)]">
                {t.accountSecurityTitle}
              </div>
              <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                {t.accountSecurityHint}
              </div>
            </div>
          </div>

          {secNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
              <Check className="w-4 h-4 shrink-0" />
              <span>{secNotice}</span>
            </div>
          )}

          {secError && (
            <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
              {secError}
            </div>
          )}

          <button
            type="button"
            disabled={secBusy}
            onClick={() => {
              setSecError('');
              setSecNotice('');
              setChangePwdOpen((prev) => !prev);
            }}
            className="w-full min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
          >
            <Lock className="w-4 h-4 shrink-0" />
            <span>{t.changePasswordButton}</span>
          </button>

          {changePwdOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSecError('');
                setSecNotice('');
                if (!currentPwd) {
                  setSecError(t.errors.MISSING_CREDENTIALS);
                  return;
                }
                if (newPwd.length < 6 || newPwd.length > 128) {
                  setSecError(t.errors.INVALID_PASSWORD);
                  return;
                }
                if (newPwd !== confirmNewPwd) {
                  setSecError(t.errors.PASSWORDS_MISMATCH);
                  return;
                }
                setSecBusy(true);
                try {
                  await changeAccountPassword(currentPwd, newPwd);
                  setCurrentPwd('');
                  setNewPwd('');
                  setConfirmNewPwd('');
                  setChangePwdOpen(false);
                  setSecNotice(t.passwordUpdatedNotice);
                  const refreshed = await fetchMySessions().catch(() => null);
                  if (refreshed) setSessions(refreshed.sessions || []);
                } catch (err) {
                  setSecError(mapBindError(err));
                } finally {
                  setSecBusy(false);
                }
              }}
              className="space-y-3 pt-2 border-t border-[var(--tc-border)]"
            >
              <div className="relative">
                <input
                  type={showPwdFields ? 'text' : 'password'}
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder={t.currentPasswordLabel}
                  autoComplete="current-password"
                  className="w-full min-h-[44px] pl-3.5 pr-11 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwdFields((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPwdFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <input
                type={showPwdFields ? 'text' : 'password'}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder={t.accountNewPasswordLabel}
                autoComplete="new-password"
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
              <input
                type={showPwdFields ? 'text' : 'password'}
                value={confirmNewPwd}
                onChange={(e) => setConfirmNewPwd(e.target.value)}
                placeholder={t.confirmNewPasswordLabel}
                autoComplete="new-password"
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
              <button
                type="submit"
                disabled={secBusy}
                className="w-full min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold cursor-pointer tc-press disabled:opacity-60"
              >
                {secBusy ? '...' : t.accountSavePasswordButton}
              </button>
            </form>
          )}
        </div>

        {/* Business Account Tools Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)]">{t.businessTitle}</div>
                <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                  {t.businessHint}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={business.enabled}
              aria-label={t.businessEnableToggle}
              onClick={() => {
                const updated = { ...business, enabled: !business.enabled };
                setBusiness(updated);
                void handleSaveBusiness(updated);
              }}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                business.enabled
                  ? 'tc-gradient-bg tc-shadow-glow'
                  : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  business.enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {business.enabled && (
            <div className="space-y-3 pt-2 border-t border-[var(--tc-border)]">
              <input
                type="text"
                value={business.category}
                onChange={(e) => setBusiness((prev) => ({ ...prev, category: e.target.value }))}
                placeholder={t.businessCategoryLabel}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={business.address}
                  onChange={(e) => setBusiness((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder={t.businessAddressLabel}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                />
                <input
                  type="text"
                  value={business.workingHours}
                  onChange={(e) => setBusiness((prev) => ({ ...prev, workingHours: e.target.value }))}
                  placeholder={t.businessHoursLabel}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                />
              </div>
              <input
                type="text"
                value={business.greetingMessage}
                onChange={(e) => setBusiness((prev) => ({ ...prev, greetingMessage: e.target.value }))}
                placeholder={t.businessGreetingLabel}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
              />

              {/* Away auto-reply */}
              <div className="rounded-2xl bg-[var(--tc-surface-2)]/50 border border-[var(--tc-border)] p-3 space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-xs font-semibold text-[var(--tc-text)]">
                    {t.businessAwayToggle}
                  </span>
                  <input
                    type="checkbox"
                    checked={business.awayEnabled}
                    onChange={(e) =>
                      setBusiness((prev) => ({ ...prev, awayEnabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-teal-600"
                  />
                </label>
                {business.awayEnabled && (
                  <input
                    type="text"
                    value={business.awayMessage}
                    onChange={(e) =>
                      setBusiness((prev) => ({ ...prev, awayMessage: e.target.value }))
                    }
                    placeholder={t.businessAwayLabel}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                  />
                )}
              </div>

              {/* Quick Replies */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--tc-text)]">
                  {t.businessQuickRepliesTitle}
                </div>
                {business.quickReplies.map((qr) => (
                  <div
                    key={qr.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--tc-input)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-mono font-bold text-[var(--tc-accent-cyan)]">
                        /{qr.shortcut}
                      </span>{' '}
                      <span className="text-[var(--tc-text)]">{qr.text}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBusiness((prev) => ({
                          ...prev,
                          quickReplies: prev.quickReplies.filter((x) => x.id !== qr.id),
                        }))
                      }
                      className="text-rose-500 p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1.5">
                  <input
                    type="text"
                    value={bizShortcut}
                    onChange={(e) => setBizShortcut(e.target.value)}
                    placeholder={t.businessShortcutPlaceholder}
                    className="w-28 min-h-[40px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs font-mono text-[var(--tc-text)]"
                  />
                  <input
                    type="text"
                    value={bizReplyText}
                    onChange={(e) => setBizReplyText(e.target.value)}
                    placeholder={t.businessReplyTextPlaceholder}
                    className="flex-1 min-w-[140px] min-h-[40px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = bizShortcut.replace(/^\/+/, '').trim();
                      if (!clean || !bizReplyText.trim()) return;
                      setBusiness((prev) => ({
                        ...prev,
                        quickReplies: [
                          ...prev.quickReplies,
                          {
                            id: `qr-${Date.now()}`,
                            shortcut: clean,
                            text: bizReplyText.trim(),
                          },
                        ],
                      }));
                      setBizShortcut('');
                      setBizReplyText('');
                    }}
                    className="min-h-[40px] px-3 rounded-xl tc-gradient-soft text-xs font-bold text-[var(--tc-accent-cyan)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.businessAddQuickReply}</span>
                  </button>
                </div>
              </div>

              {/* Catalog */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--tc-text)] flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)]" />
                  <span>{t.businessCatalogTitle}</span>
                </div>
                {business.catalog.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--tc-input)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-bold text-[var(--tc-text)]">{item.title}</span>
                      {item.price ? ` · ${item.price}` : ''}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBusiness((prev) => ({
                          ...prev,
                          catalog: prev.catalog.filter((x) => x.id !== item.id),
                        }))
                      }
                      className="text-rose-500 p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="space-y-1.5 rounded-xl bg-[var(--tc-input)]/60 border border-[var(--tc-border)] p-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={bizItemTitle}
                      onChange={(e) => setBizItemTitle(e.target.value)}
                      placeholder={t.businessItemTitlePlaceholder}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                    />
                    <input
                      type="text"
                      value={bizItemPrice}
                      onChange={(e) => setBizItemPrice(e.target.value)}
                      placeholder={t.businessItemPricePlaceholder}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                    />
                  </div>
                  <input
                    type="text"
                    value={bizItemDesc}
                    onChange={(e) => setBizItemDesc(e.target.value)}
                    placeholder={t.businessItemDescPlaceholder}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      ref={bizFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        try {
                          const up = await uploadRawMediaFile(f);
                          setBizItemImage(up.url);
                        } catch {
                          // Ignore
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => bizFileInputRef.current?.click()}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-surface-2)] text-xs font-semibold text-[var(--tc-text-muted)] cursor-pointer"
                    >
                      {bizItemImage ? '✓ Photo' : t.sendPhoto}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!bizItemTitle.trim()) return;
                        setBusiness((prev) => ({
                          ...prev,
                          catalog: [
                            ...prev.catalog,
                            {
                              id: `cat-${Date.now()}`,
                              title: bizItemTitle.trim(),
                              price: bizItemPrice.trim(),
                              description: bizItemDesc.trim(),
                              imageUrl: bizItemImage || undefined,
                            },
                          ],
                        }));
                        setBizItemTitle('');
                        setBizItemPrice('');
                        setBizItemDesc('');
                        setBizItemImage('');
                      }}
                      className="flex-1 min-h-[38px] px-3 rounded-xl tc-gradient-soft text-xs font-bold text-[var(--tc-accent-cyan)] cursor-pointer"
                    >
                      + {t.businessAddCatalogItem}
                    </button>
                  </div>
                </div>
              </div>

              {bizNotice && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{bizNotice}</span>
                </div>
              )}

              <button
                type="button"
                disabled={bizSaving}
                onClick={() => void handleSaveBusiness(business)}
                className="w-full min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold cursor-pointer tc-press disabled:opacity-50"
              >
                {bizSaving ? '...' : t.saveChanges}
              </button>
            </div>
          )}
        </div>

        {/* Notifications & Sounds Settings Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[var(--tc-text)] truncate">
                {t.notifAndSoundsTitle}
              </span>
            </div>

            {pushPerm === 'granted' && pushSubscribed && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.notifActiveBadge}</span>
              </span>
            )}
          </div>

          {!isPushSupported() ? (
            <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-2.5 text-xs text-[var(--tc-text-muted)] leading-relaxed">
              {t.notifUnsupportedNote}
            </div>
          ) : pushPerm === 'denied' ? (
            <div className="rounded-2xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              {t.notifDeniedHint}
            </div>
          ) : (
            (!pushSubscribed || pushPerm !== 'granted') && (
              <button
                type="button"
                onClick={() => void handleEnablePushFromProfile()}
                disabled={pushLoading}
                className="w-full min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
              >
                <Bell className="w-4 h-4" />
                <span>{pushLoading ? '...' : t.notifEnableNow}</span>
              </button>
            )
          )}

          {/* Live Test Sound & Notification Button */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={async () => {
                playIncomingMessageSound(soundPrefs.tone, false);
                triggerVibration([35, 25, 50]);
                if (typeof window !== 'undefined' && 'Notification' in window) {
                  if (Notification.permission === 'default') {
                    await handleEnablePushFromProfile();
                  }
                  if (Notification.permission === 'granted') {
                    showLocalBrowserNotification({
                      title: t.appName,
                      body: t.testNotificationSentNotice,
                      tag: 'tajchat-test',
                    });
                  }
                }
                window.dispatchEvent(
                  new CustomEvent('tajchat:test-notification', {
                    detail: {
                      title: t.notifAndSoundsTitle,
                      body: t.testNotificationSentNotice,
                    },
                  }),
                );
                setTestNotifNotice(true);
                window.setTimeout(() => setTestNotifNotice(false), 2400);
              }}
              className="w-full min-h-[44px] px-4 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-2 cursor-pointer tc-press"
            >
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>{t.testNotificationButton}</span>
            </button>
            {testNotifNotice && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                <Check className="w-4 h-4 shrink-0" />
                <span>{t.testNotificationSentNotice}</span>
              </div>
            )}
          </div>

          {/* Sound Tone Preset Selector */}
          <div className="space-y-2 pt-1">
            <div className="text-xs font-semibold text-[var(--tc-text-muted)]">
              {t.notifSoundToneLabel}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {(['taj', 'pulse', 'chime', 'soft', 'melody'] as SoundToneId[]).map((toneId) => {
                const active = soundPrefs.tone === toneId;
                return (
                  <button
                    key={toneId}
                    type="button"
                    onClick={() => {
                      const next = saveSoundPrefs({ tone: toneId });
                      setSoundPrefs(next);
                      playIncomingMessageSound(toneId, false);
                    }}
                    className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer tc-press truncate ${
                      active
                        ? 'tc-gradient-bg text-white tc-shadow-glow'
                        : 'bg-[var(--tc-input)] border border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                    }`}
                  >
                    {t.soundTones[toneId]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[var(--tc-border)]">
            {(
              [
                { key: 'messages', label: t.notifMessagesLabel },
                { key: 'calls', label: t.notifCallsLabel },
                { key: 'sound', label: t.notifSoundLabel },
                { key: 'showMessageText', label: t.notifShowTextLabel, hint: t.notifShowTextHint },
              ] as Array<{ key: keyof NotificationSettings; label: string; hint?: string }>
            ).map((item) => {
              const checked = notifSettings[item.key];
              return (
                <div key={item.key} className="py-3 first:pt-1 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--tc-text)]">{item.label}</div>
                    {item.hint && (
                      <div className="text-[11px] text-[var(--tc-text-subtle)] mt-0.5 leading-relaxed">
                        {item.hint}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={item.label}
                    onClick={() => void handleToggleNotifSetting(item.key)}
                    className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                      checked
                        ? 'tc-gradient-bg tc-shadow-glow'
                        : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                        checked ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            {/* Local Device Sound & In-App Notification Toggles */}
            {(
              [
                { key: 'sendSounds', label: t.notifSendSoundsLabel },
                { key: 'inAppBanners', label: t.notifInAppBannerLabel },
                { key: 'vibration', label: t.notifVibrationLabel },
              ] as Array<{ key: 'sendSounds' | 'inAppBanners' | 'vibration'; label: string }>
            ).map((localItem) => {
              const checked = soundPrefs[localItem.key];
              return (
                <div key={localItem.key} className="py-3 last:pb-1 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--tc-text)]">{localItem.label}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={localItem.label}
                    onClick={() => {
                      const next = saveSoundPrefs({ [localItem.key]: !checked });
                      setSoundPrefs(next);
                      if (!checked && localItem.key === 'vibration') {
                        triggerVibration([35]);
                      }
                    }}
                    className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-all cursor-pointer tc-press ${
                      checked
                        ? 'tc-gradient-bg tc-shadow-glow'
                        : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border-strong)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                        checked ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Blocked Contacts (Blacklist) Section */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Ban className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.blockedListTitle}
                </div>
                <div className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                  {t.blockedListHint}
                </div>
              </div>
            </div>

            {blockedUsers.length > 0 && (
              <span className="min-w-[26px] h-[26px] px-2 rounded-full bg-rose-500/12 border border-rose-500/30 text-xs font-mono-tabular font-bold text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                {blockedUsers.length}
              </span>
            )}
          </div>

          {blockedLoading ? (
            <div className="py-2 text-xs text-[var(--tc-text-subtle)]">...</div>
          ) : blockedUsers.length === 0 ? (
            <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-3 text-xs text-[var(--tc-text-muted)]">
              {t.blockedListEmpty}
            </div>
          ) : (
            <div className="space-y-2">
              {blockedUsers.map((bu) => {
                const isBusy = unblockingUserId === bu.id;
                return (
                  <div
                    key={bu.id}
                    className="rounded-2xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Avatar
                        name={bu.displayName}
                        imageUrl={bu.avatarUrl}
                        color={bu.avatarColor}
                        size="sm"
                        isOnline={false}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                          {bu.displayName}
                        </div>
                        <div className="text-xs text-[var(--tc-text-muted)] truncate">
                          @{bu.username}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        if (isBusy) return;
                        setUnblockingUserId(bu.id);
                        try {
                          const res = await unblockContact(bu.id);
                          onUserUpdated(res.user);
                          setBlockedUsers((prev) => prev.filter((item) => item.id !== bu.id));
                        } finally {
                          setUnblockingUserId(null);
                        }
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 hover:bg-emerald-500/20 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0 cursor-pointer tc-press disabled:opacity-50 whitespace-nowrap"
                    >
                      {isBusy ? '...' : t.unblockContactAction}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Archived Chats Section */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Archive className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.hiddenChatsTitle}
                </div>
                <div className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                  {t.hiddenChatsSubtitle}
                </div>
              </div>
            </div>

            {hiddenChats.length > 0 && (
              <span className="min-w-[26px] h-[26px] px-2 rounded-full tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-mono-tabular font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                {hiddenChats.length}
              </span>
            )}
          </div>

          {hiddenChats.length === 0 ? (
            <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-3 text-xs text-[var(--tc-text-muted)]">
              {t.noHiddenChats}
            </div>
          ) : (
            <div className="space-y-2">
              {hiddenChats.map((chat) => {
                const chatTitle = getHiddenChatTitle(chat, user.id, t);
                const peer =
                  chat.type === 'direct'
                    ? chat.participants.find((p) => p.id !== user.id)
                    : undefined;
                const isBusy = unhidingChatId === chat.id;
                return (
                  <div
                    key={chat.id}
                    className="rounded-2xl bg-[var(--tc-surface-2)]/70 border border-[var(--tc-border)] px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Avatar
                        name={chatTitle}
                        imageUrl={peer?.avatarUrl}
                        color={peer?.avatarColor || chat.avatarColor}
                        size="sm"
                        isOnline={Boolean(peer?.isOnline)}
                        isSaved={chat.type === 'saved'}
                        isGroup={chat.type === 'group' || chat.type === 'channel'}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[var(--tc-text)] truncate">
                          {chatTitle}
                        </div>
                        <div className="text-xs text-[var(--tc-text-muted)] truncate">
                          {getHiddenChatPreview(chat, t)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        if (isBusy) return;
                        setUnhidingChatId(chat.id);
                        try {
                          await onUnhideChat(chat.id);
                        } finally {
                          setUnhidingChatId(null);
                        }
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5 shrink-0" />
                      <span>{isBusy ? '...' : t.unarchiveChatAction}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* PWA Home Screen & Updates Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3 tc-shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)] truncate">
                  {t.installSectionTitle}
                </div>
                <div className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                  {t.installSectionHint}
                </div>
              </div>
            </div>
            {isStandalone && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.installInstalledBadge}</span>
              </span>
            )}
          </div>

          {!isStandalone && (
            <button
              type="button"
              onClick={async () => {
                if (canInstallNative) {
                  const accepted = await promptInstall();
                  if (accepted) return;
                }
                setInstallModalOpen(true);
              }}
              className="w-full min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
            >
              <Download className="w-4 h-4" />
              <span>{t.installAppButton}</span>
            </button>
          )}

            {showIosGuide && (
              <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-3.5 flex items-start gap-3">
                <Share className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--tc-text)]">{t.installIosHint}</div>
                  <p className="text-[11px] text-[var(--tc-text-muted)] leading-relaxed">
                    {t.installIosSteps}
                  </p>
                </div>
              </div>
            )}

            {(onCheckForUpdate || onApplyUpdate) && (
              <div className="space-y-2">
                {pwaUpdateAvailable && onApplyUpdate && (
                  <button
                    type="button"
                    onClick={() => void onApplyUpdate()}
                    className="w-full min-h-[42px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
                  >
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>{t.pwaUpdateAppAction}</span>
                  </button>
                )}
                {onCheckForUpdate && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={updateCheckStatus === 'checking'}
                      onClick={async () => {
                        setUpdateCheckStatus('checking');
                        try {
                          const found = await onCheckForUpdate();
                          setUpdateCheckStatus(found ? 'idle' : 'up-to-date');
                        } catch {
                          setUpdateCheckStatus('up-to-date');
                        }
                      }}
                      className="flex-1 min-h-[42px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-4 h-4 shrink-0 ${updateCheckStatus === 'checking' ? 'animate-spin' : ''}`}
                      />
                      <span>{t.pwaCheckUpdateButton}</span>
                    </button>
                    {!pwaUpdateAvailable && onApplyUpdate && (
                      <button
                        type="button"
                        onClick={() => void onApplyUpdate()}
                        className="min-h-[42px] px-3.5 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-1.5 cursor-pointer tc-press shrink-0"
                        title={t.pwaUpdateAppAction}
                      >
                        <span>{t.pwaUpdateButton}</span>
                      </button>
                    )}
                  </div>
                )}
                {updateCheckStatus === 'up-to-date' && (
                  <div className="text-[11px] text-center text-emerald-600 dark:text-emerald-400 font-medium">
                    {t.pwaUpToDateNotice}
                  </div>
                )}
              </div>
            )}
          </div>

        {/* Google Cloud Sync Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[var(--tc-text)]">{t.cloudSyncTitle}</div>
              <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                {cloudUser?.email ? cloudUser.email : t.cloudSyncHint}
              </div>
            </div>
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
                    tajchatUserId: user.id,
                    preferredLang: lang,
                    themeMode: theme,
                    appIconVariant: appearanceSettings.appIconVariant || getSavedAppIconVariant(),
                    wallpaper: appearanceSettings.wallpaper,
                    fontSize: appearanceSettings.fontSize,
                    showContactPhotoWatermark: appearanceSettings.showContactPhotoWatermark,
                    mutedChatIds: user.mutedChatIds || [],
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
                      tajchatUserId: user.id,
                      preferredLang: lang,
                      themeMode: theme,
                      appIconVariant: appearanceSettings.appIconVariant || getSavedAppIconVariant(),
                      wallpaper: appearanceSettings.wallpaper,
                      fontSize: appearanceSettings.fontSize,
                      showContactPhotoWatermark: appearanceSettings.showContactPhotoWatermark,
                      mutedChatIds: user.mutedChatIds || [],
                    });
                    setCloudNotice(t.cloudSyncSavedNotice);
                  } catch {
                    setCloudError(t.cloudSyncErrorNotice);
                  } finally {
                    setCloudBusy(false);
                  }
                }}
                className="flex-1 min-w-[130px] min-h-[44px] px-3.5 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold cursor-pointer tc-press disabled:opacity-60"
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
                      if (onApplyCloudSettings) {
                        await onApplyCloudSettings(loaded);
                      }
                      setCloudNotice(t.cloudSyncRestoredNotice);
                    }
                  } catch {
                    setCloudError(t.cloudSyncErrorNotice);
                  } finally {
                    setCloudBusy(false);
                  }
                }}
                className="flex-1 min-w-[130px] min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] cursor-pointer tc-press disabled:opacity-60"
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
        </div>

        {/* Database / Auth Readiness Info */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 flex items-start gap-3 tc-shadow-card">
          <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
            {t.dbReadyNote}
          </div>
        </div>

        {/* Help & Feedback Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3.5 tc-shadow-card">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[var(--tc-text)]">{t.helpFeedbackTitle}</div>
              <div className="text-xs text-[var(--tc-text-muted)] mt-0.5 leading-relaxed">
                {t.helpFeedbackHint}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            className="w-full min-h-[44px] px-4 rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-2 cursor-pointer tc-press hover:opacity-90"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>{t.helpFeedbackOpenButton}</span>
          </button>
        </div>

        {/* Legal & Google Play Account Deletion Card */}
        <div className="rounded-[24px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 space-y-3 tc-shadow-card">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[var(--tc-accent-cyan-soft)] text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--tc-text)]">{t.legalSectionTitle}</h2>
              <p className="text-xs text-[var(--tc-text-muted)]">{t.releaseUrlsLabel}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLegalModalTab('privacy')}
              className="min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] flex items-center gap-2 cursor-pointer tc-press"
            >
              <ShieldCheck className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              <span className="truncate">{t.privacyPolicyLink}</span>
            </button>

            <button
              type="button"
              onClick={() => setLegalModalTab('terms')}
              className="min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-text)] flex items-center gap-2 cursor-pointer tc-press"
            >
              <FileText className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              <span className="truncate">{t.termsOfServiceLink}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLegalModalTab('delete-account')}
            className="w-full min-h-[44px] px-3.5 rounded-2xl bg-red-500/8 hover:bg-red-500/15 border border-red-500/25 text-xs font-semibold text-red-600 dark:text-red-300 flex items-center justify-center gap-2 cursor-pointer tc-press"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{t.deleteAccountLink}</span>
          </button>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[48px] rounded-2xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/30 text-red-600 dark:text-red-300 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer tc-press"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.logoutButton}</span>
        </button>
      </div>

      {pinModalOpen && (
        <PinLockModal
          mode="setup"
          userId={user.id}
          t={t}
          onSetupComplete={() => {
            setPinEnabled(true);
            setPinModalOpen(false);
            setPinNotice('');
          }}
          onCancel={() => setPinModalOpen(false)}
        />
      )}

      {legalModalTab && (
        <LegalDocsView
          mode="modal"
          initialTab={legalModalTab}
          lang={lang}
          onChangeLang={onChangeLang}
          t={t}
          currentUser={user}
          onAccountDeleted={() => {
            setLegalModalTab(null);
            if (onAccountDeleted) {
              onAccountDeleted();
            } else {
              onLogout();
            }
          }}
          onClose={() => setLegalModalTab(null)}
        />
      )}

      <HelpFeedbackModal
        open={helpModalOpen}
        lang={lang}
        t={t}
        onClose={() => setHelpModalOpen(false)}
      />

      <QrInviteModal
        open={myQrOpen}
        mode="profile"
        username={user.username}
        displayName={user.displayName}
        t={t}
        onClose={() => setMyQrOpen(false)}
      />

      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        t={t}
        isIOS={isIOS}
        isAndroid={isAndroid}
        canInstallNative={canInstallNative}
        onPromptInstall={promptInstall}
      />
    </div>
  );
}
