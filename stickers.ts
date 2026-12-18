import stickerSalomWave from '../assets/images/sticker_salom_wave_1797604924887.jpg';
import stickerPamirTea from '../assets/images/sticker_pamir_tea_1797604927725.jpg';
import stickerLoveHeart from '../assets/images/sticker_love_heart_1797604925721.jpg';
import stickerLaughJoy from '../assets/images/sticker_laugh_joy_1797604927551.jpg';
import stickerCoolVip from '../assets/images/sticker_cool_vip_1797604927600.jpg';
import stickerPamirNight from '../assets/images/sticker_pamir_night_1797604929574.jpg';
import {
  ALL_SHARED_STICKERS,
  type SharedStickerEntry,
  type SharedStickerKind,
  type SharedStickerPack,
} from '../../shared/stickerCatalog.ts';

export type StickerPackKind = SharedStickerKind;
export type StickerPackCategory = 'all' | SharedStickerPack;

export interface StickerDefinition extends SharedStickerEntry {
  imageUrl?: string;
}

const ART3D_IMAGES: Record<string, string> = {
  'stk-salom-sun': stickerSalomWave,
  'stk-pamir-tea': stickerPamirTea,
  'stk-love-heart': stickerLoveHeart,
  'stk-laugh-tears': stickerLaughJoy,
  'stk-super-star': stickerCoolVip,
  'stk-pamir-peak': stickerPamirNight,
};

export const STICKER_PACK_CATEGORIES: Array<{ id: StickerPackCategory; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'art3d', label: '3D Арт' },
  { id: 'tj', label: '🇹🇯 Тоҷикӣ' },
  { id: 'ru', label: '🇷🇺 Русский' },
  { id: 'uz', label: '🇺🇿 Oʻzbekcha' },
  { id: 'en', label: '🇬🇧 English' },
  { id: 'tajik', label: 'Уют' },
  { id: 'emotions', label: 'Эмоции' },
  { id: 'celebrate', label: 'Праздник' },
  { id: 'work', label: 'Дело' },
];

export const CURATED_STICKERS: StickerDefinition[] = ALL_SHARED_STICKERS.map((entry) => ({
  ...entry,
  ...(ART3D_IMAGES[entry.id] ? { imageUrl: ART3D_IMAGES[entry.id] } : {}),
}));

export const STICKER_BY_ID = new Map<string, StickerDefinition>(
  CURATED_STICKERS.map((s) => [s.id, s]),
);

export function getStickerById(id?: string): StickerDefinition | undefined {
  if (!id) return undefined;
  return STICKER_BY_ID.get(id);
}

export function findSmartStickerMatches(queryText: string, limit = 3): StickerDefinition[] {
  const tokens = queryText
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];
  const lastWord = tokens[tokens.length - 1];
  if (lastWord.length < 2) return [];

  const matches: StickerDefinition[] = [];
  for (const stk of CURATED_STICKERS) {
    const kw = `${stk.label} ${stk.keywords}`.toLowerCase();
    const words = kw.split(/\s+/);
    if (words.includes(lastWord) || (lastWord.length >= 3 && kw.includes(lastWord))) {
      matches.push(stk);
      if (matches.length >= limit) break;
    }
  }
  return matches;
}
