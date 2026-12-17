import {
  Aperture,
  Ban,
  Contrast,
  FlipHorizontal2,
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  Phone,
  PhoneOff,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sun,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import type { CallMediaType, CallSignalEvent, UserPublic } from '../types';
import { getRtcConfiguration } from '../webrtc/iceConfig';
import { Avatar } from './Avatar';

export interface ActiveCallSession {
  callId: string;
  chatId: string;
  peer: UserPublic;
  mediaType: CallMediaType;
  direction: 'outgoing' | 'incoming';
  phase: 'ringing' | 'active' | 'ended';
  autoAccept?: boolean;
  endReason?: 'no_answer' | 'offline' | 'busy' | 'rejected' | 'hangup' | 'error';
}

interface CallOverlayProps {
  session: ActiveCallSession | null;
  t: TranslationDict;
  sendWsMessage: (type: string, payload: unknown) => boolean;
  registerSignalHandler: (handler: ((ev: CallSignalEvent) => void) | null) => void;
  onUpdateSession: (updater: (prev: ActiveCallSession | null) => ActiveCallSession | null) => void;
  onClose: () => void;
}

type VideoEffectId = 'none' | 'blur' | 'grayscale' | 'sepia' | 'mirror';

function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function encodeInt16Base64(samples: Int16Array): string {
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  let bin = '';
  const chunk = 0x4000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function decodeInt16Base64(b64: string): Float32Array {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i += 1) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function downsampleFloat32ToInt16(input: Float32Array, inputRate: number, targetRate = 16000): Int16Array {
  if (inputRate <= targetRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const ratio = inputRate / targetRate;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(outLength);
  for (let i = 0; i < outLength; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j += 1) {
      sum += input[j];
      count += 1;
    }
    const avg = count > 0 ? sum / count : 0;
    const clamped = Math.max(-1, Math.min(1, avg));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out;
}

function applyPixelColorFallback(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: 'grayscale' | 'sepia',
) {
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (mode === 'grayscale') {
        const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        data[i] = lum;
        data[i + 1] = lum;
        data[i + 2] = lum;
      } else {
        data[i] = Math.min(255, Math.round(r * 0.393 + g * 0.769 + b * 0.189));
        data[i + 1] = Math.min(255, Math.round(r * 0.349 + g * 0.686 + b * 0.168));
        data[i + 2] = Math.min(255, Math.round(r * 0.272 + g * 0.534 + b * 0.131));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore pixel fallback failures
  }
}

export function CallOverlay({
  session,
  t,
  sendWsMessage,
  registerSignalHandler,
  onUpdateSession,
  onClose,
}: CallOverlayProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [connectionHint, setConnectionHint] = useState('');
  const [permissionBlocked, setPermissionBlocked] = useState<'denied' | 'https' | null>(null);
  const [videoEffect, setVideoEffect] = useState<VideoEffectId>('none');
  const [effectsMenuOpen, setEffectsMenuOpen] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [, setRemoteTrackRevision] = useState(0);
  const [relayFallbackActive, setRelayFallbackActive] = useState(false);
  const [remoteRelayFrame, setRemoteRelayFrame] = useState<string | null>(null);

  // Draggable PiP position for own camera in video call
  const [pipPos, setPipPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 16, y: 76 };
    return { x: Math.max(12, window.innerWidth - 156), y: 76 };
  });
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    offsetX: number;
    offsetY: number;
  }>({ active: false, pointerId: -1, offsetX: 0, offsetY: 0 });

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const rawVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const processedVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const effectTimerRef = useRef<number | null>(null);
  const sourceVideoElRef = useRef<HTMLVideoElement | null>(null);
  const effectCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const blurScratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeEffectRef = useRef<VideoEffectId>('none');
  const effectPipelineGenRef = useRef(0);
  const isCameraOffRef = useRef(false);
  const isMutedRef = useRef(false);
  const isSpeakerOnRef = useRef(true);
  const isScreenSharingRef = useRef(false);
  const rtcConnectedRef = useRef(false);
  const relayFallbackActiveRef = useRef(false);
  const relayPlayCtxRef = useRef<AudioContext | null>(null);
  const relayPlayGainRef = useRef<GainNode | null>(null);
  const relayNextPlayTimeRef = useRef(0);

  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const inviteSentForCallIdRef = useRef<string | null>(null);
  const sessionRef = useRef<ActiveCallSession | null>(session);
  const ringFallbackTimerRef = useRef<number | null>(null);
  const autoCloseTimerRef = useRef<number | null>(null);
  const ringAudioCtxRef = useRef<AudioContext | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    activeEffectRef.current = videoEffect;
  }, [videoEffect]);

  useEffect(() => {
    isCameraOffRef.current = isCameraOff;
  }, [isCameraOff]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isSpeakerOnRef.current = isSpeakerOn;
    if (relayPlayGainRef.current) {
      relayPlayGainRef.current.gain.value = isSpeakerOn ? 1.0 : 0.45;
    }
  }, [isSpeakerOn]);

  useEffect(() => {
    relayFallbackActiveRef.current = relayFallbackActive;
  }, [relayFallbackActive]);

  const stopEffectsPipeline = useCallback((resetSelection: boolean) => {
    effectPipelineGenRef.current += 1;
    if (effectTimerRef.current !== null) {
      window.clearInterval(effectTimerRef.current);
      effectTimerRef.current = null;
    }
    if (processedVideoTrackRef.current) {
      try {
        processedVideoTrackRef.current.stop();
      } catch {
        // Ignore track stop errors
      }
      processedVideoTrackRef.current = null;
    }
    if (sourceVideoElRef.current) {
      try {
        sourceVideoElRef.current.pause();
        sourceVideoElRef.current.srcObject = null;
      } catch {
        // Ignore cleanup errors
      }
      sourceVideoElRef.current = null;
    }
    effectCanvasRef.current = null;
    fgCanvasRef.current = null;
    blurScratchCanvasRef.current = null;

    if (resetSelection) {
      activeEffectRef.current = 'none';
      setVideoEffect('none');
      setEffectsMenuOpen(false);
    }
  }, []);

  const stopMediaAndRtc = useCallback(() => {
    stopEffectsPipeline(true);
    if (ringFallbackTimerRef.current) {
      window.clearTimeout(ringFallbackTimerRef.current);
      ringFallbackTimerRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // Ignore close errors
      }
      pcRef.current = null;
    }
    if (screenTrackRef.current) {
      try {
        screenTrackRef.current.onended = null;
        screenTrackRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      screenTrackRef.current = null;
    }
    isScreenSharingRef.current = false;
    setIsScreenSharing(false);
    if (rawVideoTrackRef.current) {
      try {
        rawVideoTrackRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      rawVideoTrackRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current = null;
    }
    pendingIceRef.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    if (ringAudioCtxRef.current) {
      ringAudioCtxRef.current.close().catch(() => {});
      ringAudioCtxRef.current = null;
    }
    if (relayPlayCtxRef.current) {
      relayPlayCtxRef.current.close().catch(() => {});
      relayPlayCtxRef.current = null;
      relayPlayGainRef.current = null;
    }
    relayNextPlayTimeRef.current = 0;
    rtcConnectedRef.current = false;
    relayFallbackActiveRef.current = false;
    setRelayFallbackActive(false);
    setRemoteRelayFrame(null);
  }, [stopEffectsPipeline]);

  const scheduleAutoClose = useCallback(
    (delayMs = 2200) => {
      if (autoCloseTimerRef.current) window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = window.setTimeout(() => {
        autoCloseTimerRef.current = null;
        stopMediaAndRtc();
        onClose();
      }, delayMs);
    },
    [onClose, stopMediaAndRtc],
  );

  // Clean up on full close / unmount
  useEffect(() => {
    if (!session) {
      inviteSentForCallIdRef.current = null;
      setIsMuted(false);
      setIsCameraOff(false);
      setIsSpeakerOn(true);
      setFacingMode('user');
      setElapsedSec(0);
      setConnectionHint('');
      setPermissionBlocked(null);
      setIsScreenSharing(false);
      isScreenSharingRef.current = false;
      if (autoCloseTimerRef.current) {
        window.clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
      stopMediaAndRtc();
    }
  }, [session?.callId, Boolean(session), stopMediaAndRtc]);

  useEffect(() => {
    return () => {
      if (autoCloseTimerRef.current) window.clearTimeout(autoCloseTimerRef.current);
      stopMediaAndRtc();
    };
  }, [stopMediaAndRtc]);

  // Keep draggable PiP window clamped inside viewport when session opens or window resizes
  useEffect(() => {
    if (!session || typeof window === 'undefined') return;
    const clampPip = () => {
      const pipW = window.innerWidth >= 640 ? 144 : 112;
      const pipH = window.innerWidth >= 640 ? 192 : 160;
      const maxX = Math.max(12, window.innerWidth - pipW - 12);
      const maxY = Math.max(12, window.innerHeight - pipH - 130);
      setPipPos((prev) => ({
        x: Math.min(maxX, Math.max(12, prev.x)),
        y: Math.min(maxY, Math.max(12, prev.y)),
      }));
    };
    const pipW = window.innerWidth >= 640 ? 144 : 112;
    setPipPos({ x: Math.max(12, window.innerWidth - pipW - 12), y: 76 });
    window.addEventListener('resize', clampPip);
    return () => window.removeEventListener('resize', clampPip);
  }, [session?.callId]);

  // Listen to remote track mute/unmute/ended so UI updates reactively
  useEffect(() => {
    if (!remoteStream) {
      setRemoteVideoReady(false);
      return;
    }
    const bump = () => setRemoteTrackRevision((n) => n + 1);
    const onMute = () => {
      setRemoteTrackRevision((n) => n + 1);
    };
    const onUnmute = () => {
      setRemoteTrackRevision((n) => n + 1);
    };
    const tracks = remoteStream.getTracks();
    tracks.forEach((tr) => {
      tr.addEventListener('unmute', onUnmute);
      tr.addEventListener('mute', onMute);
      tr.addEventListener('ended', bump);
    });
    return () => {
      tracks.forEach((tr) => {
        tr.removeEventListener('unmute', onUnmute);
        tr.removeEventListener('mute', onMute);
        tr.removeEventListener('ended', bump);
      });
    };
  }, [remoteStream]);

  // Attach media streams to <video> / <audio> elements whenever refs or streams change
  useEffect(() => {
    const vid = localVideoRef.current;
    if (vid && localStream) {
      if (vid.srcObject !== localStream) {
        vid.srcObject = localStream;
      }
      vid.play().catch(() => {});
    }
  }, [localStream, session?.phase, isCameraOff, isScreenSharing]);

  const hasRemoteVideoTrack = Boolean(
    remoteStream &&
      remoteStream.getVideoTracks().some((tr) => tr.readyState === 'live' && !tr.muted),
  );

  useEffect(() => {
    if (!hasRemoteVideoTrack) {
      setRemoteVideoReady(false);
    }
  }, [hasRemoteVideoTrack]);

  useEffect(() => {
    const vid = remoteVideoRef.current;
    if (vid && remoteStream) {
      if (vid.srcObject !== remoteStream) {
        vid.srcObject = remoteStream;
      }
      if (vid.readyState >= 2 && vid.videoWidth > 0) {
        setRemoteVideoReady(true);
      }
      vid.play().catch(() => {});
    }
    const aud = remoteAudioRef.current;
    if (aud && remoteStream) {
      if (aud.srcObject !== remoteStream) {
        aud.srcObject = remoteStream;
      }
      aud.play().catch(() => {});
    }
  }, [remoteStream, session?.phase, hasRemoteVideoTrack]);

  // Subtle Web Audio ringtone while ringing
  useEffect(() => {
    if (!session || session.phase !== 'ringing' || permissionBlocked) return;
    let stopped = false;

    function playPulse() {
      if (stopped) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!ringAudioCtxRef.current || ringAudioCtxRef.current.state === 'closed') {
          ringAudioCtxRef.current = new AudioCtx();
        }
        const ctx = ringAudioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = session?.direction === 'incoming' ? 520 : 425;
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
      } catch {
        // Autoplay policy may block audio before user gesture
      }
    }

    playPulse();
    const interval = window.setInterval(playPulse, 2300);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      if (ringAudioCtxRef.current && session.phase !== 'ringing') {
        ringAudioCtxRef.current.close().catch(() => {});
        ringAudioCtxRef.current = null;
      }
    };
  }, [session?.callId, session?.phase, session?.direction, permissionBlocked]);

  // Active call duration timer
  useEffect(() => {
    if (!session || session.phase !== 'active') return;
    setElapsedSec(0);
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [session?.callId, session?.phase]);

  const requestUserMedia = useCallback(async (mediaType: CallMediaType): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionBlocked(window.isSecureContext ? 'denied' : 'https');
      return null;
    }
    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
    try {
      let stream: MediaStream;
      if (mediaType === 'video') {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
            video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          });
        } catch (err) {
          const name = err instanceof Error ? err.name : '';
          if (
            name === 'NotFoundError' ||
            name === 'NotReadableError' ||
            name === 'OverconstrainedError' ||
            name === 'AbortError'
          ) {
            // Camera missing or busy (e.g. another tab/device): fall back to audio-only so remote video still displays
            stream = await navigator.mediaDevices.getUserMedia({
              audio: audioConstraints,
              video: false,
            });
          } else {
            throw err;
          }
        }
      } else {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraints,
          video: false,
        });
      }
      const vidTrack = stream.getVideoTracks()[0] || null;
      rawVideoTrackRef.current = vidTrack;
      localStreamRef.current = stream;
      setLocalStream(stream);
      const camMissing = mediaType === 'video' && !vidTrack;
      isCameraOffRef.current = camMissing;
      setIsCameraOff(camMissing);
      setPermissionBlocked(null);
      return stream;
    } catch {
      setPermissionBlocked(window.isSecureContext ? 'denied' : 'https');
      return null;
    }
  }, []);

  // Ensure effects pipeline only runs during active video calls
  useEffect(() => {
    if (!session || session.mediaType !== 'video' || session.phase !== 'active') {
      if (
        processedVideoTrackRef.current ||
        activeEffectRef.current !== 'none' ||
        effectsMenuOpen
      ) {
        stopEffectsPipeline(true);
      }
    }
  }, [session?.callId, session?.mediaType, session?.phase, effectsMenuOpen, stopEffectsPipeline]);

  const applyVideoEffect = useCallback(
    async (nextEffect: VideoEffectId) => {
      const current = sessionRef.current;
      if (!current || current.mediaType !== 'video' || current.phase !== 'active') {
        return;
      }

      activeEffectRef.current = nextEffect;
      setVideoEffect(nextEffect);

      const rawTrack = rawVideoTrackRef.current;
      const audioTracks = localStreamRef.current?.getAudioTracks() || [];

      if (nextEffect === 'none') {
        effectPipelineGenRef.current += 1;
        if (rawTrack && rawTrack.readyState === 'live') {
          rawTrack.enabled = !isCameraOffRef.current;
          if (pcRef.current) {
            const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
            if (sender && sender.track !== rawTrack) {
              await sender.replaceTrack(rawTrack).catch(() => {});
            }
          }
          if (activeEffectRef.current === 'none') {
            const restored = new MediaStream([...audioTracks, rawTrack]);
            localStreamRef.current = restored;
            setLocalStream(restored);
          }
        }
        if (activeEffectRef.current === 'none') {
          stopEffectsPipeline(false);
        }
        return;
      }

      if (!rawTrack || rawTrack.readyState !== 'live') return;

      // If canvas pipeline is already running, activeEffectRef update takes effect on next frame
      if (processedVideoTrackRef.current && effectCanvasRef.current && sourceVideoElRef.current) {
        return;
      }

      const gen = ++effectPipelineGenRef.current;

      const srcVideo = document.createElement('video');
      srcVideo.muted = true;
      srcVideo.playsInline = true;
      srcVideo.autoplay = true;
      srcVideo.srcObject = new MediaStream([rawTrack]);
      sourceVideoElRef.current = srcVideo;

      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      effectCanvasRef.current = canvas;

      const ctx = canvas.getContext('2d', { willReadFrequently: false });
      if (!ctx) return;

      const fgCanvas = document.createElement('canvas');
      fgCanvasRef.current = fgCanvas;
      const blurScratch = document.createElement('canvas');
      blurScratchCanvasRef.current = blurScratch;

      const supportsCtxFilter = typeof ctx.filter === 'string';

      const drawFrame = () => {
        const vid = sourceVideoElRef.current;
        const c = effectCanvasRef.current;
        if (!vid || !c) return;
        const cCtx = c.getContext('2d');
        if (!cCtx) return;

        const vw = vid.videoWidth || 640;
        const vh = vid.videoHeight || 480;
        const scale = Math.min(1, 720 / Math.max(vw, vh));
        const w = Math.max(2, Math.round(vw * scale));
        const h = Math.max(2, Math.round(vh * scale));
        if (c.width !== w || c.height !== h) {
          c.width = w;
          c.height = h;
        }

        if (isCameraOffRef.current || vid.readyState < 2) {
          cCtx.fillStyle = '#0B0A10';
          cCtx.fillRect(0, 0, w, h);
          return;
        }

        const mode = activeEffectRef.current;
        cCtx.clearRect(0, 0, w, h);

        if (mode === 'mirror') {
          cCtx.save();
          cCtx.translate(w, 0);
          cCtx.scale(-1, 1);
          cCtx.drawImage(vid, 0, 0, w, h);
          cCtx.restore();
        } else if (mode === 'grayscale') {
          if (supportsCtxFilter) {
            cCtx.save();
            cCtx.filter = 'grayscale(100%)';
            cCtx.drawImage(vid, 0, 0, w, h);
            cCtx.restore();
          } else {
            cCtx.drawImage(vid, 0, 0, w, h);
            applyPixelColorFallback(cCtx, w, h, 'grayscale');
          }
        } else if (mode === 'sepia') {
          if (supportsCtxFilter) {
            cCtx.save();
            cCtx.filter = 'sepia(100%)';
            cCtx.drawImage(vid, 0, 0, w, h);
            cCtx.restore();
          } else {
            cCtx.drawImage(vid, 0, 0, w, h);
            applyPixelColorFallback(cCtx, w, h, 'sepia');
          }
        } else if (mode === 'blur') {
          // Draw soft blurred background across the whole frame
          const scratch = blurScratchCanvasRef.current;
          if (scratch) {
            const sw = Math.max(20, Math.round(w / 14));
            const sh = Math.max(15, Math.round(h / 14));
            if (scratch.width !== sw || scratch.height !== sh) {
              scratch.width = sw;
              scratch.height = sh;
            }
            const sCtx = scratch.getContext('2d');
            if (sCtx) {
              sCtx.imageSmoothingEnabled = true;
              sCtx.drawImage(vid, 0, 0, sw, sh);
              cCtx.save();
              cCtx.imageSmoothingEnabled = true;
              if (supportsCtxFilter) {
                cCtx.filter = 'blur(8px)';
              }
              cCtx.drawImage(scratch, -w * 0.04, -h * 0.04, w * 1.08, h * 1.08);
              cCtx.restore();
            }
          }

          // Composite sharp feathered foreground oval for the speaker
          const fg = fgCanvasRef.current;
          if (fg) {
            if (fg.width !== w || fg.height !== h) {
              fg.width = w;
              fg.height = h;
            }
            const fgCtx = fg.getContext('2d');
            if (fgCtx) {
              fgCtx.globalCompositeOperation = 'source-over';
              fgCtx.clearRect(0, 0, w, h);
              fgCtx.drawImage(vid, 0, 0, w, h);

              fgCtx.save();
              fgCtx.globalCompositeOperation = 'destination-in';
              const cx = w * 0.5;
              const cy = h * 0.46;
              const rx = Math.max(1, w * 0.32);
              const ry = Math.max(1, h * 0.44);
              fgCtx.translate(cx, cy);
              fgCtx.scale(1, ry / rx);
              const grad = fgCtx.createRadialGradient(0, 0, rx * 0.45, 0, 0, rx);
              grad.addColorStop(0, 'rgba(0,0,0,1)');
              grad.addColorStop(0.65, 'rgba(0,0,0,0.92)');
              grad.addColorStop(1, 'rgba(0,0,0,0)');
              fgCtx.fillStyle = grad;
              fgCtx.beginPath();
              fgCtx.arc(0, 0, rx * 1.5, 0, Math.PI * 2);
              fgCtx.fill();
              fgCtx.restore();

              cCtx.drawImage(fg, 0, 0);
            }
          }
        } else {
          cCtx.drawImage(vid, 0, 0, w, h);
        }
      };

      await srcVideo.play().catch(() => {});
      if (effectPipelineGenRef.current !== gen) {
        try {
          srcVideo.pause();
          srcVideo.srcObject = null;
        } catch {
          // Ignore cleanup errors
        }
        return;
      }
      drawFrame();

      if (typeof canvas.captureStream === 'function') {
        const captured = canvas.captureStream(30);
        const processedTrack = captured.getVideoTracks()[0] || null;
        if (processedTrack) {
          if (effectPipelineGenRef.current !== gen) {
            processedTrack.stop();
            return;
          }
          processedTrack.enabled = !isCameraOffRef.current;
          processedVideoTrackRef.current = processedTrack;

          if (pcRef.current) {
            const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
            if (sender) {
              await sender.replaceTrack(processedTrack).catch(() => {});
            }
          }

          if (effectPipelineGenRef.current !== gen) {
            return;
          }
          const updatedStream = new MediaStream([...audioTracks, processedTrack]);
          localStreamRef.current = updatedStream;
          setLocalStream(updatedStream);
        }
      }

      if (effectPipelineGenRef.current !== gen) {
        return;
      }
      if (effectTimerRef.current !== null) {
        window.clearInterval(effectTimerRef.current);
      }
      effectTimerRef.current = window.setInterval(drawFrame, 33);
    },
    [stopEffectsPipeline],
  );

  const createPeerConnection = useCallback(
    async (callId: string, stream: MediaStream): Promise<RTCPeerConnection> => {
      const rtcConfig = await getRtcConfiguration();
      const pc = new RTCPeerConnection(rtcConfig);
      pcRef.current = pc;

      const remote = new MediaStream();
      remoteStreamRef.current = remote;
      setRemoteStream(remote);

      for (const track of stream.getTracks()) {
        pc.addTrack(track, stream);
      }
      if (sessionRef.current?.mediaType === 'video' && stream.getVideoTracks().length === 0) {
        pc.addTransceiver('video', { direction: 'recvonly' });
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate && sessionRef.current?.callId === callId) {
          sendWsMessage('call:ice', {
            callId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        const target = remoteStreamRef.current || new MediaStream();
        if (ev.streams && ev.streams[0]) {
          ev.streams[0].getTracks().forEach((tr) => {
            if (!target.getTracks().some((existing) => existing.id === tr.id)) {
              target.addTrack(tr);
            }
          });
        } else if (ev.track) {
          if (!target.getTracks().some((existing) => existing.id === ev.track.id)) {
            target.addTrack(ev.track);
          }
        }
        remoteStreamRef.current = target;
        setRemoteStream(new MediaStream(target.getTracks()));
        setConnectionHint('');
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          rtcConnectedRef.current = true;
          relayFallbackActiveRef.current = false;
          setRelayFallbackActive(false);
          setRemoteRelayFrame(null);
          setConnectionHint('');
        } else if (pc.iceConnectionState === 'failed') {
          if (!rtcConnectedRef.current) {
            setRelayFallbackActive(true);
          }
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          rtcConnectedRef.current = true;
          relayFallbackActiveRef.current = false;
          setRelayFallbackActive(false);
          setRemoteRelayFrame(null);
          setConnectionHint('');
        } else if (pc.connectionState === 'connecting') {
          if (!rtcConnectedRef.current && !relayFallbackActiveRef.current) {
            setConnectionHint(t.callConnecting);
          }
        } else if (pc.connectionState === 'failed') {
          if (!rtcConnectedRef.current) {
            setRelayFallbackActive(true);
          }
        }
      };

      return pc;
    },
    [sendWsMessage, t.callConnecting],
  );

  // Helper to resume relay playback AudioContext on user gesture
  const resumeRelayAudio = useCallback(() => {
    if (relayPlayCtxRef.current && relayPlayCtxRef.current.state === 'suspended') {
      relayPlayCtxRef.current.resume().catch(() => {});
    }
  }, []);

  // Automatically attempt ICE restart and activate WS media relay fallback if P2P ICE stalls behind NAT
  useEffect(() => {
    if (!session || session.phase !== 'active') return;
    if (rtcConnectedRef.current) return;

    const activeCallId = session.callId;
    const isOutgoing = session.direction === 'outgoing';

    const iceRestartTimer = window.setTimeout(() => {
      if (rtcConnectedRef.current || sessionRef.current?.callId !== activeCallId) return;
      const pc = pcRef.current;
      if (pc && isOutgoing && pc.signalingState === 'stable') {
        try {
          pc.restartIce();
          void pc
            .createOffer({ iceRestart: true })
            .then((offer) => pc.setLocalDescription(offer).then(() => offer))
            .then((offer) => {
              if (sessionRef.current?.callId === activeCallId) {
                sendWsMessage('call:offer', { callId: activeCallId, sdp: offer });
              }
            })
            .catch(() => {});
        } catch {
          // Ignore ICE restart errors
        }
      }
    }, 3000);

    const relayTimer = window.setTimeout(() => {
      if (!rtcConnectedRef.current && sessionRef.current?.callId === activeCallId) {
        setRelayFallbackActive(true);
      }
    }, 5000);

    return () => {
      window.clearTimeout(iceRestartTimer);
      window.clearTimeout(relayTimer);
    };
  }, [session?.callId, session?.phase, session?.direction, sendWsMessage]);

  // WebSocket Media Relay Sender when P2P WebRTC is blocked (e.g. mobile/symmetric NAT without TURN)
  useEffect(() => {
    if (!relayFallbackActive || !session || session.phase !== 'active' || !localStream) return;
    const callId = session.callId;
    let disposed = false;

    // 1. Video frame relay (~8 fps, 360px wide JPEG)
    const relaySrcVideo = document.createElement('video');
    relaySrcVideo.muted = true;
    relaySrcVideo.playsInline = true;
    relaySrcVideo.autoplay = true;
    relaySrcVideo.srcObject = localStream;
    void relaySrcVideo.play().catch(() => {});

    const relayCanvas = document.createElement('canvas');
    const relayCtx = relayCanvas.getContext('2d');

    const videoTimer = window.setInterval(() => {
      if (disposed || rtcConnectedRef.current || sessionRef.current?.callId !== callId) return;
      const hasLiveVid =
        (!isCameraOffRef.current || isScreenSharingRef.current) &&
        localStreamRef.current?.getVideoTracks().some((tr) => tr.readyState === 'live' && tr.enabled);
      if (!hasLiveVid) return;
      if (!relayCtx || relaySrcVideo.readyState < 2 || relaySrcVideo.videoWidth === 0) return;

      const maxW = 360;
      const scale = Math.min(1, maxW / relaySrcVideo.videoWidth);
      const w = Math.max(2, Math.round(relaySrcVideo.videoWidth * scale));
      const h = Math.max(2, Math.round(relaySrcVideo.videoHeight * scale));
      if (relayCanvas.width !== w || relayCanvas.height !== h) {
        relayCanvas.width = w;
        relayCanvas.height = h;
      }
      try {
        relayCtx.drawImage(relaySrcVideo, 0, 0, w, h);
        const frame = relayCanvas.toDataURL('image/jpeg', 0.56);
        if (frame.length <= 280_000) {
          sendWsMessage('call:relay-video', { callId, frame });
        }
      } catch {
        // Ignore transient canvas capture errors
      }
    }, 125);

    // 2. Audio PCM relay (16 kHz mono Int16 chunks every ~100ms)
    let captureCtx: AudioContext | null = null;
    let micSource: MediaStreamAudioSourceNode | null = null;
    let processor: ScriptProcessorNode | null = null;
    let zeroGain: GainNode | null = null;
    const audioTracks = localStream.getAudioTracks();
    if (audioTracks.length > 0 && typeof window !== 'undefined') {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          captureCtx = new AudioCtx();
          if (captureCtx.state === 'suspended') {
            captureCtx.resume().catch(() => {});
          }
          micSource = captureCtx.createMediaStreamSource(new MediaStream(audioTracks));
          processor = captureCtx.createScriptProcessor(2048, 1, 1);
          zeroGain = captureCtx.createGain();
          zeroGain.gain.value = 0;

          let buffered: number[] = [];
          const targetRate = 16000;
          const chunkSize = 1600; // 100ms at 16kHz

          processor.onaudioprocess = (ev) => {
            if (disposed || rtcConnectedRef.current || isMutedRef.current) return;
            if (sessionRef.current?.callId !== callId) return;
            const input = ev.inputBuffer.getChannelData(0);
            const down = downsampleFloat32ToInt16(input, captureCtx?.sampleRate || 48000, targetRate);
            for (let i = 0; i < down.length; i += 1) {
              buffered.push(down[i]);
            }
            if (buffered.length >= chunkSize) {
              const slice = new Int16Array(buffered.splice(0, buffered.length));
              const pcm = encodeInt16Base64(slice);
              sendWsMessage('call:relay-audio', { callId, pcm, sampleRate: targetRate });
            }
          };

          micSource.connect(processor);
          processor.connect(zeroGain);
          zeroGain.connect(captureCtx.destination);
        }
      } catch {
        // Ignore audio capture setup failures
      }
    }

    return () => {
      disposed = true;
      window.clearInterval(videoTimer);
      try {
        relaySrcVideo.pause();
        relaySrcVideo.srcObject = null;
      } catch {
        // Ignore
      }
      try {
        processor?.disconnect();
        micSource?.disconnect();
        zeroGain?.disconnect();
        if (captureCtx && captureCtx.state !== 'closed') {
          void captureCtx.close().catch(() => {});
        }
      } catch {
        // Ignore
      }
    };
  }, [relayFallbackActive, session?.callId, session?.phase, localStream, sendWsMessage]);

  // Outgoing call startup: check mic/cam permissions first, then send call:invite
  const startOutgoingInvite = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || current.direction !== 'outgoing' || current.phase !== 'ringing') return;

    const stream = await requestUserMedia(current.mediaType);
    if (!stream) return;

    // Make sure user hasn't cancelled while permission dialog was open
    if (!sessionRef.current || sessionRef.current.callId !== current.callId) {
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }

    inviteSentForCallIdRef.current = current.callId;
    sendWsMessage('call:invite', {
      callId: current.callId,
      chatId: current.chatId,
      calleeId: current.peer.id,
      mediaType: current.mediaType,
    });

    // Client-side safety timeout in sync with server 45s limit
    if (ringFallbackTimerRef.current) window.clearTimeout(ringFallbackTimerRef.current);
    ringFallbackTimerRef.current = window.setTimeout(() => {
      if (sessionRef.current?.callId === current.callId && sessionRef.current.phase === 'ringing') {
        sendWsMessage('call:hangup', { callId: current.callId });
        onUpdateSession((prev) =>
          prev && prev.callId === current.callId
            ? { ...prev, phase: 'ended', endReason: 'no_answer' }
            : prev,
        );
        scheduleAutoClose();
      }
    }, 46_000);
  }, [onUpdateSession, requestUserMedia, scheduleAutoClose, sendWsMessage]);

  useEffect(() => {
    if (
      session &&
      session.direction === 'outgoing' &&
      session.phase === 'ringing' &&
      inviteSentForCallIdRef.current !== session.callId &&
      !permissionBlocked
    ) {
      void startOutgoingInvite();
    }
  }, [session?.callId, session?.direction, session?.phase, permissionBlocked, startOutgoingInvite]);

  // Handle incoming call signaling from WebSocket
  useEffect(() => {
    registerSignalHandler(async (ev: CallSignalEvent) => {
      const current = sessionRef.current;
      if (!current || ev.type === 'call:incoming' || !('callId' in ev.payload)) return;
      if (ev.payload.callId !== current.callId) return;

      if (ev.type === 'call:accepted') {
        if (ringFallbackTimerRef.current) {
          window.clearTimeout(ringFallbackTimerRef.current);
          ringFallbackTimerRef.current = null;
        }
        onUpdateSession((prev) =>
          prev && prev.callId === current.callId ? { ...prev, phase: 'active' } : prev,
        );
        setConnectionHint(t.callConnecting);

        try {
          const stream = localStreamRef.current || (await requestUserMedia(current.mediaType));
          if (!stream) return;
          const pc = await createPeerConnection(current.callId, stream);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          sendWsMessage('call:offer', {
            callId: current.callId,
            sdp: offer,
          });
        } catch {
          sendWsMessage('call:hangup', { callId: current.callId });
          onUpdateSession((prev) =>
            prev && prev.callId === current.callId ? { ...prev, phase: 'ended', endReason: 'error' } : prev,
          );
          scheduleAutoClose();
        }
      } else if (ev.type === 'call:offer') {
        try {
          const pc = pcRef.current;
          if (!pc) return;
          if (pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          }
          await pc.setRemoteDescription(new RTCSessionDescription(ev.payload.sdp));
          while (pendingIceRef.current.length > 0) {
            const cand = pendingIceRef.current.shift();
            if (cand) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
          }
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendWsMessage('call:answer', {
            callId: current.callId,
            sdp: answer,
          });
        } catch {
          // Ignore SDP negotiation errors
        }
      } else if (ev.type === 'call:answer') {
        try {
          const pc = pcRef.current;
          if (!pc) return;
          await pc.setRemoteDescription(new RTCSessionDescription(ev.payload.sdp));
          while (pendingIceRef.current.length > 0) {
            const cand = pendingIceRef.current.shift();
            if (cand) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
          }
        } catch {
          // Ignore SDP negotiation errors
        }
      } else if (ev.type === 'call:ice') {
        const pc = pcRef.current;
        if (pc && pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(ev.payload.candidate)).catch(() => {});
        } else {
          pendingIceRef.current.push(ev.payload.candidate);
        }
      } else if (ev.type === 'call:relay-video') {
        if (!rtcConnectedRef.current) {
          setRelayFallbackActive(true);
          setRemoteRelayFrame(ev.payload.frame);
          setConnectionHint('');
        }
      } else if (ev.type === 'call:relay-cam-state') {
        if (ev.payload.cameraOff) {
          setRemoteRelayFrame(null);
        }
      } else if (ev.type === 'call:relay-audio') {
        if (!rtcConnectedRef.current && typeof window !== 'undefined') {
          setRelayFallbackActive(true);
          setConnectionHint('');
          try {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (AudioCtx) {
              if (!relayPlayCtxRef.current || relayPlayCtxRef.current.state === 'closed') {
                const ctx = new AudioCtx();
                const gain = ctx.createGain();
                gain.gain.value = isSpeakerOnRef.current ? 1.0 : 0.45;
                gain.connect(ctx.destination);
                relayPlayCtxRef.current = ctx;
                relayPlayGainRef.current = gain;
                relayNextPlayTimeRef.current = ctx.currentTime + 0.05;
              }
              const ctx = relayPlayCtxRef.current;
              const gain = relayPlayGainRef.current;
              if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
              }
              if (gain) {
                const samples = decodeInt16Base64(ev.payload.pcm);
                const rate = Number(ev.payload.sampleRate) || 16000;
                const audioBuf = ctx.createBuffer(1, samples.length, rate);
                audioBuf.copyToChannel(new Float32Array(samples), 0);
                const src = ctx.createBufferSource();
                src.buffer = audioBuf;
                src.connect(gain);
                const now = ctx.currentTime;
                if (relayNextPlayTimeRef.current < now || relayNextPlayTimeRef.current > now + 0.6) {
                  relayNextPlayTimeRef.current = now + 0.04;
                }
                src.start(relayNextPlayTimeRef.current);
                relayNextPlayTimeRef.current += audioBuf.duration;
              }
            }
          } catch {
            // Ignore audio relay decode/playback failures
          }
        }
      } else if (ev.type === 'call:busy') {
        stopMediaAndRtc();
        onUpdateSession((prev) =>
          prev && prev.callId === current.callId ? { ...prev, phase: 'ended', endReason: 'busy' } : prev,
        );
        scheduleAutoClose();
      } else if (ev.type === 'call:unavailable') {
        stopMediaAndRtc();
        onUpdateSession((prev) =>
          prev && prev.callId === current.callId ? { ...prev, phase: 'ended', endReason: 'offline' } : prev,
        );
        scheduleAutoClose();
      } else if (ev.type === 'call:timeout') {
        stopMediaAndRtc();
        onUpdateSession((prev) =>
          prev && prev.callId === current.callId
            ? { ...prev, phase: 'ended', endReason: 'no_answer' }
            : prev,
        );
        scheduleAutoClose();
      } else if (ev.type === 'call:ended') {
        stopMediaAndRtc();
        const reason =
          ev.payload.reason === 'rejected'
            ? 'rejected'
            : ev.payload.reason === 'timeout'
              ? 'no_answer'
              : 'hangup';
        onUpdateSession((prev) =>
          prev && prev.callId === current.callId ? { ...prev, phase: 'ended', endReason: reason } : prev,
        );
        scheduleAutoClose(1600);
      }
    });

    return () => registerSignalHandler(null);
  }, [
    createPeerConnection,
    onUpdateSession,
    registerSignalHandler,
    requestUserMedia,
    scheduleAutoClose,
    sendWsMessage,
    stopMediaAndRtc,
    t.callConnecting,
  ]);

  const handleAcceptIncoming = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    const stream = await requestUserMedia(current.mediaType);
    if (!stream) {
      // Permission denied: notify caller so they aren't stuck ringing, keep permission dialog visible
      sendWsMessage('call:reject', { callId: current.callId });
      return;
    }

    await createPeerConnection(current.callId, stream);
    onUpdateSession((prev) =>
      prev && prev.callId === current.callId ? { ...prev, phase: 'active', autoAccept: false } : prev,
    );
    setConnectionHint(t.callConnecting);
    sendWsMessage('call:accept', { callId: current.callId });
  }, [createPeerConnection, onUpdateSession, requestUserMedia, sendWsMessage, t.callConnecting]);

  const autoAcceptedCallIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      session &&
      session.autoAccept &&
      session.direction === 'incoming' &&
      session.phase === 'ringing' &&
      autoAcceptedCallIdRef.current !== session.callId
    ) {
      autoAcceptedCallIdRef.current = session.callId;
      void handleAcceptIncoming();
    }
  }, [session?.callId, session?.autoAccept, session?.direction, session?.phase, handleAcceptIncoming]);

  function handleDeclineIncoming() {
    if (!session) return;
    sendWsMessage('call:reject', { callId: session.callId });
    stopMediaAndRtc();
    onClose();
  }

  function handleHangup() {
    if (!session) return;
    if (inviteSentForCallIdRef.current === session.callId || session.phase === 'active') {
      sendWsMessage('call:hangup', { callId: session.callId });
    }
    stopMediaAndRtc();
    onClose();
  }

  function handleToggleMic() {
    const next = !isMuted;
    setIsMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
  }

  function handleToggleCamera() {
    const next = !isCameraOff;
    isCameraOffRef.current = next;
    setIsCameraOff(next);
    if (rawVideoTrackRef.current) {
      rawVideoTrackRef.current.enabled = !next;
    }
    if (processedVideoTrackRef.current) {
      processedVideoTrackRef.current.enabled = !next;
    }
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });
    if (session && relayFallbackActiveRef.current) {
      sendWsMessage('call:relay-cam-state', {
        callId: session.callId,
        cameraOff: next && !isScreenSharingRef.current,
      });
    }
  }

  async function handleSwitchCamera() {
    if (!session || session.mediaType !== 'video') return;
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    try {
      const newCamStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      const newVideoTrack = newCamStream.getVideoTracks()[0];
      if (!newVideoTrack) return;
      newVideoTrack.enabled = !isCameraOff;

      const oldRaw = rawVideoTrackRef.current;
      rawVideoTrackRef.current = newVideoTrack;

      if (activeEffectRef.current !== 'none' && processedVideoTrackRef.current && sourceVideoElRef.current) {
        sourceVideoElRef.current.srcObject = new MediaStream([newVideoTrack]);
        await sourceVideoElRef.current.play().catch(() => {});
        if (oldRaw && oldRaw !== newVideoTrack) {
          oldRaw.stop();
        }
      } else {
        if (pcRef.current) {
          const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) {
            await sender.replaceTrack(newVideoTrack);
          }
        }

        const oldTracks = localStreamRef.current?.getVideoTracks() || [];
        oldTracks.forEach((tr) => tr.stop());
        if (oldRaw && oldRaw !== newVideoTrack) {
          oldRaw.stop();
        }

        const audioTracks = localStreamRef.current?.getAudioTracks() || [];
        const updatedStream = new MediaStream([...audioTracks, newVideoTrack]);
        localStreamRef.current = updatedStream;
        setLocalStream(updatedStream);
      }
      setFacingMode(nextFacing);
    } catch {
      // Device may only have a single camera
    }
  }

  async function handleToggleSpeaker() {
    const next = !isSpeakerOn;
    setIsSpeakerOn(next);
    const audioEl = remoteAudioRef.current || remoteVideoRef.current;
    if (audioEl) {
      audioEl.volume = next ? 1.0 : 0.45;
      const anyEl = audioEl as HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> };
      if (typeof anyEl.setSinkId === 'function') {
        try {
          await anyEl.setSinkId(next ? 'default' : '');
        } catch {
          // Sink switching not supported on all browsers
        }
      }
    }
  }

  const stopScreenShare = useCallback(async () => {
    const screenTrack = screenTrackRef.current;
    if (screenTrack) {
      screenTrack.onended = null;
      try {
        screenTrack.stop();
      } catch {
        // Ignore track stop errors
      }
      screenTrackRef.current = null;
    }
    isScreenSharingRef.current = false;
    setIsScreenSharing(false);

    const audioTracks = localStreamRef.current?.getAudioTracks() || [];
    const current = sessionRef.current;
    const pc = pcRef.current;

    if (current?.mediaType === 'video' && rawVideoTrackRef.current && rawVideoTrackRef.current.readyState === 'live') {
      const camTrack = rawVideoTrackRef.current;
      camTrack.enabled = !isCameraOffRef.current;
      if (pc) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video' || s.track === screenTrack);
        if (sender) {
          await sender.replaceTrack(camTrack).catch(() => {});
        }
      }
      const restored = new MediaStream([...audioTracks, camTrack]);
      localStreamRef.current = restored;
      setLocalStream(restored);
    } else {
      if (pc) {
        const sender = pc.getSenders().find((s) => s.track === screenTrack || s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(null).catch(() => {});
        }
      }
      const audioOnly = new MediaStream(audioTracks);
      localStreamRef.current = audioOnly;
      setLocalStream(audioOnly);
    }
  }, []);

  const handleToggleScreenShare = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'active') return;
    if (isScreenSharingRef.current) {
      await stopScreenShare();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) return;
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const screenTrack = screenStream.getVideoTracks()[0];
      if (!screenTrack) return;

      if (activeEffectRef.current !== 'none') {
        stopEffectsPipeline(true);
      }

      screenTrackRef.current = screenTrack;
      isScreenSharingRef.current = true;
      setIsScreenSharing(true);

      screenTrack.onended = () => {
        void stopScreenShare();
      };

      const pc = pcRef.current;
      if (pc) {
        const videoSender =
          pc.getSenders().find((s) => s.track?.kind === 'video') ||
          pc.getTransceivers().find((tr) => tr.receiver.track?.kind === 'video')?.sender;
        if (videoSender) {
          await videoSender.replaceTrack(screenTrack).catch(() => {});
        } else {
          pc.addTrack(screenTrack, new MediaStream([screenTrack]));
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendWsMessage('call:offer', {
              callId: current.callId,
              sdp: offer,
            });
          } catch {
            // Ignore renegotiation errors
          }
        }
      }

      const audioTracks = localStreamRef.current?.getAudioTracks() || [];
      const updatedStream = new MediaStream([...audioTracks, screenTrack]);
      localStreamRef.current = updatedStream;
      setLocalStream(updatedStream);
    } catch {
      // User cancelled screen picker or display capture denied
    }
  }, [sendWsMessage, stopEffectsPipeline, stopScreenShare]);

  if (!session) return null;

  const isVideo = session.mediaType === 'video';

  // Determine status label
  let statusText = '';
  if (session.phase === 'ringing') {
    statusText =
      session.direction === 'incoming'
        ? isVideo
          ? t.incomingVideoCall
          : t.incomingVoiceCall
        : t.callingStatus;
  } else if (session.phase === 'active') {
    statusText = connectionHint || formatDurationClock(elapsedSec);
  } else {
    switch (session.endReason) {
      case 'no_answer':
        statusText = t.callNoAnswer;
        break;
      case 'offline':
        statusText = t.callUserOffline;
        break;
      case 'busy':
        statusText = t.callUserBusy;
        break;
      case 'rejected':
        statusText = t.callRejected;
        break;
      default:
        statusText = t.callEnded;
    }
  }

  // Permission explanation view
  if (permissionBlocked) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0B0A10]/95 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-[#14121D] border border-white/10 p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <button
              type="button"
              onClick={() => {
                stopMediaAndRtc();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white cursor-pointer"
              aria-label={t.closeButton}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 className="text-lg font-bold text-white">{t.callPermissionTitle}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            {isVideo ? t.callPermissionBodyCamMic : t.callPermissionBodyMic}
          </p>

          {permissionBlocked === 'https' && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
              {t.callPermissionHttpsHint}
            </div>
          )}

          <div className="rounded-2xl bg-[#0B0A10] border border-white/8 p-4 text-xs text-slate-300 leading-relaxed">
            {t.callPermissionSteps}
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                stopMediaAndRtc();
                onClose();
              }}
              className="flex-1 min-h-[46px] rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.closeButton}
            </button>
            <button
              type="button"
              onClick={() => {
                setPermissionBlocked(null);
                if (session.direction === 'incoming') {
                  void handleAcceptIncoming();
                } else {
                  inviteSentForCallIdRef.current = null;
                  void startOutgoingInvite();
                }
              }}
              className="flex-1 min-h-[46px] rounded-xl bg-teal-600 hover:bg-teal-500 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.tryAgainButton}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showRemoteVideo = session.phase === 'active' && hasRemoteVideoTrack && remoteVideoReady;
  const showRemoteRelay = session.phase === 'active' && !showRemoteVideo && Boolean(remoteRelayFrame);
  const hasRemoteVisual = showRemoteVideo || showRemoteRelay;
  const canScreenShare =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia);

  return (
    <div
      onPointerDown={resumeRelayAudio}
      className="fixed inset-0 z-50 bg-[#090D10] text-white flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Dedicated audio element so muted remote video never blocks autoplay */}
      {session.phase === 'active' && <audio ref={remoteAudioRef} autoPlay playsInline />}

      {/* Video Call / Remote Screen Share Background (WebRTC P2P) */}
      {session.phase === 'active' && (isVideo || hasRemoteVideoTrack) && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          muted
          onLoadedData={(e) => {
            if (e.currentTarget.videoWidth > 0) {
              setRemoteVideoReady(true);
            }
          }}
          onPlaying={(e) => {
            if (e.currentTarget.videoWidth > 0) {
              setRemoteVideoReady(true);
            }
          }}
          className={`absolute inset-0 w-full h-full transition-opacity duration-200 ${
            showRemoteVideo ? 'opacity-100' : 'opacity-0'
          } ${isVideo ? 'object-cover' : 'object-contain bg-black'}`}
        />
      )}

      {/* Automatic Relay Fallback Background Frame when P2P UDP NAT traversal is blocked */}
      {showRemoteRelay && remoteRelayFrame && (
        <img
          src={remoteRelayFrame}
          alt={session.peer.displayName}
          className={`absolute inset-0 w-full h-full ${
            isVideo ? 'object-cover' : 'object-contain bg-black'
          }`}
        />
      )}

      {/* Subtle Jade Radial Atmosphere when no remote video is visible */}
      {!hasRemoteVisual && (
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_30%,rgba(15,118,110,0.3),rgba(9,13,16,0.96)_70%)]" />
      )}

      {/* Top Scrim Header (Peer Name + Call Status / Duration Timer) */}
      <div className="relative z-20 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 bg-gradient-to-b from-black/75 via-black/35 to-transparent flex flex-col items-center text-center">
        <div className="text-xs font-medium text-teal-300 tracking-wide">
          {isVideo ? t.callHistoryVideo : t.callHistoryVoice}
        </div>
        <h2 className="mt-1 text-xl font-bold text-white truncate max-w-xs sm:max-w-md">
          {session.peer.displayName}
        </h2>
        <div
          className={`mt-1 text-sm font-mono-tabular ${
            session.phase === 'ended'
              ? 'text-rose-300 font-medium'
              : session.phase === 'active'
                ? 'text-emerald-300 font-semibold'
                : 'text-slate-300'
          }`}
        >
          {statusText}
        </div>
        {isScreenSharing && session.phase === 'active' && (
          <div className="mt-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1.5">
            <MonitorUp className="w-3.5 h-3.5" />
            <span>{t.screenSharingBadge}</span>
          </div>
        )}
      </div>

      {/* Center Avatar Display (Audio calls, Ringing, or Remote Video off) */}
      {!hasRemoteVisual && (
        <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-6">
          <div className="relative">
            {session.phase === 'ringing' && (
              <div className="absolute -inset-4 rounded-full bg-teal-500/20 animate-ping" />
            )}
            <div className="relative p-1.5 rounded-[26px] bg-teal-600/20 border border-teal-400/30 shadow-2xl shadow-teal-950/50">
              <Avatar
                name={session.peer.displayName}
                imageUrl={session.peer.avatarUrl}
                color={session.peer.avatarColor}
                size="xl"
              />
            </div>
          </div>
          <div className="mt-4 text-xs font-mono-tabular text-slate-400">@{session.peer.username}</div>
        </div>
      )}

      {/* Draggable Local Camera / Screen PiP Window */}
      {(isVideo || isScreenSharing) && localStream && (!isCameraOff || isScreenSharing) && session.phase !== 'ended' && (
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragStateRef.current = {
              active: true,
              pointerId: e.pointerId,
              offsetX: e.clientX - pipPos.x,
              offsetY: e.clientY - pipPos.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragStateRef.current.active || dragStateRef.current.pointerId !== e.pointerId) return;
            const width = e.currentTarget.offsetWidth || 112;
            const height = e.currentTarget.offsetHeight || 160;
            const maxX = Math.max(12, window.innerWidth - width - 12);
            const maxY = Math.max(12, window.innerHeight - height - 130);
            const nextX = Math.min(maxX, Math.max(12, e.clientX - dragStateRef.current.offsetX));
            const nextY = Math.min(maxY, Math.max(12, e.clientY - dragStateRef.current.offsetY));
            setPipPos({ x: nextX, y: nextY });
          }}
          onPointerUp={(e) => {
            if (dragStateRef.current.pointerId === e.pointerId) {
              dragStateRef.current.active = false;
            }
          }}
          onPointerCancel={() => {
            dragStateRef.current.active = false;
          }}
          style={{ left: pipPos.x, top: pipPos.y }}
          className="fixed z-30 w-28 h-40 sm:w-36 sm:h-48 rounded-2xl overflow-hidden bg-[#14121D] border border-white/25 shadow-2xl touch-none cursor-grab active:cursor-grabbing"
        >
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${
              facingMode === 'user' && !isScreenSharing ? '-scale-x-100' : ''
            }`}
          />
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div className="relative z-20 px-4 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/90 via-black/60 to-transparent">
        {session.phase === 'ringing' && session.direction === 'incoming' ? (
          <div className="max-w-xs mx-auto flex items-center justify-around gap-6">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleDeclineIncoming}
                className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-red-950/50 transition-all cursor-pointer"
                aria-label={t.declineCall}
              >
                <PhoneOff className="w-6 h-6" />
              </button>
              <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
                {t.declineCall}
              </span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => void handleAcceptIncoming()}
                className="w-16 h-16 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-950/50 transition-all cursor-pointer"
                aria-label={t.acceptCall}
              >
                {isVideo ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
              </button>
              <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
                {t.acceptCall}
              </span>
            </div>
          </div>
        ) : session.phase === 'ringing' && session.direction === 'outgoing' ? (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleHangup}
              className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-red-950/50 transition-all cursor-pointer"
              aria-label={t.cancelCall}
            >
              <PhoneOff className="w-6 h-6" />
            </button>
            <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
              {t.cancelCall}
            </span>
          </div>
        ) : session.phase === 'active' ? (
          <div className="space-y-3">
            {/* Active Effect Quick-Off Bar */}
            {isVideo && videoEffect !== 'none' && (
              <div className="flex justify-center tc-screen-enter">
                <div className="inline-flex items-center gap-2 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 pl-3 pr-1.5 py-1 shadow-xl">
                  <Sparkles className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                  <span className="text-xs font-semibold text-white whitespace-nowrap">
                    {videoEffect === 'blur'
                      ? t.effectBlur
                      : videoEffect === 'grayscale'
                        ? t.effectGrayscale
                        : videoEffect === 'sepia'
                          ? t.effectSepia
                          : t.effectMirror}
                  </span>
                  <button
                    type="button"
                    onClick={() => void applyVideoEffect('none')}
                    className="min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer tc-press whitespace-nowrap"
                    aria-label={t.disableEffectButton}
                  >
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.disableEffectButton}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Video Effects Picker Menu (Active Video Call Only) */}
            {isVideo && effectsMenuOpen && (
              <div
                role="region"
                aria-label={t.videoEffectsTitle}
                className="max-w-xl mx-auto rounded-2xl bg-[#14121D]/92 backdrop-blur-xl border border-white/15 p-3 shadow-2xl space-y-2.5 tc-screen-enter"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-300 shrink-0" />
                    <span className="text-xs font-bold text-white">{t.videoEffectsTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEffectsMenuOpen(false)}
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    aria-label={t.closeButton}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      { id: 'none', label: t.effectNone, Icon: Ban },
                      { id: 'blur', label: t.effectBlur, Icon: Aperture },
                      { id: 'grayscale', label: t.effectGrayscale, Icon: Contrast },
                      { id: 'sepia', label: t.effectSepia, Icon: Sun },
                      { id: 'mirror', label: t.effectMirror, Icon: FlipHorizontal2 },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const selected = videoEffect === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => void applyVideoEffect(id)}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center sm:flex-col gap-1.5 transition-all cursor-pointer tc-press ${
                          selected
                            ? 'tc-gradient-bg text-white border-transparent tc-shadow-glow'
                            : 'bg-white/8 hover:bg-white/15 text-slate-200 border-white/10'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-center leading-tight">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="max-w-lg mx-auto flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={handleToggleMic}
                className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isMuted
                    ? 'bg-white text-[#0B0A10]'
                    : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
                }`}
                title={isMuted ? t.unmuteMic : t.muteMic}
                aria-label={isMuted ? t.unmuteMic : t.muteMic}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {isVideo && (
                <>
                  <button
                    type="button"
                    onClick={handleToggleCamera}
                    className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      isCameraOff
                        ? 'bg-white text-[#0B0A10]'
                        : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
                    }`}
                    title={isCameraOff ? t.enableCamera : t.disableCamera}
                    aria-label={isCameraOff ? t.enableCamera : t.disableCamera}
                  >
                    {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSwitchCamera()}
                    className="min-w-[56px] min-h-[56px] px-3 rounded-2xl bg-white/12 hover:bg-white/20 text-white border border-white/10 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                    title={t.switchCamera}
                    aria-label={t.switchCamera}
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setEffectsMenuOpen((prev) => !prev)}
                    aria-expanded={effectsMenuOpen}
                    className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      effectsMenuOpen || videoEffect !== 'none'
                        ? 'tc-gradient-bg text-white tc-shadow-glow'
                        : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
                    }`}
                    title={t.videoEffectsButton}
                    aria-label={t.videoEffectsButton}
                  >
                    <Sparkles className="w-5 h-5" />
                  </button>
                </>
              )}

              {canScreenShare && (
                <button
                  type="button"
                  onClick={() => void handleToggleScreenShare()}
                  className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isScreenSharing
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-900/40'
                      : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
                  }`}
                  title={isScreenSharing ? t.stopScreenShareAction : t.shareScreenAction}
                  aria-label={isScreenSharing ? t.stopScreenShareAction : t.shareScreenAction}
                >
                  {isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <MonitorUp className="w-5 h-5" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleToggleSpeaker()}
                className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isSpeakerOn
                    ? 'bg-teal-600 text-white shadow-md shadow-teal-950/50'
                    : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
                }`}
                title={t.speakerphone}
                aria-label={t.speakerphone}
              >
                <Volume2 className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleHangup}
                className="min-w-[64px] min-h-[56px] px-5 rounded-2xl bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center gap-2 font-semibold text-sm shadow-lg shadow-red-950/50 transition-all cursor-pointer whitespace-nowrap"
                aria-label={t.endCall}
              >
                <PhoneOff className="w-5 h-5" />
                <span className="hidden sm:inline">{t.endCall}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                stopMediaAndRtc();
                onClose();
              }}
              className="min-h-[46px] px-6 rounded-2xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              {t.closeButton}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
