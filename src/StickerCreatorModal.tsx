import {
  Check,
  Circle,
  Eraser,
  Film,
  Heart,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  Scissors,
  Send,
  Sparkles,
  Square,
  Star,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { TranslationDict } from '../i18n/translations';
import type { StickerShape } from '../types';

type StickerOutline = 'white' | 'purple' | 'none';
type StickerTextColor = 'white' | 'yellow' | 'pink' | 'black';

interface GradientPreset {
  id: string;
  from: string;
  to: string;
}

const STICKER_GRADIENTS: GradientPreset[] = [
  { id: 'none', from: 'transparent', to: 'transparent' },
  { id: 'aurora', from: '#7C3AED', to: '#06B6D4' },
  { id: 'sunset', from: '#EC4899', to: '#F97316' },
  { id: 'emerald', from: '#10B981', to: '#0EA5E9' },
  { id: 'gold', from: '#F59E0B', to: '#EF4444' },
  { id: 'midnight', from: '#312E81', to: '#7C3AED' },
];

const QUICK_STICKER_EMOJIS = [
  '',
  '😂',
  '❤️',
  '🔥',
  '😍',
  '😎',
  '👍',
  '🥳',
  '😭',
  '🤯',
  '🫶',
  '✨',
  '💯',
  '🙏',
  '☕',
  '🏔️',
];

const CANVAS_SIZE = 512;
const VIDEO_EXPORT_SIZE = 360;
const MAX_VIDEO_CLIP_SEC = 3.5;
const MIN_VIDEO_CLIP_SEC = 0.6;

interface StickerCreatorModalProps {
  open: boolean;
  t: TranslationDict;
  canSendToChat: boolean;
  onClose: () => void;
  onSubmitSticker: (payload: {
    imageDataUrl: string;
    label: string;
    shape: StickerShape;
    sendImmediately: boolean;
  }) => Promise<void>;
}

function drawShapePath(
  ctx: CanvasRenderingContext2D,
  shape: StickerShape,
  pad: number,
  size: number,
) {
  const cx = size / 2;
  const cy = size / 2;
  const inner = size - pad * 2;
  ctx.beginPath();

  if (shape === 'circle') {
    ctx.arc(cx, cy, inner / 2, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === 'heart') {
    const w = inner;
    const h = inner * 0.92;
    const topY = pad + inner * 0.16;
    ctx.moveTo(cx, topY + h * 0.25);
    ctx.bezierCurveTo(cx, topY, cx - w * 0.5, topY, cx - w * 0.5, topY + h * 0.32);
    ctx.bezierCurveTo(
      cx - w * 0.5,
      topY + h * 0.62,
      cx - w * 0.12,
      topY + h * 0.82,
      cx,
      topY + h * 0.94,
    );
    ctx.bezierCurveTo(
      cx + w * 0.12,
      topY + h * 0.82,
      cx + w * 0.5,
      topY + h * 0.62,
      cx + w * 0.5,
      topY + h * 0.32,
    );
    ctx.bezierCurveTo(cx + w * 0.5, topY, cx, topY, cx, topY + h * 0.25);
    ctx.closePath();
    return;
  }

  if (shape === 'star') {
    const outerR = inner * 0.5;
    const innerR = outerR * 0.48;
    const spikes = 5;
    const offsetCy = cy + inner * 0.03;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = offsetCy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    return;
  }

  // Rounded square
  const r = Math.round(size * 0.14);
  const x = pad;
  const y = pad;
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + inner - r, y);
  ctx.quadraticCurveTo(x + inner, y, x + inner, y + r);
  ctx.lineTo(x + inner, y + inner - r);
  ctx.quadraticCurveTo(x + inner, y + inner, x + inner - r, y + inner);
  ctx.lineTo(x + r, y + inner);
  ctx.quadraticCurveTo(x, y + inner, x, y + inner - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function buildBgRemovedCanvas(
  img: HTMLImageElement,
  tolerance: number,
): HTMLCanvasElement {
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 512) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 512) * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return work;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const corners: Array<[number, number, number]> = [];
  const sampleCoords = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
    [Math.floor(w / 2), 0],
    [Math.floor(w / 2), h - 1],
  ];
  for (const [sx, sy] of sampleCoords) {
    const idx = (sy * w + sx) * 4;
    if (data[idx + 3] > 20) {
      corners.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  }
  if (corners.length === 0) return work;

  const thresholdSq = Math.pow(tolerance * 2.4, 2);
  const softSq = Math.pow(tolerance * 2.9, 2);
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgPixel = (pixelIdx: number): number => {
    const offset = pixelIdx * 4;
    if (data[offset + 3] < 20) return 0;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    let bestDistSq = Infinity;
    for (let c = 0; c < corners.length; c++) {
      const dr = r - corners[c][0];
      const dg = g - corners[c][1];
      const db = b - corners[c][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDistSq) bestDistSq = d;
    }
    return bestDistSq;
  };

  for (let x = 0; x < w; x++) {
    const top = x;
    const bottom = (h - 1) * w + x;
    if (!visited[top] && isBgPixel(top) <= thresholdSq) {
      visited[top] = 1;
      queue[tail++] = top;
    }
    if (!visited[bottom] && isBgPixel(bottom) <= thresholdSq) {
      visited[bottom] = 1;
      queue[tail++] = bottom;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    const left = y * w;
    const right = y * w + (w - 1);
    if (!visited[left] && isBgPixel(left) <= thresholdSq) {
      visited[left] = 1;
      queue[tail++] = left;
    }
    if (!visited[right] && isBgPixel(right) <= thresholdSq) {
      visited[right] = 1;
      queue[tail++] = right;
    }
  }

  while (head < tail) {
    const curr = queue[head++];
    data[curr * 4 + 3] = 0;

    const cx = curr % w;
    const cy = (curr - cx) / w;
    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < w - 1 ? curr + 1 : -1,
      cy > 0 ? curr - w : -1,
      cy < h - 1 ? curr + w : -1,
    ];
    for (let n = 0; n < 4; n++) {
      const nIdx = neighbors[n];
      if (nIdx < 0 || visited[nIdx]) continue;
      const dSq = isBgPixel(nIdx);
      if (dSq <= thresholdSq) {
        visited[nIdx] = 1;
        queue[tail++] = nIdx;
      } else if (dSq <= softSq) {
        visited[nIdx] = 1;
        const alphaScale = (dSq - thresholdSq) / Math.max(1, softSq - thresholdSq);
        data[nIdx * 4 + 3] = Math.round(data[nIdx * 4 + 3] * alphaScale);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return work;
}

function pickSupportedRecorderMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // Check next candidate
    }
  }
  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(blob);
  });
}

function waitForVideoSeek(videoEl: HTMLVideoElement, targetTime: number): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, targetTime);
    if (Math.abs(videoEl.currentTime - clamped) < 0.03) {
      resolve();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      videoEl.removeEventListener('seeked', finish);
      resolve();
    };
    videoEl.addEventListener('seeked', finish);
    try {
      videoEl.currentTime = clamped;
    } catch {
      finish();
    }
    window.setTimeout(finish, 350);
  });
}

export function StickerCreatorModal({
  open,
  t,
  canSendToChat,
  onClose,
  onSubmitSticker,
}: StickerCreatorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const videoObjectUrlRef = useRef<string | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceVideo, setSourceVideo] = useState<HTMLVideoElement | null>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimLength, setTrimLength] = useState(2.5);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [renderProgress, setRenderProgress] = useState(0);

  const [shape, setShape] = useState<StickerShape>('square');
  const [gradientId, setGradientId] = useState<string>('aurora');
  const [outline, setOutline] = useState<StickerOutline>('white');
  const [removeBg, setRemoveBg] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(30);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedEmoji, setSelectedEmoji] = useState<string>('✨');
  const [stickerText, setStickerText] = useState('');
  const [textColor, setTextColor] = useState<StickerTextColor>('white');
  const [label, setLabel] = useState('');
  const [submittingMode, setSubmittingMode] = useState<'save' | 'send' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const cleanupVideo = useCallback(() => {
    setSourceVideo((prev) => {
      if (prev) {
        prev.pause();
        prev.removeAttribute('src');
        prev.load();
      }
      return null;
    });
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
    setVideoDuration(0);
    setTrimStart(0);
    setTrimLength(2.5);
  }, []);

  useEffect(() => {
    if (!open) {
      setSubmittingMode(null);
      setRenderProgress(0);
      return;
    }
    setErrorMsg('');
  }, [open]);

  useEffect(() => {
    return () => {
      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(videoObjectUrlRef.current);
        videoObjectUrlRef.current = null;
      }
    };
  }, []);

  const bgProcessedCanvas = useMemo(() => {
    if (!sourceImage) return null;
    if (!removeBg) return null;
    return buildBgRemovedCanvas(sourceImage, bgTolerance);
  }, [sourceImage, removeBg, bgTolerance]);

  const drawComposition = useCallback(
    (
      targetCanvas: HTMLCanvasElement,
      size: number,
      options?: { isExportingVideo?: boolean },
    ) => {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      const scaleFactor = size / CANVAS_SIZE;
      const isVideoMode = Boolean(sourceVideo);
      const fullBleedVideo = isVideoMode && Boolean(options?.isExportingVideo);

      ctx.clearRect(0, 0, size, size);

      const activeGrad =
        STICKER_GRADIENTS.find((g) => g.id === gradientId) || STICKER_GRADIENTS[0];
      const hasGradientBg = activeGrad.id !== 'none';

      // When exporting video, fill edge-to-edge so CSS mask in StickerGraphic clips cleanly without black margins
      const pad = fullBleedVideo ? 0 : Math.round(42 * scaleFactor);

      const drawOverlays = (targetCtx: CanvasRenderingContext2D) => {
        const cleanEmoji = selectedEmoji.trim();
        if (cleanEmoji) {
          targetCtx.save();
          targetCtx.textAlign = 'center';
          targetCtx.textBaseline = 'middle';
          if (sourceImage || sourceVideo) {
            const emSize = Math.round(104 * scaleFactor);
            targetCtx.font = `${emSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            targetCtx.fillText(
              cleanEmoji,
              size - Math.round(112 * scaleFactor),
              Math.round(112 * scaleFactor),
            );
          } else {
            const yPos = stickerText.trim() ? size * 0.41 : size * 0.5;
            const emSize = Math.round((stickerText.trim() ? 200 : 250) * scaleFactor);
            targetCtx.font = `${emSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            targetCtx.fillText(cleanEmoji, size / 2, yPos);
          }
          targetCtx.restore();
        }

        const cleanText = stickerText.trim();
        if (cleanText) {
          targetCtx.save();
          const maxWidth = size - Math.round(120 * scaleFactor);
          let fontSize = Math.round(54 * scaleFactor);
          const minFont = Math.round(24 * scaleFactor);
          targetCtx.font = `900 ${fontSize}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
          while (fontSize > minFont && targetCtx.measureText(cleanText).width > maxWidth) {
            fontSize -= 2;
            targetCtx.font = `900 ${fontSize}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
          }
          targetCtx.textAlign = 'center';
          targetCtx.textBaseline = 'bottom';
          const textX = size / 2;
          const textY = size - Math.round((fullBleedVideo ? 40 : 56) * scaleFactor);

          targetCtx.lineJoin = 'round';
          targetCtx.miterLimit = 2;
          targetCtx.lineWidth = Math.max(6, Math.round(fontSize * 0.24));
          targetCtx.strokeStyle = textColor === 'black' ? '#FFFFFF' : '#111827';
          targetCtx.strokeText(cleanText, textX, textY, maxWidth);

          targetCtx.fillStyle =
            textColor === 'yellow'
              ? '#FACC15'
              : textColor === 'pink'
                ? '#F472B6'
                : textColor === 'black'
                  ? '#0F172A'
                  : '#FFFFFF';
          targetCtx.fillText(cleanText, textX, textY, maxWidth);
          targetCtx.restore();
        }
      };

      if (isVideoMode && sourceVideo) {
        ctx.save();
        if (!fullBleedVideo) {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
          ctx.shadowBlur = Math.round(14 * scaleFactor);
          ctx.shadowOffsetY = Math.round(5 * scaleFactor);
          drawShapePath(ctx, shape, pad, size);
          ctx.clip();
        }

        if (hasGradientBg) {
          const grad = ctx.createLinearGradient(0, 0, size, size);
          grad.addColorStop(0, activeGrad.from);
          grad.addColorStop(1, activeGrad.to);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = '#0F172A';
        }
        ctx.fillRect(0, 0, size, size);

        const vw = sourceVideo.videoWidth || size;
        const vh = sourceVideo.videoHeight || size;
        if (vw > 0 && vh > 0 && sourceVideo.readyState >= 2) {
          const innerSize = size - pad * 2;
          const coverScale = Math.max(innerSize / vw, innerSize / vh) * zoom;
          const drawW = vw * coverScale;
          const drawH = vh * coverScale;
          const drawX = size / 2 - drawW / 2 + pan.x * scaleFactor;
          const drawY = size / 2 - drawH / 2 + pan.y * scaleFactor;
          ctx.drawImage(sourceVideo, drawX, drawY, drawW, drawH);
        }

        drawOverlays(ctx);

        if (outline !== 'none') {
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          drawShapePath(ctx, shape, pad, size);
          ctx.lineWidth = Math.round((fullBleedVideo ? 22 : 18) * scaleFactor);
          ctx.strokeStyle = outline === 'purple' ? '#8B5CF6' : '#FFFFFF';
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      // Photo or Emoji+Gradient mode (supports true PNG alpha transparency)
      const subjectCanvas = document.createElement('canvas');
      subjectCanvas.width = size;
      subjectCanvas.height = size;
      const sCtx = subjectCanvas.getContext('2d');
      if (!sCtx) return;

      sCtx.save();
      if (sourceImage) {
        if (!removeBg || hasGradientBg) {
          drawShapePath(sCtx, shape, pad, size);
          sCtx.clip();
        }
        if (hasGradientBg) {
          const grad = sCtx.createLinearGradient(0, 0, size, size);
          grad.addColorStop(0, activeGrad.from);
          grad.addColorStop(1, activeGrad.to);
          sCtx.fillStyle = grad;
          sCtx.fillRect(0, 0, size, size);
        }

        const drawSrc: CanvasImageSource = bgProcessedCanvas || sourceImage;
        const natW = sourceImage.naturalWidth || size;
        const natH = sourceImage.naturalHeight || size;
        const innerSize = size - pad * 2;
        const coverScale = Math.max(innerSize / natW, innerSize / natH) * zoom;
        const drawW = natW * coverScale;
        const drawH = natH * coverScale;
        const drawX = size / 2 - drawW / 2 + pan.x * scaleFactor;
        const drawY = size / 2 - drawH / 2 + pan.y * scaleFactor;
        sCtx.drawImage(drawSrc, drawX, drawY, drawW, drawH);
      } else if (hasGradientBg) {
        drawShapePath(sCtx, shape, pad, size);
        sCtx.clip();
        const grad = sCtx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, activeGrad.from);
        grad.addColorStop(1, activeGrad.to);
        sCtx.fillStyle = grad;
        sCtx.fillRect(0, 0, size, size);

        const sheen = sCtx.createRadialGradient(
          150 * scaleFactor,
          120 * scaleFactor,
          20 * scaleFactor,
          200 * scaleFactor,
          180 * scaleFactor,
          320 * scaleFactor,
        );
        sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        sCtx.fillStyle = sheen;
        sCtx.fillRect(0, 0, size, size);
      }
      sCtx.restore();

      drawOverlays(sCtx);

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
      ctx.shadowBlur = Math.round(16 * scaleFactor);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(6 * scaleFactor);

      if (outline !== 'none') {
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = size;
        maskCanvas.height = size;
        const mCtx = maskCanvas.getContext('2d');
        if (mCtx) {
          mCtx.drawImage(subjectCanvas, 0, 0);
          mCtx.globalCompositeOperation = 'source-in';
          mCtx.fillStyle = outline === 'purple' ? '#8B5CF6' : '#FFFFFF';
          mCtx.fillRect(0, 0, size, size);

          const outlineGroup = document.createElement('canvas');
          outlineGroup.width = size;
          outlineGroup.height = size;
          const oCtx = outlineGroup.getContext('2d');
          if (oCtx) {
            const radii = [6 * scaleFactor, 12 * scaleFactor];
            for (const r of radii) {
              const steps = 16;
              for (let i = 0; i < steps; i++) {
                const ang = (i * Math.PI * 2) / steps;
                oCtx.drawImage(maskCanvas, Math.cos(ang) * r, Math.sin(ang) * r);
              }
            }
            ctx.drawImage(outlineGroup, 0, 0);
          }
        }
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }

      ctx.drawImage(subjectCanvas, 0, 0);
      ctx.restore();
    },
    [
      bgProcessedCanvas,
      gradientId,
      outline,
      pan.x,
      pan.y,
      removeBg,
      selectedEmoji,
      shape,
      sourceImage,
      sourceVideo,
      stickerText,
      textColor,
      zoom,
    ],
  );

  // Render static canvas (photo/emoji) whenever settings change
  useEffect(() => {
    if (!open || sourceVideo || !canvasRef.current) return;
    drawComposition(canvasRef.current, CANVAS_SIZE);
  }, [open, sourceVideo, drawComposition]);

  // Animate video preview loop between trimStart and trimStart + trimLength
  useEffect(() => {
    if (!open || !sourceVideo) return;
    let rafId = 0;
    let active = true;

    const clipEnd = Math.min(
      videoDuration || trimStart + trimLength,
      trimStart + trimLength,
    );

    if (videoPlaying && !submittingMode) {
      if (sourceVideo.currentTime < trimStart || sourceVideo.currentTime >= clipEnd) {
        sourceVideo.currentTime = trimStart;
      }
      sourceVideo.play().catch(() => {});
    } else {
      sourceVideo.pause();
    }

    const tick = () => {
      if (!active) return;
      if (videoPlaying && !submittingMode) {
        if (sourceVideo.currentTime >= clipEnd - 0.03 || sourceVideo.currentTime < trimStart) {
          sourceVideo.currentTime = trimStart;
        }
      }
      if (canvasRef.current) {
        drawComposition(canvasRef.current, CANVAS_SIZE);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, [
    open,
    sourceVideo,
    videoDuration,
    trimStart,
    trimLength,
    videoPlaying,
    submittingMode,
    drawComposition,
  ]);

  // Seek preview frame immediately when trim start changes while paused
  useEffect(() => {
    if (!open || !sourceVideo || videoPlaying || submittingMode) return;
    const onSeeked = () => {
      if (canvasRef.current) drawComposition(canvasRef.current, CANVAS_SIZE);
    };
    sourceVideo.addEventListener('seeked', onSeeked);
    sourceVideo.currentTime = trimStart;
    return () => sourceVideo.removeEventListener('seeked', onSeeked);
  }, [open, sourceVideo, videoPlaying, submittingMode, trimStart, drawComposition]);

  if (!open) return null;

  function loadVideoFile(file: File) {
    setErrorMsg('');
    cleanupVideo();
    setSourceImage(null);
    setRemoveBg(false);

    const objUrl = URL.createObjectURL(file);
    videoObjectUrlRef.current = objUrl;

    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';

    vid.onloadedmetadata = () => {
      const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 3.0;
      const defaultLen = Number(
        Math.max(MIN_VIDEO_CLIP_SEC, Math.min(MAX_VIDEO_CLIP_SEC, dur)).toFixed(1),
      );
      setVideoDuration(dur);
      setTrimStart(0);
      setTrimLength(defaultLen);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setVideoPlaying(true);
      if (selectedEmoji === '✨') {
        setSelectedEmoji('');
      }
      setSourceVideo(vid);
      vid.play().catch(() => {});
    };

    vid.onerror = () => {
      cleanupVideo();
      setErrorMsg(t.stickerVideoUnsupportedError);
    };

    vid.src = objUrl;
  }

  function handlePhotoPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type.startsWith('video/')) {
      loadVideoFile(file);
      return;
    }
    setErrorMsg('');
    cleanupVideo();

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setSourceImage(img);
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setGradientId('none');
        if (selectedEmoji === '✨') {
          setSelectedEmoji('');
        }
      };
      img.onerror = () => {
        setErrorMsg(t.uploadError);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function handleVideoPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    loadVideoFile(file);
  }

  function handleCanvasPointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!sourceImage && !sourceVideo) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  }

  function handleCanvasPointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = CANVAS_SIZE / Math.max(1, rect.width);
    setPan({
      x: Math.round(drag.origPanX + (e.clientX - drag.startX) * scale),
      y: Math.round(drag.origPanY + (e.clientY - drag.startY) * scale),
    });
  }

  function handleCanvasPointerUp(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  }

  async function renderVideoStickerDataUrl(): Promise<string> {
    if (!sourceVideo) throw new Error('NO_VIDEO');
    const mime = pickSupportedRecorderMime();
    if (!mime || typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
      throw new Error('VIDEO_RECORDER_UNSUPPORTED');
    }

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = VIDEO_EXPORT_SIZE;
    exportCanvas.height = VIDEO_EXPORT_SIZE;

    const clipMs = Math.round(
      Math.max(MIN_VIDEO_CLIP_SEC, Math.min(MAX_VIDEO_CLIP_SEC, trimLength)) * 1000,
    );

    sourceVideo.pause();
    await waitForVideoSeek(sourceVideo, trimStart);
    drawComposition(exportCanvas, VIDEO_EXPORT_SIZE, { isExportingVideo: true });

    const stream = exportCanvas.captureStream(24);
    const chunks: BlobPart[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 1_200_000,
      });
    } catch {
      recorder = new MediaRecorder(stream);
    }

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onerror = () => reject(new Error('RECORD_FAILED'));
      recorder.onstop = () => {
        const baseType = (recorder.mimeType || mime).split(';')[0] || 'video/webm';
        resolve(new Blob(chunks, { type: baseType }));
      };
    });

    recorder.start(100);
    await sourceVideo.play().catch(() => {});

    const startPerf = performance.now();
    let recordingActive = true;
    let rafHandle = 0;

    const pump = () => {
      if (!recordingActive) return;
      const elapsed = performance.now() - startPerf;
      setRenderProgress(Math.min(99, Math.round((elapsed / clipMs) * 100)));
      drawComposition(exportCanvas, VIDEO_EXPORT_SIZE, { isExportingVideo: true });
      if (elapsed >= clipMs) {
        recordingActive = false;
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }
      rafHandle = window.requestAnimationFrame(pump);
    };
    rafHandle = window.requestAnimationFrame(pump);

    const safetyTimer = window.setTimeout(() => {
      if (recordingActive) {
        recordingActive = false;
        window.cancelAnimationFrame(rafHandle);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    }, clipMs + 250);

    const blob = await stopped;
    window.clearTimeout(safetyTimer);
    window.cancelAnimationFrame(rafHandle);
    stream.getTracks().forEach((tr) => tr.stop());
    setRenderProgress(100);

    if (blob.size === 0) {
      throw new Error('EMPTY_VIDEO_BLOB');
    }
    return blobToDataUrl(blob);
  }

  async function handleSubmit(sendImmediately: boolean) {
    if (submittingMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!sourceImage && !sourceVideo && !selectedEmoji.trim() && !stickerText.trim()) {
      setErrorMsg(t.stickerTextPlaceholder);
      return;
    }

    setErrorMsg('');
    setRenderProgress(0);
    setSubmittingMode(sendImmediately ? 'send' : 'save');
    try {
      let dataUrl: string;
      if (sourceVideo) {
        dataUrl = await renderVideoStickerDataUrl();
      } else {
        drawComposition(canvas, CANVAS_SIZE);
        dataUrl = canvas.toDataURL('image/png');
      }
      const finalLabel =
        label.trim() ||
        stickerText.trim() ||
        selectedEmoji.trim() ||
        t.stickerMessageLabel;
      await onSubmitSticker({
        imageDataUrl: dataUrl,
        label: finalLabel.slice(0, 40),
        shape,
        sendImmediately,
      });
      cleanupVideo();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'STICKER_LIMIT_REACHED') {
        setErrorMsg(t.stickerLimitError);
      } else if (
        msg === 'VIDEO_RECORDER_UNSUPPORTED' ||
        msg === 'RECORD_FAILED' ||
        msg === 'EMPTY_VIDEO_BLOB'
      ) {
        setErrorMsg(t.stickerVideoUnsupportedError);
      } else {
        setErrorMsg(t.errors.GENERIC);
      }
    } finally {
      setSubmittingMode(null);
      setRenderProgress(0);
    }
  }

  const maxTrimStart = Math.max(0, Number((videoDuration - MIN_VIDEO_CLIP_SEC).toFixed(1)));
  const maxClipLength = Math.max(
    MIN_VIDEO_CLIP_SEC,
    Number(Math.min(MAX_VIDEO_CLIP_SEC, videoDuration - trimStart).toFixed(1)),
  );
  const clipEndSec = Math.min(videoDuration, trimStart + trimLength);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={() => {
        if (!submittingMode) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.createStickerTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border-strong)] rounded-t-[28px] sm:rounded-[28px] max-h-[92vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--tc-border)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl tc-gradient-bg text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.createStickerTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={Boolean(submittingMode)}
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoPick}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoPick}
            className="hidden"
          />

          {/* Live Sticker Preview Canvas */}
          <div className="flex flex-col items-center gap-2.5">
            <div
              className="relative rounded-[26px] border border-[var(--tc-border-strong)] overflow-hidden p-3 flex items-center justify-center"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            >
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`w-[210px] h-[210px] sm:w-[232px] sm:h-[232px] touch-none select-none ${
                  sourceImage || sourceVideo ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
              />
            </div>

            {(sourceImage || sourceVideo) && (
              <p className="text-[11px] font-medium text-[var(--tc-text-muted)] text-center">
                {t.stickerDragHint}
              </p>
            )}

            {/* Media source action buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={Boolean(submittingMode)}
                onClick={() => photoInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-2xl bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border border-[var(--tc-border)] text-xs font-bold text-[var(--tc-text)] flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tc-press"
              >
                <ImagePlus className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span>{sourceImage ? t.stickerChangePhoto : t.stickerChoosePhoto}</span>
              </button>

              <button
                type="button"
                disabled={Boolean(submittingMode)}
                onClick={() => videoInputRef.current?.click()}
                className={`min-h-[40px] px-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                  sourceVideo
                    ? 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                    : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)] text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)]'
                }`}
              >
                <Film className="w-4 h-4 shrink-0" />
                <span>{t.stickerChooseVideo}</span>
              </button>

              {sourceImage && (
                <>
                  <button
                    type="button"
                    onClick={() => setRemoveBg((prev) => !prev)}
                    className={`min-h-[40px] px-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                      removeBg
                        ? 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                        : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)] text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)]'
                    }`}
                  >
                    <Eraser className="w-4 h-4 shrink-0" />
                    <span>{t.stickerRemoveBgLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSourceImage(null);
                      setRemoveBg(false);
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                      if (gradientId === 'none') setGradientId('aurora');
                      if (!selectedEmoji) setSelectedEmoji('✨');
                    }}
                    className="min-h-[40px] px-3 rounded-2xl bg-[var(--tc-surface-2)] hover:bg-rose-500/12 border border-[var(--tc-border)] text-xs font-semibold text-rose-500 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tc-press"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.stickerRemovePhoto}</span>
                  </button>
                </>
              )}

              {sourceVideo && (
                <button
                  type="button"
                  disabled={Boolean(submittingMode)}
                  onClick={() => {
                    cleanupVideo();
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                    if (!selectedEmoji) setSelectedEmoji('✨');
                  }}
                  className="min-h-[40px] px-3 rounded-2xl bg-[var(--tc-surface-2)] hover:bg-rose-500/12 border border-[var(--tc-border)] text-xs font-semibold text-rose-500 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tc-press"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.stickerRemoveVideo}</span>
                </button>
              )}
            </div>
          </div>

          {/* Video Trim Controls */}
          {sourceVideo && (
            <div className="space-y-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Scissors className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-xs font-bold text-[var(--tc-text)] truncate">
                    {t.stickerVideoTrimLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
                    {trimStart.toFixed(1)}s – {clipEndSec.toFixed(1)}s
                  </span>
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    className="w-9 h-9 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] flex items-center justify-center cursor-pointer tc-press"
                    aria-label={videoPlaying ? 'Pause' : 'Play'}
                  >
                    {videoPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[var(--tc-text-muted)] w-24 shrink-0">
                  {t.stickerVideoStartLabel}
                </span>
                <input
                  type="range"
                  min={0}
                  max={maxTrimStart}
                  step={0.1}
                  value={trimStart}
                  onChange={(e) => {
                    const nextStart = Number(e.target.value);
                    setTrimStart(nextStart);
                    const avail = Math.max(MIN_VIDEO_CLIP_SEC, videoDuration - nextStart);
                    if (trimLength > avail) {
                      setTrimLength(Number(Math.min(MAX_VIDEO_CLIP_SEC, avail).toFixed(1)));
                    }
                  }}
                  className="flex-1 accent-teal-600 cursor-pointer"
                />
                <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-text)] w-10 text-right">
                  {trimStart.toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[var(--tc-text-muted)] w-24 shrink-0">
                  {t.stickerVideoDurationLabel}
                </span>
                <input
                  type="range"
                  min={MIN_VIDEO_CLIP_SEC}
                  max={maxClipLength}
                  step={0.1}
                  value={Math.min(trimLength, maxClipLength)}
                  onChange={(e) => setTrimLength(Number(e.target.value))}
                  className="flex-1 accent-teal-600 cursor-pointer"
                />
                <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-text)] w-10 text-right">
                  {Math.min(trimLength, maxClipLength).toFixed(1)}s
                </span>
              </div>

              <div className="text-[11px] text-[var(--tc-text-muted)]">
                {t.stickerVideoTooShortHint}
              </div>
            </div>
          )}

          {/* Photo/Video Zoom & Background Tolerance Sliders */}
          {(sourceImage || sourceVideo) && (
            <div className="space-y-2.5 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-3">
              <div className="flex items-center gap-3">
                <ZoomIn className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                <span className="text-xs font-semibold text-[var(--tc-text-muted)] w-24 shrink-0">
                  {t.stickerZoomLabel}
                </span>
                <input
                  type="range"
                  min={0.65}
                  max={2.6}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="flex-1 accent-teal-600 cursor-pointer"
                />
                <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-text)] w-10 text-right">
                  {zoom.toFixed(1)}x
                </span>
              </div>

              {sourceImage && removeBg && (
                <div className="flex items-center gap-3">
                  <Eraser className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="text-xs font-semibold text-[var(--tc-text-muted)] w-24 shrink-0 truncate">
                    {t.stickerBgToleranceLabel}
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={75}
                    step={2}
                    value={bgTolerance}
                    onChange={(e) => setBgTolerance(Number(e.target.value))}
                    className="flex-1 accent-teal-600 cursor-pointer"
                  />
                  <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-text)] w-10 text-right">
                    {bgTolerance}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Shape Cutout & Die-Cut Outline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                {t.stickerShapeLabel}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'square', label: t.stickerShapeSquare, Icon: Square },
                    { id: 'circle', label: t.stickerShapeCircle, Icon: Circle },
                    { id: 'heart', label: t.stickerShapeHeart, Icon: Heart },
                    { id: 'star', label: t.stickerShapeStar, Icon: Star },
                  ] as const
                ).map(({ id, label: shapeLabel, Icon }) => {
                  const active = shape === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setShape(id)}
                      title={shapeLabel}
                      aria-label={shapeLabel}
                      className={`min-h-[44px] rounded-xl border flex items-center justify-center transition-all cursor-pointer tc-press ${
                        active
                          ? 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                          : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                {t.stickerOutlineLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'white', label: t.stickerOutlineWhite },
                    { id: 'purple', label: t.stickerOutlinePurple },
                    { id: 'none', label: t.stickerOutlineNone },
                  ] as const
                ).map((item) => {
                  const active = outline === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOutline(item.id)}
                      className={`min-h-[44px] px-2 rounded-xl border text-xs font-semibold whitespace-nowrap truncate transition-all cursor-pointer tc-press ${
                        active
                          ? 'tc-gradient-bg border-transparent text-white tc-shadow-glow'
                          : 'bg-[var(--tc-surface-2)] border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Background Gradient Swatches */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STICKER_GRADIENTS.map((g) => {
              const active = gradientId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGradientId(g.id)}
                  aria-label={g.id}
                  className={`w-10 h-10 rounded-2xl shrink-0 border-2 flex items-center justify-center transition-transform cursor-pointer tc-press ${
                    active
                      ? 'border-[var(--tc-accent-cyan)] scale-105'
                      : 'border-[var(--tc-border)]'
                  }`}
                  style={
                    g.id === 'none'
                      ? {
                          backgroundImage:
                            'linear-gradient(45deg, rgba(148,163,184,0.28) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.28) 25%, transparent 25%)',
                          backgroundSize: '12px 12px',
                        }
                      : {
                          backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                        }
                  }
                >
                  {active && (
                    <Check
                      className={`w-4 h-4 ${
                        g.id === 'none' ? 'text-[var(--tc-text)]' : 'text-white'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Emoji Stamp Picker */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {QUICK_STICKER_EMOJIS.map((em) => {
              const active = selectedEmoji === em;
              return (
                <button
                  key={em || 'none'}
                  type="button"
                  onClick={() => setSelectedEmoji(em)}
                  className={`min-w-[44px] min-h-[44px] rounded-xl border text-xl flex items-center justify-center shrink-0 transition-all cursor-pointer tc-press ${
                    active
                      ? 'border-[var(--tc-accent-cyan)] bg-[var(--tc-accent-cyan)]/15'
                      : 'border-[var(--tc-border)] bg-[var(--tc-surface-2)] hover:border-[var(--tc-border-strong)]'
                  }`}
                >
                  {em ? em : <X className="w-4 h-4 text-[var(--tc-text-muted)]" />}
                </button>
              );
            })}
          </div>

          {/* Sticker Text + Color */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={28}
                value={stickerText}
                onChange={(e) => setStickerText(e.target.value)}
                placeholder={t.stickerTextPlaceholder}
                className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
              />
              <div className="flex items-center gap-1 shrink-0">
                {(
                  [
                    { id: 'white', bg: '#FFFFFF' },
                    { id: 'yellow', bg: '#FACC15' },
                    { id: 'pink', bg: '#F472B6' },
                    { id: 'black', bg: '#0F172A' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTextColor(c.id)}
                    aria-label={c.id}
                    style={{ backgroundColor: c.bg }}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer tc-press ${
                      textColor === c.id
                        ? 'border-[var(--tc-accent-cyan)] scale-110'
                        : 'border-[var(--tc-border)]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <input
              type="text"
              maxLength={40}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t.stickerLabelPlaceholder}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
            />
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[var(--tc-border)] bg-[var(--tc-surface-elevated)] space-y-2.5 shrink-0">
          {submittingMode && sourceVideo && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--tc-accent-cyan)]">
                <span>{t.stickerVideoRendering}</span>
                <span className="font-mono-tabular">{renderProgress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--tc-surface-2)] overflow-hidden">
                <div
                  className="h-full tc-gradient-bg transition-all duration-150"
                  style={{ width: `${renderProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(submittingMode)}
              onClick={() => void handleSubmit(false)}
              className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 border border-[var(--tc-border)] text-sm font-bold text-[var(--tc-text)] flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer tc-press disabled:opacity-50"
            >
              {submittingMode === 'save' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Check className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
              )}
              <span>{t.stickerSaveAction}</span>
            </button>

            {canSendToChat && (
              <button
                type="button"
                disabled={Boolean(submittingMode)}
                onClick={() => void handleSubmit(true)}
                className="flex-1 min-h-[48px] px-4 rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {submittingMode === 'send' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Send className="w-4 h-4 shrink-0" />
                )}
                <span>{t.stickerSaveAndSendAction}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
