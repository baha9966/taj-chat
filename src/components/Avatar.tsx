import { Bookmark, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AvatarProps {
  name: string;
  imageUrl?: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  isSaved?: boolean;
  isGroup?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-sm',
  md: 'w-12 h-12 text-base',
  lg: 'w-[54px] h-[54px] text-lg',
  xl: 'w-20 h-20 text-2xl',
};

const NAME_GRADIENTS: Array<[string, string]> = [
  ['#0F766E', '#059669'], // Pamir Jade -> Emerald
  ['#0369A1', '#0D9488'], // Sapphire -> Teal
  ['#B45309', '#D97706'], // Amber -> Gold
  ['#1E40AF', '#0284C7'], // Deep Cobalt -> Sky
  ['#BE123C', '#E11D48'], // Garnet -> Rose
  ['#334155', '#0F766E'], // Slate -> Jade
];

function getFirstLetter(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'T';
  return Array.from(trimmed)[0].toUpperCase();
}

function pickGradientByName(name: string): [string, string] {
  const normalized = name.trim().toLowerCase() || 'tajchat';
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return NAME_GRADIENTS[hash % NAME_GRADIENTS.length];
}

export function Avatar({
  name,
  imageUrl,
  size = 'md',
  isOnline = false,
  isSaved = false,
  isGroup = false,
}: AvatarProps) {
  const cleanImageUrl = imageUrl?.trim() || '';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [cleanImageUrl]);

  const sizeCls = SIZE_CLASSES[size];
  const [gradFrom, gradTo] = pickGradientByName(name);
  const showOnlineRing = Boolean(isOnline && !isSaved && !isGroup);

  const innerContent = isSaved ? (
    <div className="w-full h-full rounded-full flex items-center justify-center tc-gradient-bg text-white shadow-sm">
      <Bookmark className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
    </div>
  ) : cleanImageUrl && !imgFailed ? (
    <img
      key={cleanImageUrl}
      src={cleanImageUrl}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="w-full h-full rounded-full object-cover bg-[var(--tc-surface-2)]"
    />
  ) : (
    <div
      className="w-full h-full rounded-full flex items-center justify-center font-bold text-white tracking-tight"
      style={{
        background: `linear-gradient(135deg, ${gradFrom} 0%, ${gradTo} 100%)`,
      }}
    >
      {isGroup ? <Users className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} /> : getFirstLetter(name)}
    </div>
  );

  return (
    <div className={`relative shrink-0 ${sizeCls} select-none`}>
      {showOnlineRing ? (
        <div className="w-full h-full rounded-full p-[2px] bg-gradient-to-tr from-emerald-600 via-teal-500 to-emerald-400">
          <div className="w-full h-full rounded-full p-[2px] bg-[var(--tc-surface)]">
            {innerContent}
          </div>
        </div>
      ) : (
        <div className="w-full h-full rounded-full ring-1 ring-black/5 dark:ring-white/10">
          {innerContent}
        </div>
      )}

      {showOnlineRing && (
        <span
          className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-[var(--tc-surface)]"
          aria-label="Online"
        />
      )}
    </div>
  );
}
