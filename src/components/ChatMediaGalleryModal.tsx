import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Mic,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import type { Language, MessageItem } from '../types';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';

interface ChatMediaGalleryModalProps {
  open: boolean;
  messages: MessageItem[];
  lang: Language;
  t: TranslationDict;
  onClose: () => void;
  onOpenLightbox: (url: string, fileName?: string) => void;
}

type GalleryTab = 'visual' | 'voice' | 'files' | 'links';

const URL_EXTRACT_REGEX = /https?:\/\/[^\s<>"')]+/gi;

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ChatMediaGalleryModal({
  open,
  messages,
  lang,
  t,
  onClose,
  onOpenLightbox,
}: ChatMediaGalleryModalProps) {
  const [tab, setTab] = useState<GalleryTab>('visual');

  const visualItems = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            (m.type === 'image' && m.mediaUrl) ||
            (m.type === 'video_note' && m.mediaUrl) ||
            (m.type === 'file' && m.mediaUrl && m.mediaMime?.startsWith('video/')),
        )
        .slice()
        .reverse(),
    [messages],
  );

  const voiceItems = useMemo(
    () => messages.filter((m) => m.type === 'voice' && m.mediaUrl).slice().reverse(),
    [messages],
  );

  const fileItems = useMemo(
    () =>
      messages
        .filter(
          (m) => m.type === 'file' && m.mediaUrl && !m.mediaMime?.startsWith('video/'),
        )
        .slice()
        .reverse(),
    [messages],
  );

  const linkItems = useMemo(() => {
    const list: Array<{ id: string; url: string; createdAt: string; snippet: string }> = [];
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (!m.text) continue;
      const matches = m.text.match(URL_EXTRACT_REGEX);
      if (!matches) continue;
      for (const rawUrl of matches) {
        if (!isSafeHttpUrl(rawUrl)) continue;
        list.push({
          id: `${m.id}-${list.length}`,
          url: rawUrl,
          createdAt: m.createdAt,
          snippet: m.text.slice(0, 120),
        });
      }
    }
    return list;
  }, [messages]);

  if (!open) return null;

  const locale = lang === 'tj' ? 'tg-TJ' : lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'ru-RU';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.sharedMediaTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <h2 className="text-base font-extrabold text-[var(--tc-text)]">{t.sharedMediaTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 pt-3 pb-2 border-b border-[var(--tc-border)]">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
            {(
              [
                { id: 'visual', label: t.mediaTabVisual, count: visualItems.length, Icon: ImageIcon },
                { id: 'voice', label: t.mediaTabVoice, count: voiceItems.length, Icon: Mic },
                { id: 'files', label: t.mediaTabFiles, count: fileItems.length, Icon: FileText },
                { id: 'links', label: t.mediaTabLinks, count: linkItems.length, Icon: Link2 },
              ] as const
            ).map(({ id, label, count, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer tc-press ${
                    active
                      ? 'tc-gradient-bg text-white tc-shadow-glow'
                      : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                  <span className="text-[10px] opacity-80 font-mono-tabular">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'visual' &&
            (visualItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">
                {t.mediaTabEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {visualItems.map((m) =>
                  m.type === 'image' ? (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenLightbox(m.mediaUrl!, m.fileName);
                      }}
                      className="aspect-square rounded-2xl overflow-hidden bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:opacity-90 cursor-pointer tc-press"
                    >
                      <img
                        src={m.mediaUrl}
                        alt={m.fileName || t.photoMessage}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : m.type === 'video_note' ? (
                    <div
                      key={m.id}
                      className="aspect-square rounded-full overflow-hidden bg-black border-2 border-[var(--tc-border-strong)] p-0.5"
                    >
                      <video
                        src={m.mediaUrl}
                        controls
                        preload="metadata"
                        playsInline
                        className="w-full h-full object-cover rounded-full"
                      />
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className="aspect-square rounded-2xl overflow-hidden bg-black border border-[var(--tc-border)]"
                    >
                      <video
                        src={m.mediaUrl}
                        controls
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ),
                )}
              </div>
            ))}

          {tab === 'voice' &&
            (voiceItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">
                {t.mediaTabEmpty}
              </div>
            ) : (
              <div className="space-y-2.5">
                {voiceItems.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] p-3 space-y-1.5"
                  >
                    <VoiceMessagePlayer
                      src={m.mediaUrl!}
                      durationSec={m.durationSec}
                      isOwn={false}
                    />
                    <div className="text-[11px] text-[var(--tc-text-muted)]">
                      {t.voiceMessage} · {new Date(m.createdAt).toLocaleString(locale)}
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {tab === 'files' &&
            (fileItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">
                {t.mediaTabEmpty}
              </div>
            ) : (
              <div className="space-y-2">
                {fileItems.map((m) => {
                  const safeHref =
                    m.mediaUrl && /^\/api\/media\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(m.mediaUrl)
                      ? `${m.mediaUrl}?download=1`
                      : '#';
                  return (
                  <a
                    key={m.id}
                    href={safeHref}
                    download={m.fileName || 'file'}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] px-3.5 py-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--tc-text)] truncate">
                          {m.fileName || t.fileMessageLabel}
                        </div>
                        <div className="text-[11px] text-[var(--tc-text-muted)]">
                          {new Date(m.createdAt).toLocaleDateString(locale)}
                          {m.fileSize ? ` · ${Math.max(1, Math.round(m.fileSize / 1024))} KB` : ''}
                        </div>
                      </div>
                    </div>
                    <Download className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0" />
                  </a>
                  );
                })}
              </div>
            ))}

          {tab === 'links' &&
            (linkItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">
                {t.mediaTabEmpty}
              </div>
            ) : (
              <div className="space-y-2">
                {linkItems.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] px-3.5 py-3 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[var(--tc-accent-cyan)] truncate">
                        {item.url}
                      </div>
                      <div className="text-[11px] text-[var(--tc-text-muted)] truncate mt-0.5">
                        {item.snippet}
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[var(--tc-text-muted)] shrink-0" />
                  </a>
                ))}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
