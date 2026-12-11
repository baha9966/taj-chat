import type { CSSProperties } from 'react';
import type { StickerShape } from '../types';
import type { StickerDefinition } from '../utils/stickers';
import { getStickerById } from '../utils/stickers';

const HEART_MASK_SVG = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="black" d="M50 88 C45 84 8 59 8 33 C8 16 21 6 35 6 C44 6 50 12 50 16 C50 12 56 6 65 6 C79 6 92 16 92 33 C92 59 55 84 50 88 Z"/></svg>',
)}")`;

const STAR_MASK_SVG = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon fill="black" points="50,4 63,34 96,38 71,60 78,94 50,77 22,94 29,60 4,38 37,34"/></svg>',
)}")`;

function getVideoMaskStyle(shape?: StickerShape): {
  className: string;
  style?: CSSProperties;
} {
  if (shape === 'circle') {
    return { className: 'rounded-full overflow-hidden' };
  }
  if (shape === 'heart') {
    return {
      className: 'overflow-hidden',
      style: {
        WebkitMaskImage: HEART_MASK_SVG,
        maskImage: HEART_MASK_SVG,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
      },
    };
  }
  if (shape === 'star') {
    return {
      className: 'overflow-hidden',
      style: {
        WebkitMaskImage: STAR_MASK_SVG,
        maskImage: STAR_MASK_SVG,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
      },
    };
  }
  return { className: 'rounded-[22px] overflow-hidden' };
}

interface StickerGraphicProps {
  stickerId?: string;
  sticker?: StickerDefinition;
  mediaUrl?: string;
  mediaMime?: string;
  shape?: StickerShape;
  fallbackText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function StickerGraphic({
  stickerId,
  sticker,
  mediaUrl,
  mediaMime,
  shape,
  fallbackText,
  size = 'lg',
}: StickerGraphicProps) {
  if (mediaUrl) {
    const isVideoSticker =
      Boolean(mediaMime?.startsWith('video/')) ||
      /\.(webm|mp4|mov)(\?|$)/i.test(mediaUrl);

    const imgSize =
      size === 'sm'
        ? 'w-16 h-16'
        : size === 'md'
          ? 'w-20 h-20'
          : 'w-36 h-36 sm:w-40 sm:h-40';

    if (isVideoSticker) {
      const mask = getVideoMaskStyle(shape);
      return (
        <div className={`${imgSize} relative select-none drop-shadow-md pointer-events-none`}>
          <div className={`w-full h-full ${mask.className}`} style={mask.style}>
            <video
              src={mediaUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      );
    }

    return (
      <img
        src={mediaUrl}
        alt={fallbackText || 'Sticker'}
        referrerPolicy="no-referrer"
        className={`${imgSize} object-contain select-none drop-shadow-md pointer-events-none`}
      />
    );
  }

  const def = sticker || getStickerById(stickerId);
  if (!def) {
    return (
      <div className="px-4 py-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-sm font-bold text-[var(--tc-text)]">
        {fallbackText || '✨'}
      </div>
    );
  }

  const isGif = def.kind === 'gif';
  const boxSize =
    size === 'sm'
      ? 'w-16 h-16 rounded-2xl'
      : size === 'md'
        ? 'w-20 h-20 rounded-2xl'
        : 'w-32 h-32 rounded-[26px]';
  const emojiSize =
    size === 'sm' ? 'text-2xl' : size === 'md' ? 'text-3xl' : 'text-5xl';

  return (
    <div
      style={{
        backgroundImage: `linear-gradient(135deg, ${def.accentFrom}, ${def.accentTo})`,
      }}
      className={`${boxSize} relative flex flex-col items-center justify-center shadow-md select-none overflow-hidden border border-white/25`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.28),transparent_65%)] pointer-events-none" />
      {isGif && (
        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/35 text-[9px] font-extrabold tracking-wider text-white">
          GIF
        </span>
      )}
      <span className={`${emojiSize} leading-none relative z-10 ${def.animationClass || ''}`}>
        {def.emoji}
      </span>
      {def.badgeText && (
        <span className="mt-1 px-2 py-0.5 rounded-full bg-black/25 backdrop-blur-xs text-[10px] font-extrabold tracking-wide text-white relative z-10 max-w-[90%] truncate">
          {def.badgeText}
        </span>
      )}
    </div>
  );
}
