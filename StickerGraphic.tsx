import { useEffect, useState, type CSSProperties } from 'react';
import type { StickerShape } from '../types';
import type { StickerDefinition } from '../utils/stickers';
import { getStickerById } from '../utils/stickers';
import { DigitalEmoji } from './DigitalEmoji';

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
  const [builtinImgError, setBuiltinImgError] = useState(false);

  const def = sticker || getStickerById(stickerId);
  useEffect(() => {
    setBuiltinImgError(false);
  }, [def?.id, def?.imageUrl]);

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

  if (!def) {
    return (
      <div className="px-4 py-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-sm font-bold text-[var(--tc-text)]">
        {fallbackText || '✨'}
      </div>
    );
  }

  const boxSize =
    size === 'sm'
      ? 'w-12 h-12 rounded-xl'
      : size === 'md'
        ? 'w-20 h-20 rounded-[20px]'
        : 'w-36 h-36 sm:w-40 sm:h-40 rounded-[28px]';

  // Realistic 3D Studio Sticker Image Card
  if (def.imageUrl && !builtinImgError) {
    return (
      <div
        style={{
          backgroundImage: `linear-gradient(135deg, ${def.accentFrom}, ${def.accentTo})`,
        }}
        className={`${boxSize} relative overflow-hidden select-none shadow-lg ring-2 ring-white/75 dark:ring-white/25 group/stkcard`}
      >
        <img
          src={def.imageUrl}
          alt={def.label}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setBuiltinImgError(true)}
          className="w-full h-full object-cover pointer-events-none transition-transform duration-200 group-hover/stkcard:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/20 pointer-events-none" />
        {def.badgeText && size !== 'sm' && (
          <span
            className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-white font-extrabold tracking-wide whitespace-nowrap pointer-events-none ${
              size === 'md' ? 'text-[9px]' : 'text-[10.5px]'
            }`}
          >
            {def.badgeText}
          </span>
        )}
      </div>
    );
  }

  const isGif = def.kind === 'gif';
  const emojiPx = size === 'sm' ? 24 : size === 'md' ? 38 : 66;
  const secondaryPx = size === 'md' ? 18 : 30;
  const decorPx = size === 'md' ? 15 : 24;

  return (
    <div
      style={{
        backgroundImage: `linear-gradient(140deg, ${def.accentFrom}, ${def.accentTo})`,
      }}
      className={`${boxSize} relative flex flex-col items-center justify-center shadow-lg select-none overflow-hidden ring-2 ring-white/45 dark:ring-white/20`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgba(255,255,255,0.36),transparent_62%)] pointer-events-none" />
      <div className="absolute inset-x-2 top-1.5 h-5 rounded-full bg-white/15 blur-[2px] pointer-events-none" />
      {isGif && size !== 'sm' && (
        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/40 backdrop-blur-xs text-[9px] font-extrabold tracking-wider text-white z-20">
          GIF
        </span>
      )}
      {def.decorEmoji && size !== 'sm' && (
        <span
          aria-hidden="true"
          className="absolute top-2 left-2 z-10 opacity-90 -rotate-12 pointer-events-none"
        >
          <DigitalEmoji emoji={def.decorEmoji} size={decorPx} />
        </span>
      )}
      {def.secondaryEmoji && size !== 'sm' && (
        <span
          aria-hidden="true"
          className={`absolute ${isGif ? 'bottom-7 right-2' : 'top-2 right-2'} z-10 opacity-95 rotate-12 pointer-events-none`}
        >
          <DigitalEmoji emoji={def.secondaryEmoji} size={secondaryPx} />
        </span>
      )}
      <span className={`relative z-10 inline-flex items-center justify-center ${def.animationClass || ''}`}>
        <DigitalEmoji emoji={def.emoji} size={emojiPx} />
      </span>
      {def.badgeText && size !== 'sm' && (
        <span
          className={`mt-1 px-2 py-0.5 rounded-full bg-black/35 backdrop-blur-xs font-extrabold tracking-wide text-white relative z-10 max-w-[90%] truncate ${
            size === 'md' ? 'text-[8.5px]' : 'text-[10.5px]'
          }`}
        >
          {def.badgeText}
        </span>
      )}
    </div>
  );
}
