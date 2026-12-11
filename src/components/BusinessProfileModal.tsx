import { Briefcase, Clock, MapPin, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchUserBusinessProfile } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { BusinessProfile, UserPublic } from '../types';
import { Avatar } from './Avatar';

interface BusinessProfileModalProps {
  open: boolean;
  userId: string | null;
  t: TranslationDict;
  onClose: () => void;
  onAskAboutItem?: (text: string) => void;
}

export function BusinessProfileModal({
  open,
  userId,
  t,
  onClose,
  onAskAboutItem,
}: BusinessProfileModalProps) {
  const [loading, setLoading] = useState(false);
  const [peer, setPeer] = useState<UserPublic | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);

  useEffect(() => {
    if (!open || !userId) return;
    let active = true;
    setLoading(true);
    fetchUserBusinessProfile(userId)
      .then((res) => {
        if (!active) return;
        setPeer(res.user);
        setProfile(res.businessProfile);
      })
      .catch(() => {
        if (active) setProfile(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, userId]);

  if (!open || !userId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-[var(--tc-border-strong)] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl tc-gradient-soft text-[var(--tc-accent-cyan)] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-[var(--tc-text)] truncate">
              {t.businessViewProfileAction}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeButton}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">...</div>
          ) : !peer || !profile ? (
            <div className="py-12 text-center text-sm text-[var(--tc-text-muted)]">
              {t.discoverEmpty}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={peer.displayName}
                  imageUrl={peer.avatarUrl}
                  color={peer.avatarColor}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-[var(--tc-text)] truncate">
                    {peer.displayName}
                  </div>
                  {profile.category && (
                    <div className="text-xs font-semibold text-[var(--tc-accent-cyan)] mt-0.5">
                      {profile.category}
                    </div>
                  )}
                  {peer.bio && (
                    <div className="text-xs text-[var(--tc-text-muted)] mt-1">{peer.bio}</div>
                  )}
                </div>
              </div>

              {(profile.address || profile.workingHours || profile.greetingMessage) && (
                <div className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-4 space-y-2.5 text-xs">
                  {profile.address && (
                    <div className="flex items-start gap-2 text-[var(--tc-text)]">
                      <MapPin className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
                      <span>{profile.address}</span>
                    </div>
                  )}
                  {profile.workingHours && (
                    <div className="flex items-start gap-2 text-[var(--tc-text)]">
                      <Clock className="w-4 h-4 text-[var(--tc-accent-cyan)] shrink-0 mt-0.5" />
                      <span>{profile.workingHours}</span>
                    </div>
                  )}
                  {profile.greetingMessage && (
                    <div className="pt-2 border-t border-[var(--tc-border)] text-[var(--tc-text-muted)] italic">
                      “{profile.greetingMessage}”
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--tc-text)]">
                  <ShoppingBag className="w-4 h-4 text-[var(--tc-accent-cyan)]" />
                  <span>
                    {t.businessCatalogTitle} ({profile.catalog.length})
                  </span>
                </div>

                {profile.catalog.length === 0 ? (
                  <div className="text-xs text-[var(--tc-text-muted)]">{t.discoverEmpty}</div>
                ) : (
                  <div className="space-y-2.5">
                    {profile.catalog.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3 flex items-start gap-3"
                      >
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-16 h-16 rounded-xl object-cover shrink-0 bg-black/10"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[var(--tc-text)] truncate">
                              {item.title}
                            </span>
                            {item.price && (
                              <span className="text-xs font-bold text-[var(--tc-accent-cyan)] shrink-0">
                                {item.price}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-xs text-[var(--tc-text-muted)]">{item.description}</p>
                          )}
                          {onAskAboutItem && (
                            <button
                              type="button"
                              onClick={() => {
                                onAskAboutItem(
                                  `${item.title}${item.price ? ` (${item.price})` : ''}`,
                                );
                                onClose();
                              }}
                              className="mt-1 min-h-[38px] px-3 rounded-xl tc-gradient-soft border border-[var(--tc-border-strong)] text-xs font-bold text-[var(--tc-accent-cyan)] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{t.businessCatalogOrderAction}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
