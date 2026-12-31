import { ChevronLeft, ChevronRight, Eye, Film, Image as ImageIcon, Plus, Trash2, Type, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createStory, deleteStory, uploadRawMediaFile, viewStory } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { SelfUser, StoryItem } from '../types';
import { Avatar } from './Avatar';

interface StoriesStripProps {
  stories: StoryItem[];
  currentUser: SelfUser;
  t: TranslationDict;
  composerOpen?: boolean;
  onComposerOpenChange?: (open: boolean) => void;
  onStoryCreated: (story: StoryItem) => void;
  onStoryDeleted: (storyId: string) => void;
  onStoryViewed: (storyId: string, viewerId: string) => void;
}

const STORY_BG_COLORS = ['#0F766E', '#0284C7', '#059669', '#D97706', '#E11D48', '#334155'];

function formatStoryAge(iso: string, t: TranslationDict): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000));
  if (diffMin < 1) return t.storyJustNow;
  if (diffMin < 60) return `${diffMin} ${t.minShort}`;
  const hrs = Math.floor(diffMin / 60);
  return `${hrs}h`;
}

export function StoriesStrip({
  stories,
  currentUser,
  t,
  composerOpen: controlledComposerOpen,
  onComposerOpenChange,
  onStoryCreated,
  onStoryDeleted,
  onStoryViewed,
}: StoriesStripProps) {
  const [internalComposerOpen, setInternalComposerOpen] = useState(false);
  const composerOpen =
    controlledComposerOpen !== undefined ? controlledComposerOpen : internalComposerOpen;
  const setComposerOpen = (open: boolean) => {
    if (onComposerOpenChange) {
      onComposerOpenChange(open);
    } else {
      setInternalComposerOpen(open);
    }
  };
  const [storyMode, setStoryMode] = useState<'text' | 'image' | 'video'>('text');
  const [storyText, setStoryText] = useState('');
  const [storyBgColor, setStoryBgColor] = useState(STORY_BG_COLORS[0]);
  const [storyImageFile, setStoryImageFile] = useState<File | null>(null);
  const [storyImagePreview, setStoryImagePreview] = useState('');
  const [publishing, setPublishing] = useState(false);

  const [viewerUserId, setViewerUserId] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Group stories by userId
  const userGroups = useMemo(() => {
    const map = new Map<string, StoryItem[]>();
    for (const s of stories) {
      const list = map.get(s.userId) || [];
      list.push(s);
      map.set(s.userId, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    }
    const entries = Array.from(map.entries()).sort((a, b) => {
      if (a[0] === currentUser.id) return -1;
      if (b[0] === currentUser.id) return 1;
      const aLast = Date.parse(a[1][a[1].length - 1].createdAt);
      const bLast = Date.parse(b[1][b[1].length - 1].createdAt);
      return bLast - aLast;
    });
    return entries.map(([uid, items]) => ({
      userId: uid,
      author: items[0].author,
      items,
      hasUnseen: uid !== currentUser.id && items.some((st) => !st.viewerIds.includes(currentUser.id)),
    }));
  }, [stories, currentUser.id]);

  const ownStories = useMemo(
    () => userGroups.find((g) => g.userId === currentUser.id)?.items || [],
    [userGroups, currentUser.id],
  );
  const otherGroups = useMemo(
    () => userGroups.filter((g) => g.userId !== currentUser.id),
    [userGroups, currentUser.id],
  );

  const activeGroup = viewerUserId ? userGroups.find((g) => g.userId === viewerUserId) : undefined;
  const activeStory = activeGroup ? activeGroup.items[viewerIndex] : undefined;

  useEffect(() => {
    if (activeStory && activeStory.userId !== currentUser.id && !activeStory.viewerIds.includes(currentUser.id)) {
      onStoryViewed(activeStory.id, currentUser.id);
      void viewStory(activeStory.id).catch(() => {});
    }
  }, [activeStory?.id, activeStory?.userId, currentUser.id, onStoryViewed]);

  useEffect(() => {
    if (!storyImagePreview) return;
    return () => {
      URL.revokeObjectURL(storyImagePreview);
    };
  }, [storyImagePreview]);

  function openViewer(userId: string) {
    setViewerUserId(userId);
    setViewerIndex(0);
  }

  function handleNextStory() {
    if (!activeGroup) {
      setViewerUserId(null);
      return;
    }
    if (viewerIndex + 1 < activeGroup.items.length) {
      setViewerIndex((prev) => prev + 1);
      return;
    }
    const currentIdx = userGroups.findIndex((g) => g.userId === activeGroup.userId);
    if (currentIdx !== -1 && currentIdx + 1 < userGroups.length) {
      setViewerUserId(userGroups[currentIdx + 1].userId);
      setViewerIndex(0);
    } else {
      setViewerUserId(null);
    }
  }

  function handlePrevStory() {
    if (!activeGroup) return;
    if (viewerIndex > 0) {
      setViewerIndex((prev) => prev - 1);
      return;
    }
    const currentIdx = userGroups.findIndex((g) => g.userId === activeGroup.userId);
    if (currentIdx > 0) {
      const prevGroup = userGroups[currentIdx - 1];
      setViewerUserId(prevGroup.userId);
      setViewerIndex(Math.max(0, prevGroup.items.length - 1));
    }
  }

  function handleFilePick(e: ChangeEvent<HTMLInputElement>, pickedMode: 'image' | 'video') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStoryImageFile(file);
    setStoryImagePreview(URL.createObjectURL(file));
    setStoryMode(pickedMode);
  }

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    if (publishing) return;
    if (storyMode === 'text' && !storyText.trim()) return;
    if ((storyMode === 'image' || storyMode === 'video') && !storyImageFile) return;

    setPublishing(true);
    try {
      let mediaUrl: string | undefined;
      let mediaMime: string | undefined;
      if ((storyMode === 'image' || storyMode === 'video') && storyImageFile) {
        const uploaded = await uploadRawMediaFile(storyImageFile);
        mediaUrl = uploaded.url;
        mediaMime = uploaded.mime;
      }
      const res = await createStory({
        type: storyMode,
        text: storyText.trim(),
        mediaUrl,
        mediaMime,
        bgColor: storyBgColor,
      });
      onStoryCreated(res.story);
      setStoryText('');
      setStoryImageFile(null);
      setStoryImagePreview('');
      setComposerOpen(false);
    } finally {
      setPublishing(false);
    }
  }

  async function handleDeleteCurrentStory() {
    if (!activeStory || activeStory.userId !== currentUser.id) return;
    const idToDelete = activeStory.id;
    await deleteStory(idToDelete);
    onStoryDeleted(idToDelete);
    if (activeGroup && activeGroup.items.length <= 1) {
      setViewerUserId(null);
    } else {
      setViewerIndex((prev) => Math.max(0, prev - 1));
    }
  }

  const showStrip = ownStories.length > 0 || otherGroups.length > 0;

  return (
    <>
      {showStrip && (
        <div className="px-2.5 py-1.5 border-b border-[var(--tc-border)] flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          {/* Own Story Slot (shown only when user has active stories) */}
          {ownStories.length > 0 && (
            <div className="flex flex-col items-center gap-0.5 shrink-0 w-12">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => openViewer(currentUser.id)}
                  className="p-0.5 rounded-[15px] cursor-pointer tc-press tc-gradient-bg"
                  aria-label={t.myStoryLabel}
                >
                  <div className="p-0.5 rounded-[13px] bg-[var(--tc-surface)]">
                    <Avatar
                      name={currentUser.displayName}
                      imageUrl={currentUser.avatarUrl}
                      color={currentUser.avatarColor}
                      size="sm"
                    />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full tc-gradient-bg text-white border-[1.5px] border-[var(--tc-surface)] flex items-center justify-center cursor-pointer"
                  aria-label={t.addStoryButton}
                  title={t.addStoryButton}
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
              <span className="text-[10px] font-medium text-[var(--tc-text-muted)] truncate w-full text-center">
                {t.myStoryLabel}
              </span>
            </div>
          )}

          {/* Contacts / Peers Stories */}
          {otherGroups.map((group) => {
            const name = group.author?.displayName || 'User';
            return (
              <button
                key={group.userId}
                type="button"
                onClick={() => openViewer(group.userId)}
                className="flex flex-col items-center gap-0.5 shrink-0 w-12 cursor-pointer tc-press"
              >
                <div
                  className={`p-0.5 rounded-[15px] ${
                    group.hasUnseen ? 'tc-gradient-bg' : 'bg-[var(--tc-border-strong)]'
                  }`}
                >
                  <div className="p-0.5 rounded-[13px] bg-[var(--tc-surface)]">
                    <Avatar
                      name={name}
                      imageUrl={group.author?.avatarUrl}
                      color={group.author?.avatarColor}
                      size="sm"
                    />
                  </div>
                </div>
                <span className="text-[10px] font-medium text-[var(--tc-text)] truncate w-full text-center">
                  {name}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Add Story Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.storiesTitle}
        >
          <div className="w-full max-w-md rounded-[26px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--tc-text)]">{t.myStoryLabel}</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
                aria-label={t.closeButton}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
              <button
                type="button"
                onClick={() => setStoryMode('text')}
                className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  storyMode === 'text'
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)]'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>{t.storyTextTab}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (storyMode !== 'image') {
                    setStoryImageFile(null);
                    setStoryImagePreview('');
                  }
                  setStoryMode('image');
                  fileInputRef.current?.click();
                }}
                className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  storyMode === 'image'
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{t.storyPhotoTab}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (storyMode !== 'video') {
                    setStoryImageFile(null);
                    setStoryImagePreview('');
                  }
                  setStoryMode('video');
                  videoInputRef.current?.click();
                }}
                className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  storyMode === 'video'
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)]'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>{t.storyVideoTab}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => handleFilePick(e, 'image')}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => handleFilePick(e, 'video')}
                className="hidden"
              />
            </div>

            <form onSubmit={handlePublish} className="space-y-4">
              {storyMode === 'text' ? (
                <>
                  <div
                    style={{ backgroundColor: storyBgColor }}
                    className="rounded-2xl p-5 min-h-[180px] flex items-center justify-center shadow-inner"
                  >
                    <textarea
                      rows={4}
                      maxLength={500}
                      value={storyText}
                      onChange={(e) => setStoryText(e.target.value)}
                      placeholder={t.storyTextPlaceholder}
                      className="w-full bg-transparent text-white placeholder:text-white/65 text-center text-base font-semibold focus:outline-none resize-none"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-2.5">
                    {STORY_BG_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setStoryBgColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                          storyBgColor === hex ? 'scale-125 ring-2 ring-white shadow-md' : 'opacity-80'
                        }`}
                        aria-label={hex}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  {storyImagePreview ? (
                    <div className="relative rounded-2xl overflow-hidden bg-black max-h-64 flex items-center justify-center">
                      {storyMode === 'video' ? (
                        <video
                          src={storyImagePreview}
                          autoPlay
                          playsInline
                          loop
                          muted
                          controls
                          className="max-h-64 object-contain"
                        />
                      ) : (
                        <img src={storyImagePreview} alt="" className="max-h-64 object-contain" />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          (storyMode === 'video' ? videoInputRef : fileInputRef).current?.click()
                        }
                        className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-black/70 text-white text-xs font-semibold cursor-pointer"
                      >
                        {t.changePhoto}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        (storyMode === 'video' ? videoInputRef : fileInputRef).current?.click()
                      }
                      className="w-full min-h-[140px] rounded-2xl border-2 border-dashed border-[var(--tc-border-strong)] flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[var(--tc-text-muted)] cursor-pointer hover:bg-[var(--tc-surface-2)] px-4 text-center"
                    >
                      {storyMode === 'video' ? (
                        <>
                          <Film className="w-6 h-6" />
                          <span>{t.storyVideoHint}</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-6 h-6" />
                          <span>{t.sendPhoto}</span>
                        </>
                      )}
                    </button>
                  )}
                  <input
                    type="text"
                    maxLength={240}
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    placeholder={t.photoCaptionPlaceholder}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={
                  publishing ||
                  (storyMode === 'text' && !storyText.trim()) ||
                  ((storyMode === 'image' || storyMode === 'video') && !storyImageFile)
                }
                className="w-full min-h-[46px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold disabled:opacity-50 cursor-pointer tc-press"
              >
                {publishing ? '...' : t.storyPublishButton}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Story Viewer */}
      {activeStory && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md h-[82vh] max-h-[720px] rounded-[28px] overflow-hidden bg-[#14121D] border border-white/15 flex flex-col shadow-2xl">
            {/* Progress bars */}
            <div className="absolute top-3 left-3 right-3 z-20 flex gap-1.5">
              {activeGroup.items.map((st, idx) => (
                <div key={st.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-white transition-all ${
                      idx <= viewerIndex ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              ))}
            </div>

            {/* Header */}
            <div className="relative z-20 pt-7 px-4 pb-3 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar
                  name={activeGroup.author?.displayName || currentUser.displayName}
                  imageUrl={activeGroup.author?.avatarUrl || currentUser.avatarUrl}
                  color={activeGroup.author?.avatarColor || currentUser.avatarColor}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {activeGroup.userId === currentUser.id
                      ? t.myStoryLabel
                      : activeGroup.author?.displayName || 'User'}
                  </div>
                  <div className="text-[11px] text-white/70">
                    {formatStoryAge(activeStory.createdAt, t)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {activeStory.userId === currentUser.id && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteCurrentStory()}
                    className="min-w-[40px] min-h-[40px] rounded-full bg-white/10 hover:bg-red-500/40 text-white flex items-center justify-center cursor-pointer"
                    aria-label={t.deleteStoryAction}
                    title={t.deleteStoryAction}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewerUserId(null)}
                  className="min-w-[40px] min-h-[40px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                  aria-label={t.closeButton}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div
              style={
                activeStory.type === 'text'
                  ? { backgroundColor: activeStory.bgColor || '#0F766E' }
                  : undefined
              }
              className="flex-1 relative flex items-center justify-center p-6 overflow-hidden"
            >
              {activeStory.type === 'video' && activeStory.mediaUrl ? (
                <>
                  <video
                    src={activeStory.mediaUrl}
                    autoPlay
                    playsInline
                    loop
                    controls
                    className="max-w-full max-h-full rounded-xl"
                  />
                  {activeStory.text && (
                    <div className="absolute bottom-14 left-4 right-4 rounded-2xl bg-black/65 px-4 py-2.5 text-sm text-white text-center backdrop-blur-sm pointer-events-none">
                      {activeStory.text}
                    </div>
                  )}
                </>
              ) : activeStory.type === 'image' && activeStory.mediaUrl ? (
                <>
                  <img
                    src={activeStory.mediaUrl}
                    alt=""
                    className="max-w-full max-h-full object-contain rounded-xl"
                  />
                  {activeStory.text && (
                    <div className="absolute bottom-14 left-4 right-4 rounded-2xl bg-black/65 px-4 py-2.5 text-sm text-white text-center backdrop-blur-sm">
                      {activeStory.text}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xl font-bold text-white text-center leading-relaxed break-words max-w-full">
                  {activeStory.text}
                </p>
              )}

              <button
                type="button"
                onClick={handlePrevStory}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                aria-label="Previous"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNextStory}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {activeStory.userId === currentUser.id && (
              <div className="px-4 py-3 bg-black/60 text-xs text-white/80 flex items-center justify-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {t.storyViewedBy} {activeStory.viewerIds.length}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
