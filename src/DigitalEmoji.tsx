import { useEffect, useState } from 'react';

interface DigitalEmojiProps {
  emoji: string;
  size?: number;
  inline?: boolean;
  className?: string;
}

const DIGITAL_KEYCAP_LABELS: Record<string, { label: string; bg1: string; bg2: string }> = {
  '0️⃣': { label: '0', bg1: '#0f766e', bg2: '#059669' },
  '0⃣': { label: '0', bg1: '#0f766e', bg2: '#059669' },
  '1️⃣': { label: '1', bg1: '#0f766e', bg2: '#0d9488' },
  '1⃣': { label: '1', bg1: '#0f766e', bg2: '#0d9488' },
  '2️⃣': { label: '2', bg1: '#0369a1', bg2: '#0284c7' },
  '2⃣': { label: '2', bg1: '#0369a1', bg2: '#0284c7' },
  '3️⃣': { label: '3', bg1: '#047857', bg2: '#10b981' },
  '3⃣': { label: '3', bg1: '#047857', bg2: '#10b981' },
  '4️⃣': { label: '4', bg1: '#0f766e', bg2: '#0284c7' },
  '4⃣': { label: '4', bg1: '#0f766e', bg2: '#0284c7' },
  '5️⃣': { label: '5', bg1: '#b45309', bg2: '#d97706' },
  '5⃣': { label: '5', bg1: '#b45309', bg2: '#d97706' },
  '6️⃣': { label: '6', bg1: '#1e40af', bg2: '#0284c7' },
  '6⃣': { label: '6', bg1: '#1e40af', bg2: '#0284c7' },
  '7️⃣': { label: '7', bg1: '#0f766e', bg2: '#059669' },
  '7⃣': { label: '7', bg1: '#0f766e', bg2: '#059669' },
  '8️⃣': { label: '8', bg1: '#be123c', bg2: '#e11d48' },
  '8⃣': { label: '8', bg1: '#be123c', bg2: '#e11d48' },
  '9️⃣': { label: '9', bg1: '#334155', bg2: '#0f766e' },
  '9⃣': { label: '9', bg1: '#334155', bg2: '#0f766e' },
  '🔟': { label: '10', bg1: '#0f766e', bg2: '#059669' },
  '#️⃣': { label: '#', bg1: '#334155', bg2: '#0f766e' },
  '#⃣': { label: '#', bg1: '#334155', bg2: '#0f766e' },
  '*️⃣': { label: '*', bg1: '#334155', bg2: '#0369a1' },
  '*⃣': { label: '*', bg1: '#334155', bg2: '#0369a1' },
  '🔢': { label: '1234', bg1: '#0f766e', bg2: '#0284c7' },
};

function getCodePointsHex(emoji: string, stripFe0f: boolean): string {
  const hasZwj = emoji.includes('\u200d');
  const codePoints: string[] = [];
  for (const symbol of Array.from(emoji)) {
    const cp = symbol.codePointAt(0);
    if (!cp) continue;
    if (stripFe0f && !hasZwj && cp === 0xfe0f) continue;
    codePoints.push(cp.toString(16));
  }
  return codePoints.join('-');
}

function emojiToAppleUrl(emoji: string, stripFe0f: boolean): string {
  const code = getCodePointsHex(emoji, stripFe0f);
  return `https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/${code}.png`;
}

function emojiToTwemojiUrl(emoji: string): string {
  const code = getCodePointsHex(emoji, true);
  return `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/${code}.svg`;
}

export function DigitalEmoji({
  emoji,
  size,
  inline = false,
  className = '',
}: DigitalEmojiProps) {
  // 0: Apple Color Emoji (exact codepoints) -> 1: Apple without FE0F -> 2: Twemoji SVG -> 3: native glyph
  const [fallbackStage, setFallbackStage] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    setFallbackStage(0);
  }, [emoji]);

  const keycap = DIGITAL_KEYCAP_LABELS[emoji];

  const dimensionStyle = size
    ? { width: `${size}px`, height: `${size}px` }
    : inline
      ? { width: '1.26em', height: '1.26em' }
      : { width: '1.38em', height: '1.38em' };

  if (keycap) {
    const isFour = keycap.label === '1234';
    const isThree = keycap.label === '100';
    const isTwo = keycap.label === '10';
    const fontSize = isFour ? 11.5 : isThree ? 14 : isTwo ? 16 : 20;
    const gradId = `tc-key-${keycap.label}-${keycap.bg1.slice(1)}`;

    return (
      <svg
        viewBox="0 0 36 36"
        role="img"
        aria-label={emoji}
        style={dimensionStyle}
        className={`inline-block shrink-0 align-[-0.2em] select-none drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.2)] ${className}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={keycap.bg1} />
            <stop offset="100%" stopColor={keycap.bg2} />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="8.5"
          fill={`url(#${gradId})`}
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
        />
        <rect
          x="3.5"
          y="3.5"
          width="29"
          height="13"
          rx="6.5"
          fill="rgba(255,255,255,0.16)"
        />
        {isFour ? (
          <g
            fill="#ffffff"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="800"
            fontSize="11.5"
            textAnchor="middle"
          >
            <text x="12.5" y="16">1</text>
            <text x="23.5" y="16">2</text>
            <text x="12.5" y="28">3</text>
            <text x="23.5" y="28">4</text>
          </g>
        ) : (
          <text
            x="18"
            y="18.5"
            dominantBaseline="central"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif"
            fontWeight="800"
            fontSize={fontSize}
            letterSpacing={isThree ? '-0.5' : '0'}
          >
            {keycap.label}
          </text>
        )}
      </svg>
    );
  }

  if (fallbackStage === 3) {
    return (
      <span
        role="img"
        aria-label={emoji}
        className={`inline-block leading-none select-none align-[-0.1em] ${className}`}
        style={size ? { fontSize: `${Math.round(size * 0.9)}px` } : undefined}
      >
        {emoji}
      </span>
    );
  }

  const primaryUrl = emojiToAppleUrl(emoji, false);
  const noFe0fUrl = emojiToAppleUrl(emoji, true);
  const src =
    fallbackStage === 0
      ? primaryUrl
      : fallbackStage === 1
        ? noFe0fUrl
        : emojiToTwemojiUrl(emoji);

  const depthShadow =
    size && size >= 34
      ? 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.24)]'
      : 'drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.14)]';

  return (
    <img
      src={src}
      alt={emoji}
      draggable={false}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        setFallbackStage((prev) => {
          if (prev === 0) {
            return noFe0fUrl !== primaryUrl ? 1 : 2;
          }
          if (prev === 1) return 2;
          return 3;
        });
      }}
      style={dimensionStyle}
      className={`inline-block shrink-0 object-contain align-[-0.22em] select-none ${depthShadow} ${className}`}
    />
  );
}
