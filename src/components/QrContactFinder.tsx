import jsQR from 'jsqr';
import {
  Camera,
  Check,
  ImageUp,
  LogIn,
  MessageSquareText,
  QrCode,
  Search,
  UserPlus,
  VideoOff,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiError, lookupPublicUserByQr } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { UserPublic } from '../types';
import { Avatar } from './Avatar';

interface QrContactFinderProps {
  t: TranslationDict;
  mode: 'auth' | 'in-app';
  savedContactIds?: string[];
  busyContactId?: string | null;
  onSelectAuthAction?: (targetMode: 'login' | 'register', username: string) => void;
  onStartChat?: (user: UserPublic) => void;
  onToggleSavedContact?: (user: UserPublic) => void;
}

export function QrContactFinder({
  t,
  mode,
  savedContactIds = [],
  busyContactId = null,
  onSelectAuthAction,
  onStartChat,
  onToggleSavedContact,
}: QrContactFinderProps) {
  const [queryInput, setQueryInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [foundUser, setFoundUser] = useState<UserPublic | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const performLookup = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      if (trimmed.toLowerCase().startsWith('tajchat-link:') || /[?&]link=/.test(trimmed)) {
        setFoundUser(null);
        setErrorMsg(t.qrWrongDeviceLinkHint);
        return;
      }

      setSearching(true);
      setErrorMsg('');
      try {
        const res = await lookupPublicUserByQr(trimmed);
        setFoundUser(res.user);
      } catch (err) {
        setFoundUser(null);
        if (err instanceof ApiError && err.code === 'QR_IS_DEVICE_LINK') {
          setErrorMsg(t.qrWrongDeviceLinkHint);
        } else if (err instanceof ApiError && err.code === 'RATE_LIMIT_EXCEEDED') {
          setErrorMsg(t.errors.RATE_LIMIT_EXCEEDED);
        } else {
          setErrorMsg(t.qrContactNotFoundError);
        }
      } finally {
        setSearching(false);
      }
    },
    [t.errors.RATE_LIMIT_EXCEEDED, t.qrContactNotFoundError, t.qrWrongDeviceLinkHint],
  );

  const startCamera = useCallback(async () => {
    setErrorMsg('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg(t.qrCameraDeniedError);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      stopCamera();
      setErrorMsg(t.qrCameraDeniedError);
    }
  }, [stopCamera, t.qrCameraDeniedError]);

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {});

    scanTimerRef.current = window.setInterval(() => {
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
      const canvas = canvasRef.current || document.createElement('canvas');
      canvasRef.current = canvas;
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
      const w = Math.max(1, Math.round(video.videoWidth * scale));
      const h = Math.max(1, Math.round(video.videoHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (decoded?.data) {
        stopCamera();
        setQueryInput(decoded.data);
        void performLookup(decoded.data);
      }
    }, 180);

    return () => {
      if (scanTimerRef.current !== null) {
        window.clearInterval(scanTimerRef.current);
        scanTimerRef.current = null;
      }
    };
  }, [cameraActive, performLookup, stopCamera]);

  async function handleImageSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    stopCamera();

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
        el.src = objectUrl;
      });
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || 300) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || 300) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        setErrorMsg(t.qrNotRecognizedError);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (!decoded?.data) {
        setFoundUser(null);
        setErrorMsg(t.qrNotRecognizedError);
        return;
      }
      setQueryInput(decoded.data);
      await performLookup(decoded.data);
    } catch {
      setErrorMsg(t.qrNotRecognizedError);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void performLookup(queryInput);
  }

  const isSaved = foundUser ? savedContactIds.includes(foundUser.id) : false;
  const isBusy = foundUser ? busyContactId === foundUser.id : false;

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center justify-center gap-2 text-sm font-bold text-[var(--tc-text)]">
          <QrCode className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
          <span>{t.qrFindTitle}</span>
        </div>
        <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">{t.qrFindHint}</p>
      </div>

      {/* Camera & Upload Action Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            if (cameraActive) {
              stopCamera();
            } else {
              void startCamera();
            }
          }}
          className={`min-h-[44px] px-3.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer tc-press ${
            cameraActive
              ? 'bg-rose-500/15 border border-rose-500/35 text-rose-500'
              : 'tc-gradient-bg tc-shadow-glow text-white'
          }`}
        >
          {cameraActive ? <VideoOff className="w-4 h-4 shrink-0" /> : <Camera className="w-4 h-4 shrink-0" />}
          <span>{cameraActive ? t.qrStopCameraButton : t.qrStartCameraButton}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-2 cursor-pointer tc-press"
        >
          <ImageUp className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
          <span>{t.qrUploadPhotoButton}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelected}
          className="hidden"
        />
      </div>

      {/* Live Camera Viewfinder */}
      {cameraActive && (
        <div className="relative rounded-2xl overflow-hidden bg-black border border-[var(--tc-border-strong)]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-60 object-cover block"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-40 h-40 rounded-2xl border-2 border-cyan-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
        </div>
      )}

      {/* Paste Link or @username */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={t.qrPastePlaceholder}
            className="w-full min-h-[44px] pl-10 pr-3 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs sm:text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
          />
        </div>
        <button
          type="submit"
          disabled={searching || !queryInput.trim()}
          className="min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] cursor-pointer tc-press disabled:opacity-50 shrink-0"
        >
          {searching ? '...' : t.qrFindButton}
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200 text-left"
        >
          {errorMsg}
        </div>
      )}

      {/* Found Contact Result */}
      {foundUser && (
        <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-4 space-y-3 text-left tc-screen-enter">
          <div className="flex items-center gap-3">
            <Avatar
              name={foundUser.displayName}
              imageUrl={foundUser.avatarUrl}
              color={foundUser.avatarColor}
              size="lg"
              isOnline={Boolean(foundUser.isOnline)}
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold text-[var(--tc-text)] truncate">
                {foundUser.displayName}
              </div>
              <div className="text-xs font-mono-tabular text-[var(--tc-accent-cyan)] truncate">
                @{foundUser.username}
              </div>
              {foundUser.bio && (
                <div className="text-xs text-[var(--tc-text-muted)] mt-1 line-clamp-2">
                  {foundUser.bio}
                </div>
              )}
            </div>
          </div>

          {mode === 'auth' ? (
            <>
              <p className="text-[11px] text-[var(--tc-text-muted)] leading-relaxed">
                {t.qrLoginToChatHint}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectAuthAction?.('login', foundUser.username)}
                  className="min-h-[42px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.qrLoginAndOpenButton}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAuthAction?.('register', foundUser.username)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-[var(--tc-border-strong)] text-[var(--tc-text)] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span>{t.qrRegisterAndOpenButton}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onStartChat?.(foundUser)}
                className="min-h-[42px] px-3.5 rounded-xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer tc-press"
              >
                <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
                <span>{t.startChatAction}</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onToggleSavedContact?.(foundUser)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer tc-press ${
                  isSaved
                    ? 'bg-[var(--tc-surface)] border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)]'
                    : 'bg-[var(--tc-surface)] border-[var(--tc-border)] text-[var(--tc-text)] hover:border-[var(--tc-border-strong)]'
                }`}
              >
                {isSaved ? <Check className="w-3.5 h-3.5 shrink-0" /> : <UserPlus className="w-3.5 h-3.5 shrink-0" />}
                <span>{isSaved ? t.inContactsBadge : t.addToContactsAction}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
