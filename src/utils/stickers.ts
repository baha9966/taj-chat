export type StickerPackKind = 'sticker' | 'gif';

export interface StickerDefinition {
  id: string;
  kind: StickerPackKind;
  label: string;
  keywords: string;
  accentFrom: string;
  accentTo: string;
  emoji: string;
  badgeText?: string;
  animationClass?: string;
}

export const CURATED_STICKERS: StickerDefinition[] = [
  // Curated Stickers
  {
    id: 'stk-salom-sun',
    kind: 'sticker',
    label: 'Салом!',
    keywords: 'salom hello hi привет салом таджикистан greeting',
    accentFrom: '#06B6D4',
    accentTo: '#3B82F6',
    emoji: '👋',
    badgeText: 'САЛОМ!',
  },
  {
    id: 'stk-pamir-tea',
    kind: 'sticker',
    label: 'Чойхона',
    keywords: 'tea chai choy чой кофе пиала уют',
    accentFrom: '#F59E0B',
    accentTo: '#EA580C',
    emoji: '🫖',
    badgeText: 'ЧОЙ?',
  },
  {
    id: 'stk-rakhmats',
    kind: 'sticker',
    label: 'Раҳмат!',
    keywords: 'thanks thank you рахмат раҳмат спасибо',
    accentFrom: '#10B981',
    accentTo: '#0D9488',
    emoji: '🙏',
    badgeText: 'РАҲМАТ!',
  },
  {
    id: 'stk-love-heart',
    kind: 'sticker',
    label: 'Дӯст медорам',
    keywords: 'love heart люблю сердце мухаббат',
    accentFrom: '#EC4899',
    accentTo: '#E11D48',
    emoji: '💖',
    badgeText: 'LOVE',
  },
  {
    id: 'stk-super-star',
    kind: 'sticker',
    label: 'Зӯр!',
    keywords: 'cool super great зур круто огонь топ',
    accentFrom: '#8B5CF6',
    accentTo: '#6366F1',
    emoji: '🤩',
    badgeText: 'ЗӮР!',
  },
  {
    id: 'stk-laugh-tears',
    kind: 'sticker',
    label: 'Ха-ха!',
    keywords: 'haha lol laugh смех хаха ржу',
    accentFrom: '#FACC15',
    accentTo: '#F97316',
    emoji: '😂',
    badgeText: 'ХА-ХА!',
  },
  {
    id: 'stk-pamir-peak',
    kind: 'sticker',
    label: 'Помир',
    keywords: 'pamir mountains помир горы таджикистан',
    accentFrom: '#0EA5E9',
    accentTo: '#4F46E5',
    emoji: '🏔️',
    badgeText: 'ПОМИР',
  },
  {
    id: 'stk-sleep-moon',
    kind: 'sticker',
    label: 'Шаби хуш',
    keywords: 'good night sleep шаби хуш спокойной ночи луна',
    accentFrom: '#312E81',
    accentTo: '#7C3AED',
    emoji: '🌙',
    badgeText: 'ШАБИ ХУШ',
  },

  // Animated GIF / Motion Reaction Cards
  {
    id: 'gif-party-boom',
    kind: 'gif',
    label: 'Ура!',
    keywords: 'party celebrate congrats ура праздник салют gif',
    accentFrom: '#EC4899',
    accentTo: '#8B5CF6',
    emoji: '🎉',
    badgeText: 'УРА!',
    animationClass: 'animate-bounce',
  },
  {
    id: 'gif-heart-pulse',
    kind: 'gif',
    label: 'Пульс',
    keywords: 'heart love pulse сердце любовь gif',
    accentFrom: '#F43F5E',
    accentTo: '#FB7185',
    emoji: '❤️‍🔥',
    badgeText: '100%',
    animationClass: 'animate-pulse',
  },
  {
    id: 'gif-rocket-go',
    kind: 'gif',
    label: 'Погнали!',
    keywords: 'rocket go fast ракета погнали вперед gif',
    accentFrom: '#06B6D4',
    accentTo: '#6366F1',
    emoji: '🚀',
    badgeText: 'GO!',
    animationClass: 'animate-bounce',
  },
  {
    id: 'gif-fire-mode',
    kind: 'gif',
    label: 'Огонь!',
    keywords: 'fire hot огон огонь жара gif',
    accentFrom: '#F97316',
    accentTo: '#DC2626',
    emoji: '🔥',
    badgeText: 'FIRE',
    animationClass: 'animate-pulse',
  },
  {
    id: 'gif-thumbs-ok',
    kind: 'gif',
    label: 'Принято!',
    keywords: 'ok yes agree thumbs up ок принято да gif',
    accentFrom: '#10B981',
    accentTo: '#06B6D4',
    emoji: '👍',
    badgeText: 'OK!',
    animationClass: 'animate-bounce',
  },
  {
    id: 'gif-coffee-chill',
    kind: 'gif',
    label: 'Перерыв',
    keywords: 'coffee chill break кофе перерыв отдых gif',
    accentFrom: '#B45309',
    accentTo: '#D97706',
    emoji: '☕',
    badgeText: 'CHILL',
    animationClass: 'animate-pulse',
  },
  {
    id: 'gif-mind-blown',
    kind: 'gif',
    label: 'Вау!',
    keywords: 'wow shocked mind blown вау шок gif',
    accentFrom: '#7C3AED',
    accentTo: '#DB2777',
    emoji: '🤯',
    badgeText: 'WOW!',
    animationClass: 'animate-bounce',
  },
  {
    id: 'gif-crown-king',
    kind: 'gif',
    label: 'Легенда',
    keywords: 'king queen crown legend король легенда gif',
    accentFrom: '#EAB308',
    accentTo: '#EA580C',
    emoji: '👑',
    badgeText: 'VIP',
    animationClass: 'animate-pulse',
  },
];

export const STICKER_BY_ID = new Map<string, StickerDefinition>(
  CURATED_STICKERS.map((s) => [s.id, s]),
);

export function getStickerById(id?: string): StickerDefinition | undefined {
  if (!id) return undefined;
  return STICKER_BY_ID.get(id);
}
