import type { AppIconVariant } from '../types';

export interface AppIconOption {
  id: AppIconVariant;
  src192: string;
  src512: string;
  accentColor: string;
}

export const APP_ICON_VARIANTS: AppIconOption[] = [
  { id: 'default', src192: '/pwa-192x192.png', src512: '/pwa-512x512.png', accentColor: '#7C3AED' },
  { id: '1', src192: '/icon-variants/v1.png', src512: '/icon-variants/v1.png', accentColor: '#14B8A6' },
  { id: '2', src192: '/icon-variants/v2.png', src512: '/icon-variants/v2.png', accentColor: '#06B6D4' },
  { id: '3', src192: '/icon-variants/v3.png', src512: '/icon-variants/v3.png', accentColor: '#10B981' },
  { id: '4', src192: '/icon-variants/v4.png', src512: '/icon-variants/v4.png', accentColor: '#F43F5E' },
  { id: '5', src192: '/icon-variants/v5.png', src512: '/icon-variants/v5.png', accentColor: '#F97316' },
  { id: '6', src192: '/icon-variants/v6.png', src512: '/icon-variants/v6.png', accentColor: '#1E293B' },
  { id: '7', src192: '/icon-variants/v7.png', src512: '/icon-variants/v7.png', accentColor: '#EC4899' },
];

const STORAGE_KEY = 'tajchat_app_icon';
export const ICON_CHANGE_EVENT = 'tajchat:icon-change';

export function normalizeAppIconVariant(raw: unknown): AppIconVariant {
  if (
    raw === 'default' ||
    raw === '1' ||
    raw === '2' ||
    raw === '3' ||
    raw === '4' ||
    raw === '5' ||
    raw === '6' ||
    raw === '7'
  ) {
    return raw;
  }
  return 'default';
}

export function getSavedAppIconVariant(): AppIconVariant {
  try {
    return normalizeAppIconVariant(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'default';
  }
}

export function getAppIconSrc(variant: AppIconVariant, size = 192): string {
  const option = APP_ICON_VARIANTS.find((v) => v.id === variant) ?? APP_ICON_VARIANTS[0];
  return size <= 96 ? option.src192 : option.src512;
}

export function applyAppIconToDocument(variant: AppIconVariant): void {
  if (typeof document === 'undefined') return;
  const option = APP_ICON_VARIANTS.find((v) => v.id === variant) ?? APP_ICON_VARIANTS[0];
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]');
  links.forEach((link) => {
    if (link.rel === 'apple-touch-icon') {
      link.href = option.id === 'default' ? '/apple-touch-icon.png' : option.src512;
    } else if (link.type === 'image/x-icon') {
      link.href = option.id === 'default' ? '/favicon.ico' : option.src192;
    } else {
      link.href = option.src192;
    }
  });
}

export function saveAppIconVariant(variant: AppIconVariant): void {
  const normalized = normalizeAppIconVariant(variant);
  try {
    localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota issues
  }
  applyAppIconToDocument(normalized);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<AppIconVariant>(ICON_CHANGE_EVENT, { detail: normalized }));
  }
}
