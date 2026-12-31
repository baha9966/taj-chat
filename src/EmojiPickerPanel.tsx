import {
  Cat,
  Clock,
  Coffee,
  Film,
  Hand,
  Hash,
  Heart,
  Lightbulb,
  Plane,
  Plus,
  Search,
  Smile,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DigitalEmoji } from './DigitalEmoji';
import { useEffect, useMemo, useRef, useState, type ReactNode, type UIEvent } from 'react';
import {
  EMOJI_CATEGORY_ORDER,
  EMOJI_LIST,
  SKIN_TONE_OPTIONS,
  applyEmojiSkinTone,
  getSavedEmojiSkinTone,
  saveEmojiSkinTone,
  type EmojiCategoryId,
  type EmojiSkinTone,
} from '../utils/emojiHelpers';
import {
  CURATED_STICKERS,
  STICKER_PACK_CATEGORIES,
  type StickerDefinition,
  type StickerPackCategory,
} from '../utils/stickers';
import type { TranslationDict } from '../i18n/translations';
import type { CustomStickerItem } from '../types';
import { StickerGraphic } from './StickerGraphic';

type PickerModeTab = 'emoji' | 'sticker' | 'gif';
const STICKER_PAGE_BATCH = 48;

interface EmojiPickerPanelProps {
  t: TranslationDict;
  recentEmojis: string[];
  onSelectEmoji: (emoji: string) => void;
  onSelectSticker?: (sticker: StickerDefinition) => void;
  customStickers?: CustomStickerItem[];
  onSelectCustomSticker?: (sticker: CustomStickerItem) => void;
  onOpenStickerCreator?: () => void;
  onDeleteCustomSticker?: (stickerId: string) => void;
  initialTab?: PickerModeTab;
  onClose?: () => void;
  className?: string;
}

const CATEGORY_ICONS: Record<EmojiCategoryId, ReactNode> = {
  recent: <Clock className="w-3.5 h-3.5 shrink-0" />,
  digits: <Hash className="w-3.5 h-3.5 shrink-0" />,
  smileys: <Smile className="w-3.5 h-3.5 shrink-0" />,
  gestures: <Hand className="w-3.5 h-3.5 shrink-0" />,
  hearts: <Heart className="w-3.5 h-3.5 shrink-0" />,
  animals: <Cat className="w-3.5 h-3.5 shrink-0" />,
  food: <Coffee className="w-3.5 h-3.5 shrink-0" />,
  travel: <Plane className="w-3.5 h-3.5 shrink-0" />,
  objects: <Lightbulb className="w-3.5 h-3.5 shrink-0" />,
};

export function EmojiPickerPanel({
  t,
  recentEmojis,
  onSelectEmoji,
  onSelectSticker,
  customStickers = [],
  onSelectCustomSticker,
  onOpenStickerCreator,
  onDeleteCustomSticker,
  initialTab = 'emoji',
  onClose,
  className = '',
}: EmojiPickerPanelProps) {
  const [modeTab, setModeTab] = useState<PickerModeTab>(initialTab);
  const [activeCategory, setActiveCategory] = useState<EmojiCategoryId>(() =>
    recentEmojis.length > 0 ? 'recent' : 'smileys',
  );
  const [stickerPack, setStickerPack] = useState<StickerPackCategory>('all');
  const [skinTone, setSkinTone] = useState<EmojiSkinTone>(() => getSavedEmojiSkinTone());
  const [search, setSearch] = useState('');
  const [visibleStickerCount, setVisibleStickerCount] = useState(STICKER_PAGE_BATCH);
  const gridScrollRef = useRef<HTMLDivElement | null>(null);

  const trimmedQuery = search.trim().toLowerCase();

  useEffect(() => {
    setVisibleStickerCount(STICKER_PAGE_BATCH);
    if (gridScrollRef.current) {
      gridScrollRef.current.scrollTop = 0;
    }
  }, [modeTab, stickerPack, trimmedQuery, activeCategory]);

  function handleChangeSkinTone(nextTone: EmojiSkinTone) {
    setSkinTone(nextTone);
    saveEmojiSkinTone(nextTone);
  }

  const displayedEmojis = useMemo(() => {
    if (trimmedQuery) {
      return EMOJI_LIST.filter(
        (item) =>
          item.keywords.toLowerCase().includes(trimmedQuery) ||
          item.emoji.includes(trimmedQuery),
      ).map((item) => applyEmojiSkinTone(item, skinTone));
    }

    if (activeCategory === 'recent') {
      return recentEmojis;
    }

    return EMOJI_LIST.filter((item) => item.category === activeCategory).map((item) =>
      applyEmojiSkinTone(item, skinTone),
    );
  }, [activeCategory, recentEmojis, skinTone, trimmedQuery]);

  const displayedCustomStickers = useMemo(() => {
    if (modeTab !== 'sticker') return [];
    if (!trimmedQuery && stickerPack !== 'all') return [];
    if (!trimmedQuery) return customStickers;
    return customStickers.filter((s) =>
      s.label.toLowerCase().includes(trimmedQuery),
    );
  }, [customStickers, modeTab, stickerPack, trimmedQuery]);

  const displayedStickers = useMemo(() => {
    const kind = modeTab === 'gif' ? 'gif' : 'sticker';
    let pool = CURATED_STICKERS.filter((s) => s.kind === kind);
    if (!trimmedQuery && stickerPack !== 'all') {
      pool = pool.filter((s) => s.pack === stickerPack);
    }
    if (!trimmedQuery) return pool;
    return pool.filter(
      (s) =>
        s.label.toLowerCase().includes(trimmedQuery) ||
        s.keywords.toLowerCase().includes(trimmedQuery),
    );
  }, [modeTab, stickerPack, trimmedQuery]);

  const visibleStickers = useMemo(
    () => displayedStickers.slice(0, visibleStickerCount),
    [displayedStickers, visibleStickerCount],
  );
  const hasMoreStickers = visibleStickers.length < displayedStickers.length;

  function handleGridScroll(e: UIEvent<HTMLDivElement>) {
    if (modeTab === 'emoji' || !hasMoreStickers) return;
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 140) {
      setVisibleStickerCount((prev) => Math.min(displayedStickers.length, prev + STICKER_PAGE_BATCH));
    }
  }

  const availablePacks = useMemo(() => {
    if (modeTab === 'emoji') return [];
    const kind = modeTab === 'gif' ? 'gif' : 'sticker';
    const kindPool = CURATED_STICKERS.filter((s) => s.kind === kind);
    return STICKER_PACK_CATEGORIES.filter(
      (cat) => cat.id === 'all' || kindPool.some((s) => s.pack === cat.id),
    );
  }, [modeTab]);

  return (
    <div
      className={`bg-[var(--tc-surface-elevated)] border border-[var(--tc-border-strong)] rounded-[24px] tc-shadow-card tc-screen-enter overflow-hidden flex flex-col ${className}`}
      role="dialog"
      aria-label={t.emojiButtonLabel}
    >
      {/* Mode Switcher when Stickers/GIFs are enabled (composer mode) */}
      {onSelectSticker && (
        <div className="px-2.5 pt-2.5 pb-1.5 border-b border-[var(--tc-border)] flex items-center gap-1.5 bg-[var(--tc-surface-2)]">
          {(
            [
              { id: 'emoji', label: t.emojiTabLabel, Icon: Smile, count: EMOJI_LIST.length },
              {
                id: 'sticker',
                label: t.stickerTabLabel,
                Icon: Sparkles,
                count: CURATED_STICKERS.filter((s) => s.kind === 'sticker').length + customStickers.length,
              },
              {
                id: 'gif',
                label: t.gifTabLabel,
                Icon: Film,
                count: CURATED_STICKERS.filter((s) => s.kind === 'gif').length,
              },
            ] as const
          ).map(({ id, label, Icon, count }) => {
            const active = modeTab === id;
            return (
              <button
                key={id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setModeTab(id);
                  setStickerPack('all');
                }}
                className={`flex-1 min-h-[38px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer tc-press whitespace-nowrap ${
                  active
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
                <span className={`text-[10px] font-mono-tabular ${active ? 'opacity-85' : 'opacity-60'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search Bar */}
      <div className="p-2.5 border-b border-[var(--tc-border)] flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.emojiSearchPlaceholder}
            className="w-full min-h-[40px] pl-9 pr-8 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs sm:text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer"
              aria-label={t.closeButton}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] shrink-0 cursor-pointer tc-press"
            aria-label={t.closeButton}
            title={t.closeButton}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Tabs + Skin Tone Bar for Emoji mode */}
      {modeTab === 'emoji' && !trimmedQuery && (
        <div className="border-b border-[var(--tc-border)] bg-[var(--tc-surface-2)]">
          <div
            className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto"
            role="tablist"
          >
            {EMOJI_CATEGORY_ORDER.map((catId) => {
              const isActive = activeCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setActiveCategory(catId)}
                  className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer tc-press ${
                    isActive
                      ? 'tc-gradient-bg text-white tc-shadow-glow'
                      : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface)]'
                  }`}
                >
                  {CATEGORY_ICONS[catId]}
                  <span>{t.emojiCategories[catId]}</span>
                </button>
              );
            })}
          </div>

          {activeCategory === 'gestures' && (
            <div className="px-2.5 pb-1.5 flex items-center justify-end gap-1">
              {SKIN_TONE_OPTIONS.map((opt) => {
                const selected = skinTone === opt.tone;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleChangeSkinTone(opt.tone)}
                    aria-label={opt.label}
                    title={opt.label}
                    className={`min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center transition-all cursor-pointer tc-press ${
                      selected
                        ? 'bg-[var(--tc-surface)] ring-2 ring-[var(--tc-accent-cyan)] shadow-xs scale-105'
                        : 'opacity-70 hover:opacity-100 hover:bg-[var(--tc-surface)]'
                    }`}
                  >
                    <DigitalEmoji emoji={opt.preview} size={18} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Pack & Language Filter Bar for Sticker / GIF mode */}
      {modeTab !== 'emoji' && !trimmedQuery && availablePacks.length > 1 && (
        <div className="flex items-center gap-1 px-2 py-1.5 border-b border-[var(--tc-border)] bg-[var(--tc-surface-2)] overflow-x-auto">
          {availablePacks.map((pack) => {
            const active = stickerPack === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setStickerPack(pack.id)}
                className={`min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer tc-press ${
                  active
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface)]'
                }`}
              >
                {pack.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Grid */}
      <div
        ref={gridScrollRef}
        onScroll={handleGridScroll}
        className="h-64 sm:h-72 overflow-y-auto p-2"
      >
        {modeTab === 'emoji' ? (
          displayedEmojis.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center px-4">
              <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                {trimmedQuery ? t.emojiNoResults : t.emojiRecentEmpty}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
              {displayedEmojis.map((emoji) => (
                <button
                  key={`${trimmedQuery ? 's' : activeCategory}-${emoji}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSelectEmoji(emoji)}
                  className="min-h-[44px] rounded-xl text-[24px] leading-none flex items-center justify-center hover:bg-[var(--tc-accent-cyan-soft)] hover:scale-110 transition-transform tc-press cursor-pointer select-none"
                  aria-label={emoji}
                >
                  <DigitalEmoji emoji={emoji} size={28} />
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-3 p-1">
            {modeTab === 'sticker' && (onOpenStickerCreator || displayedCustomStickers.length > 0) && (
              <div className="space-y-1.5">
                {displayedCustomStickers.length > 0 && (
                  <div className="px-1 text-[11px] font-bold text-[var(--tc-text-muted)]">
                    {t.myStickersSection}
                  </div>
                )}
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {onOpenStickerCreator && !trimmedQuery && stickerPack === 'all' && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={onOpenStickerCreator}
                      className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl border-2 border-dashed border-[var(--tc-border-strong)] hover:border-[var(--tc-accent-cyan)] hover:bg-[var(--tc-accent-cyan)]/10 text-[var(--tc-accent-cyan)] min-h-[104px] transition-colors cursor-pointer tc-press"
                      aria-label={t.createStickerButton}
                      title={t.createStickerButton}
                    >
                      <span className="w-10 h-10 rounded-2xl tc-gradient-bg text-white flex items-center justify-center tc-shadow-glow">
                        <Plus className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-bold text-[var(--tc-text)] text-center leading-tight">
                        {t.createStickerButton}
                      </span>
                    </button>
                  )}

                  {displayedCustomStickers.map((cstk) => (
                    <div
                      key={cstk.id}
                      className="relative group/stk flex flex-col items-center gap-1 p-1.5 rounded-2xl hover:bg-[var(--tc-surface-2)] transition-colors"
                    >
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onSelectCustomSticker?.(cstk)}
                        className="w-full flex flex-col items-center gap-1 cursor-pointer tc-press"
                        aria-label={cstk.label}
                        title={cstk.label}
                      >
                        <StickerGraphic
                          mediaUrl={cstk.imageUrl}
                          mediaMime={cstk.mediaMime}
                          shape={cstk.shape}
                          fallbackText={cstk.label}
                          size="md"
                        />
                        <span className="text-[11px] font-semibold text-[var(--tc-text-muted)] truncate max-w-full">
                          {cstk.label}
                        </span>
                      </button>

                      {onDeleteCustomSticker && (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomSticker(cstk.id);
                          }}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[var(--tc-surface-elevated)]/95 border border-[var(--tc-border)] text-rose-500 opacity-100 sm:opacity-0 sm:group-hover/stk:opacity-100 flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                          aria-label={t.deleteCustomStickerLabel}
                          title={t.deleteCustomStickerLabel}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {displayedStickers.length === 0 && displayedCustomStickers.length === 0 ? (
              <div className="py-10 flex items-center justify-center text-center px-4">
                <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                  {t.emojiNoResults}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {visibleStickers.map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSelectSticker?.(stk)}
                      className="flex flex-col items-center gap-1 p-1.5 rounded-2xl hover:bg-[var(--tc-surface-2)] hover:scale-[1.03] transition-transform cursor-pointer tc-press"
                      aria-label={stk.label}
                      title={stk.label}
                    >
                      <StickerGraphic sticker={stk} size="md" />
                      <span className="text-[11px] font-semibold text-[var(--tc-text-muted)] truncate max-w-full">
                        {stk.label}
                      </span>
                    </button>
                  ))}
                </div>

                {hasMoreStickers && (
                  <div className="pt-1 flex justify-center">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() =>
                        setVisibleStickerCount((prev) =>
                          Math.min(displayedStickers.length, prev + STICKER_PAGE_BATCH),
                        )
                      }
                      className="min-h-[36px] px-4 rounded-xl bg-[var(--tc-surface-2)] hover:bg-[var(--tc-accent-cyan-soft)] text-xs font-bold text-[var(--tc-accent-cyan)] transition-colors cursor-pointer tc-press"
                    >
                      + {displayedStickers.length - visibleStickers.length}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
