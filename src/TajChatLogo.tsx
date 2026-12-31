import { useEffect, useState } from 'react';
import type { AppIconVariant } from '../types';
import {
  getAppIconSrc,
  getSavedAppIconVariant,
  ICON_CHANGE_EVENT,
  normalizeAppIconVariant,
} from '../utils/appIcon';

interface TajChatLogoProps {
  size?: number;
  className?: string;
  variant?: AppIconVariant;
}

export function TajChatLogo({ size = 40, className = '', variant }: TajChatLogoProps) {
  const [activeVariant, setActiveVariant] = useState<AppIconVariant>(() =>
    variant ? normalizeAppIconVariant(variant) : getSavedAppIconVariant(),
  );

  useEffect(() => {
    if (variant) {
      setActiveVariant(normalizeAppIconVariant(variant));
      return;
    }
    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent<AppIconVariant>).detail;
      setActiveVariant(normalizeAppIconVariant(detail));
    };
    const handleStorage = () => {
      setActiveVariant(getSavedAppIconVariant());
    };
    window.addEventListener(ICON_CHANGE_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(ICON_CHANGE_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, [variant]);

  const src = getAppIconSrc(activeVariant, size);

  return (
    <img
      src={src}
      alt="Taj Chat"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`object-cover select-none ${className}`}
      referrerPolicy="no-referrer"
      draggable={false}
    />
  );
}
