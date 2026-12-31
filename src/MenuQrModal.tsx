import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  Copy,
  ImageUp,
  Link2,
  QrCode,
  Share2,
  Smartphone,
  VideoOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { approveQrLinkChallenge } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { SelfUser } from '../types';
import { getPublicShareOrigin } from '../utils/publicOrigin';
import { Avatar } from './Avatar';

interface MenuQrModalProps {
  open: boolean;
  user: SelfUser;
  t: TranslationDict;
  onClose: () => void;
}

export function MenuQrModal({ open, user, t, onClose }: MenuQrModalProps) {
  const [tab, setTab] = useState<'my-qr' | 'link-device'>('my-qr');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [linkInput, setLinkInput] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkNotice, setLinkNotice] = useState('');
  const [linkError, setLinkError] = useState('');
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
    if (!open || tab !== 'link-device') {
      stopCamera();
    }
  }, [open, tab, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const personalUrl = useMemo(() => {
    const origin = getPublicShareOrigin();
    const clean = (user.username || '').trim();
    if (!clean) return origin;
    return origin ? `${origin}/?u=${encodeURIComponent(clean)}` : `/?u=${encodeURIComponent(clean)}`;
  }, [user.username]);

  useEffect(() => {
    if (!open || !personalUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(personalUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, personalUrl]);

  const submitDeviceCode = useCallback(
    async (raw: string) => {
      const payload = raw.trim();
      if (!payload || linkBusy) return;
      setLinkBusy(true);
      setLinkError('');
      setLinkNotice('');
      try {
        await approveQrLinkChallenge({ qrPayload: payload });
        setLinkNotice(t.linkDeviceSuccessNotice);
        setLinkInput('');
      } catch {
        setLinkError(t.linkDeviceErrorNotice);
      } finally {
        setLinkBusy(false);
      }
    },
    [linkBusy, t.linkDeviceErrorNotice, t.linkDeviceSuccessNotice],
  );

  const startCamera = useCallback(async () => {
    setLinkError('');
    setLinkNotice('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setLinkError(t.qrCameraDeniedError);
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
      setLinkError(t.qrCameraDeniedError);
    }
  }, [stopCamera, t.qrCameraDeniedError]);

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {});

    scanTimerRef.current = window.setInterval(() => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;
      const w = videoRef.current.videoWidth;
      const h = videoRef.current.videoHeight;
      if (!w || !h) return;

      const canvas = canvasRef.current || document.createElement('canvas');
      canvasRef.current = canvas;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(videoRef.current, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
      if (decoded?.data) {
        const value = decoded.data.trim();
        stopCamera();
        setLinkInput(value);
        void submitDeviceCode(value);
      }
    }, 260);

    return () => {
      if (scanTimerRef.current !== null) {
        window.clearInterval(scanTimerRef.current);
        scanTimerRef.current = null;
      }
    };
  }, [cameraActive, stopCamera, submitDeviceCode]);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLinkError('');
    setLinkNotice('');

    try {
      const imgUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
          el.src = imgUrl;
        });
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setLinkError(t.qrNotRecognizedError);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (!decoded?.data) {
          setLinkError(t.qrNotRecognizedError);
          return;
        }
        const value = decoded.data.trim();
        setLinkInput(value);
        await submitDeviceCode(value);
      } finally {
        URL.revokeObjectURL(imgUrl);
      }
    } catch {
      setLinkError(t.qrNotRecognizedError);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto -mt-1" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.qrLoginTab}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label={t.closeButton}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
          <button
            type="button"
            onClick={() => setTab('my-qr')}
            className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all tc-press ${
              tab === 'my-qr'
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.myQrOpenButton}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('link-device')}
            className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all tc-press ${
              tab === 'link-device'
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.linkDeviceButton}</span>
          </button>
        </div>

        {tab === 'my-qr' ? (
          <div className="space-y-4">
            <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed text-center">
              {t.myQrCodeHint}
            </p>
            <div className="flex justify-center">
              {qrDataUrl ? (
                <div className="bg-white p-4 rounded-3xl shadow-md border border-slate-200 flex flex-col items-center">
                  <img
                    src={qrDataUrl}
                    alt={`@${user.username}`}
                    className="w-48 h-48 object-contain rounded-xl"
                  />
                  <div className="mt-2.5 flex items-center gap-2 max-w-[210px]">
                    <Avatar
                      name={user.displayName}
                      imageUrl={user.avatarUrl}
                      color={user.avatarColor}
                      size="sm"
                    />
                    <div className="min-w-0 text-left">
                      <div className="text-xs font-bold text-slate-900 truncate">{user.displayName}</div>
                      <div className="text-[11px] font-mono-tabular text-slate-500 truncate">
                        @{user.username}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-52 h-52 rounded-3xl bg-[var(--tc-input)] border border-[var(--tc-border)] flex items-center justify-center text-xs text-[var(--tc-text-muted)]">
                  ...
                </div>
              )}
            </div>

            {personalUrl && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-input)] px-3 min-h-[42px]">
                  <Link2 className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <input
                    type="text"
                    readOnly
                    value={personalUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full bg-transparent text-xs font-mono text-[var(--tc-text)] outline-none truncate"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(personalUrl);
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 1800);
                      } catch {
                        // Ignore clipboard failure
                      }
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer tc-press"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? t.linkCopiedNotice : t.copyLinkButton}</span>
                  </button>
                  {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.share({
                            title: user.displayName,
                            text: t.myQrCodeHint,
                            url: personalUrl,
                          });
                        } catch {
                          // Cancelled
                        }
                      }}
                      aria-label={t.inviteToTajChatButton}
                      className="min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-text)] text-xs font-semibold flex items-center justify-center cursor-pointer tc-press"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">{t.linkDeviceHint}</p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => (cameraActive ? stopCamera() : void startCamera())}
                className={`min-h-[44px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tc-press ${
                  cameraActive
                    ? 'bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-200'
                    : 'tc-gradient-soft border border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)]'
                }`}
              >
                {cameraActive ? <VideoOff className="w-4 h-4 shrink-0" /> : <Camera className="w-4 h-4 shrink-0" />}
                <span className="truncate">{cameraActive ? t.qrStopCameraButton : t.qrStartCameraButton}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] flex items-center justify-center gap-1.5 cursor-pointer tc-press"
              >
                <ImageUp className="w-4 h-4 shrink-0 text-[var(--tc-accent-cyan)]" />
                <span className="truncate">{t.qrUploadPhotoButton}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleImageUpload(e)}
                className="hidden"
              />
            </div>

            {cameraActive && (
              <div className="relative rounded-2xl overflow-hidden bg-black border border-[var(--tc-border-strong)]">
                <video ref={videoRef} playsInline muted className="w-full h-52 object-cover" />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-36 h-36 rounded-2xl border-2 border-teal-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.32)]" />
                </div>
              </div>
            )}

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitDeviceCode(linkInput);
              }}
              className="space-y-2.5"
            >
              <input
                type="text"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder={t.linkDeviceInputPlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs font-mono text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
              {linkNotice && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{linkNotice}</span>
                </div>
              )}
              {linkError && (
                <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200">
                  {linkError}
                </div>
              )}
              <button
                type="submit"
                disabled={linkBusy || !linkInput.trim()}
                className="w-full min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-xs font-bold disabled:opacity-50 cursor-pointer tc-press"
              >
                {linkBusy ? '...' : t.linkDeviceConfirmButton}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
