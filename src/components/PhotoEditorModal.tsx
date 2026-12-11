import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Pencil,
  RotateCw,
  Send,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';

type CropPreset = 'original' | '1:1' | '4:3' | '16:9';
type EditorTool = 'none' | 'draw' | 'text';
type QualityMode = 'standard' | 'compact';

interface StrokePath {
  color: string;
  points: Array<{ x: number; y: number }>;
}

interface PhotoEditorModalProps {
  open: boolean;
  fileDataUrl: string | null;
  t: TranslationDict;
  onCancel: () => void;
  onConfirm: (result: { dataUrl: string; caption: string; viewOnce?: boolean }) => void;
}

const BRUSH_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#ffffff', '#0f172a'];

function getTargetAspectRatio(preset: CropPreset): number | null {
  if (preset === '1:1') return 1;
  if (preset === '4:3') return 4 / 3;
  if (preset === '16:9') return 16 / 9;
  return null;
}

function renderEditedToCanvas(
  img: HTMLImageElement,
  rotation: 0 | 90 | 180 | 270,
  cropPreset: CropPreset,
  strokes: StrokePath[],
  textOverlay: string,
  textColor: string,
  maxSide: number,
): HTMLCanvasElement {
  const rotRad = (rotation * Math.PI) / 180;
  const rotW = rotation === 90 || rotation === 270 ? img.naturalHeight : img.naturalWidth;
  const rotH = rotation === 90 || rotation === 270 ? img.naturalWidth : img.naturalHeight;

  const rotatedCanvas = document.createElement('canvas');
  rotatedCanvas.width = Math.max(1, rotW);
  rotatedCanvas.height = Math.max(1, rotH);
  const rCtx = rotatedCanvas.getContext('2d');
  if (rCtx) {
    rCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
    rCtx.rotate(rotRad);
    rCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  }

  let sx = 0;
  let sy = 0;
  let sw = rotatedCanvas.width;
  let sh = rotatedCanvas.height;
  const targetAspect = getTargetAspectRatio(cropPreset);
  if (targetAspect) {
    const currentAspect = sw / sh;
    if (currentAspect > targetAspect) {
      const nextW = Math.round(sh * targetAspect);
      sx = Math.round((sw - nextW) / 2);
      sw = nextW;
    } else if (currentAspect < targetAspect) {
      const nextH = Math.round(sw / targetAspect);
      sy = Math.round((sh - nextH) / 2);
      sh = nextH;
    }
  }

  const scale = Math.min(1, maxSide / Math.max(sw, sh, 1));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return outCanvas;

  ctx.drawImage(rotatedCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

  // Draw freehand strokes (stored in normalized [0..1] coords)
  if (strokes.length > 0) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, Math.round(Math.min(outW, outH) * 0.01));
    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      ctx.strokeStyle = stroke.color;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * outW, stroke.points[0].y * outH);
      for (let i = 1; i < stroke.points.length; i += 1) {
        ctx.lineTo(stroke.points[i].x * outW, stroke.points[i].y * outH);
      }
      ctx.stroke();
    }
  }

  // Draw centered text caption overlay if non-empty
  const cleanText = textOverlay.trim();
  if (cleanText) {
    const fontSize = Math.max(18, Math.round(Math.min(outW, outH) * 0.065));
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textX = outW / 2;
    const textY = outH * 0.84;
    ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.16));
    ctx.strokeStyle = textColor === '#0f172a' ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.88)';
    ctx.strokeText(cleanText, textX, textY, outW * 0.9);
    ctx.fillStyle = textColor;
    ctx.fillText(cleanText, textX, textY, outW * 0.9);
  }

  return outCanvas;
}

export const PhotoEditorModal: React.FC<PhotoEditorModalProps> = ({
  open,
  fileDataUrl,
  t,
  onCancel,
  onConfirm,
}) => {
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [cropPreset, setCropPreset] = useState<CropPreset>('original');
  const [tool, setTool] = useState<EditorTool>('none');
  const [brushColor, setBrushColor] = useState<string>(BRUSH_COLORS[0]);
  const [strokes, setStrokes] = useState<StrokePath[]>([]);
  const [textOverlay, setTextOverlay] = useState('');
  const [quality, setQuality] = useState<QualityMode>('standard');
  const [caption, setCaption] = useState('');
  const [viewOnce, setViewOnce] = useState(false);
  const [estimatedKb, setEstimatedKb] = useState<number | null>(null);
  const [imageReady, setImageReady] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!open || !fileDataUrl) {
      setImageReady(false);
      return;
    }
    setRotation(0);
    setCropPreset('original');
    setTool('none');
    setStrokes([]);
    setTextOverlay('');
    setQuality('standard');
    setCaption('');
    setViewOnce(false);
    setEstimatedKb(null);

    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImageReady(true);
    };
    img.src = fileDataUrl;
  }, [open, fileDataUrl]);

  const redrawPreview = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || !imageReady) return;

    const previewCanvas = renderEditedToCanvas(
      img,
      rotation,
      cropPreset,
      strokes,
      textOverlay,
      brushColor,
      900,
    );
    canvas.width = previewCanvas.width;
    canvas.height = previewCanvas.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(previewCanvas, 0, 0);
    }
  }, [imageReady, rotation, cropPreset, strokes, textOverlay, brushColor]);

  useEffect(() => {
    redrawPreview();
  }, [redrawPreview]);

  useEffect(() => {
    if (!open || !imageReady || !imgRef.current) return;
    const timer = window.setTimeout(() => {
      const img = imgRef.current;
      if (!img) return;
      const maxSide = quality === 'compact' ? 1024 : 1600;
      const jpegQ = quality === 'compact' ? 0.68 : 0.85;
      const out = renderEditedToCanvas(
        img,
        rotation,
        cropPreset,
        strokes,
        textOverlay,
        brushColor,
        maxSide,
      );
      const dataUrl = out.toDataURL('image/jpeg', jpegQ);
      const approxBytes = Math.round((dataUrl.length * 3) / 4);
      setEstimatedKb(Math.max(1, Math.round(approxBytes / 1024)));
    }, 120);
    return () => window.clearTimeout(timer);
  }, [open, imageReady, rotation, cropPreset, strokes, textOverlay, brushColor, quality]);

  const cropOptions = useMemo(
    () => [
      { id: 'original' as const, label: t.photoCropOriginal },
      { id: '1:1' as const, label: t.photoCropSquare },
      { id: '4:3' as const, label: t.photoCrop43 },
      { id: '16:9' as const, label: t.photoCrop169 },
    ],
    [t],
  );

  if (!open || !fileDataUrl) return null;

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool !== 'draw') return;
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setStrokes((prev) => [...prev, { color: brushColor, points: [pt, pt] }]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool !== 'draw' || !drawingRef.current) return;
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = {
        ...last,
        points: [...last.points, pt],
      };
      return next;
    });
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleUndo = () => {
    if (strokes.length > 0) {
      setStrokes((prev) => prev.slice(0, -1));
    } else if (textOverlay) {
      setTextOverlay('');
    }
  };

  const handleRotate = () => {
    setRotation((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270));
  };

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img) return;
    const maxSide = quality === 'compact' ? 1024 : 1600;
    const jpegQ = quality === 'compact' ? 0.68 : 0.85;
    const out = renderEditedToCanvas(
      img,
      rotation,
      cropPreset,
      strokes,
      textOverlay,
      brushColor,
      maxSide,
    );
    const dataUrl = out.toDataURL('image/jpeg', jpegQ);
    onConfirm({ dataUrl, caption: caption.trim(), viewOnce });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-2xl max-h-[95vh] rounded-3xl border border-[var(--tc-border)] bg-[var(--tc-surface)] text-[var(--tc-text)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-base font-bold truncate">{t.photoEditorTitle}</h3>
            {estimatedKb !== null && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--tc-surface-soft)] text-[var(--tc-text-muted)] whitespace-nowrap shrink-0">
                {t.photoEstimatedSize} ~{estimatedKb} KB
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.closeButton}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-soft)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Canvas Preview */}
        <div className="flex-1 min-h-0 bg-slate-950/90 flex items-center justify-center p-3 overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`max-w-full max-h-[46vh] object-contain rounded-2xl shadow-xl border border-white/10 ${
              tool === 'draw' ? 'cursor-crosshair touch-none' : ''
            }`}
          />
        </div>

        {/* Tools & Controls */}
        <div className="p-3.5 sm:p-4 border-t border-[var(--tc-border)] bg-[var(--tc-surface)] space-y-3 overflow-y-auto">
          {/* Primary Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleRotate}
              className="min-h-[40px] px-3 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{t.photoRotateAction}</span>
            </button>

            <button
              type="button"
              onClick={() => setTool((prev) => (prev === 'draw' ? 'none' : 'draw'))}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                tool === 'draw'
                  ? 'border-[var(--tc-accent)] bg-[var(--tc-accent-soft)] text-[var(--tc-accent)]'
                  : 'border-[var(--tc-border)] bg-[var(--tc-surface-soft)]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t.photoDrawMode}</span>
            </button>

            <button
              type="button"
              onClick={() => setTool((prev) => (prev === 'text' ? 'none' : 'text'))}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                tool === 'text'
                  ? 'border-[var(--tc-accent)] bg-[var(--tc-accent-soft)] text-[var(--tc-accent)]'
                  : 'border-[var(--tc-border)] bg-[var(--tc-surface-soft)]'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>{t.photoTextMode}</span>
            </button>

            {(strokes.length > 0 || textOverlay.length > 0) && (
              <button
                type="button"
                onClick={handleUndo}
                className="min-h-[40px] px-3 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>{t.photoUndoAction}</span>
              </button>
            )}

            <div className="ml-auto flex items-center gap-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-0.5">
              <button
                type="button"
                onClick={() => setQuality('standard')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition ${
                  quality === 'standard'
                    ? 'bg-[var(--tc-accent)] text-white'
                    : 'text-[var(--tc-text-muted)]'
                }`}
              >
                {t.photoQualityStandard}
              </button>
              <button
                type="button"
                onClick={() => setQuality('compact')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition ${
                  quality === 'compact'
                    ? 'bg-[var(--tc-accent)] text-white'
                    : 'text-[var(--tc-text-muted)]'
                }`}
              >
                {t.photoQualityCompact}
              </button>
            </div>
          </div>

          {/* Crop Presets & Color Swatches */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <Crop className="w-3.5 h-3.5 text-[var(--tc-text-muted)] shrink-0" />
              {cropOptions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCropPreset(c.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition ${
                    cropPreset === c.id
                      ? 'bg-[var(--tc-accent-soft)] text-[var(--tc-accent)] font-semibold'
                      : 'bg-[var(--tc-surface-soft)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {(tool === 'draw' || tool === 'text') && (
              <div className="flex items-center gap-1.5">
                {BRUSH_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={color}
                    onClick={() => setBrushColor(color)}
                    style={{ backgroundColor: color }}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
                      brushColor === color
                        ? 'border-[var(--tc-accent)] scale-110'
                        : 'border-white/40'
                    }`}
                  >
                    {brushColor === color && (
                      <Check
                        className={`w-3.5 h-3.5 ${
                          color === '#ffffff' ? 'text-slate-900' : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional Overlay Text Input */}
          {tool === 'text' && (
            <input
              type="text"
              value={textOverlay}
              onChange={(e) => setTextOverlay(e.target.value.slice(0, 60))}
              placeholder={t.photoTextPlaceholder}
              className="w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-input-bg)] px-3 py-2 text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-muted)] outline-none focus:border-[var(--tc-accent)]"
            />
          )}

          {/* Caption + View Once + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value.slice(0, 400))}
              placeholder={t.photoCaptionPlaceholder}
              className="flex-1 min-w-[160px] min-h-[44px] rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-input-bg)] px-3.5 py-2 text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-muted)] outline-none focus:border-[var(--tc-accent)]"
            />
            <button
              type="button"
              onClick={() => setViewOnce((prev) => !prev)}
              aria-pressed={viewOnce}
              title={t.viewOnceToggle}
              className={`min-h-[44px] px-3 rounded-2xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition ${
                viewOnce
                  ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                  : 'border-[var(--tc-border)] bg-[var(--tc-surface-soft)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
              }`}
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-current text-[10px] font-extrabold">
                1×
              </span>
              <span className="hidden sm:inline">{t.viewOnceToggle}</span>
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!imageReady}
              className="min-h-[44px] px-4 sm:px-5 rounded-2xl bg-[var(--tc-accent)] hover:bg-[var(--tc-accent-hover)] text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{t.photoSendAction}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
