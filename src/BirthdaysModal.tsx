import { Cake, Calendar, Check, Gift, PartyPopper, Plus, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError, updateMyProfile } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { Language, SelfUser, UserPublic } from '../types';
import {
  buildBirthdayEntries,
  formatBirthdayDisplay,
  getDaysUntilBirthday,
  type BirthdayEntry,
} from '../utils/birthdays';
import { Avatar } from './Avatar';

interface BirthdaysModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: SelfUser;
  contacts: UserPublic[];
  lang: Language;
  t: TranslationDict;
  localBirthdays: Record<string, string>;
  onSaveLocalBirthday: (userId: string, date: string) => void;
  onRemoveLocalBirthday: (userId: string) => void;
  onMyBirthdayUpdated: (user: SelfUser) => void;
  onCongratulate: (user: UserPublic, text: string, includeSticker: boolean) => Promise<void>;
  initialTargetUser?: UserPublic | null;
}

export function BirthdaysModal({
  open,
  onClose,
  currentUser,
  contacts,
  lang,
  t,
  localBirthdays,
  onSaveLocalBirthday,
  onRemoveLocalBirthday,
  onMyBirthdayUpdated,
  onCongratulate,
  initialTargetUser = null,
}: BirthdaysModalProps) {
  const [myBirthdayInput, setMyBirthdayInput] = useState(currentUser.birthday || '');
  const [savingMine, setSavingMine] = useState(false);
  const [mySavedNotice, setMySavedNotice] = useState(false);
  const [myError, setMyError] = useState('');

  const [addContactId, setAddContactId] = useState('');
  const [addDate, setAddDate] = useState('');

  const [composeTarget, setComposeTarget] = useState<UserPublic | null>(null);
  const [wishText, setWishText] = useState('');
  const [includeSticker, setIncludeSticker] = useState(true);
  const [sendingWish, setSendingWish] = useState(false);
  const [sentNotice, setSentNotice] = useState('');

  useEffect(() => {
    setMyBirthdayInput(currentUser.birthday || '');
  }, [currentUser.birthday, open]);

  useEffect(() => {
    if (!open) {
      setComposeTarget(null);
      setSentNotice('');
      setMyError('');
    } else if (initialTargetUser) {
      const firstName = (initialTargetUser.displayName || initialTargetUser.username).trim();
      setComposeTarget(initialTargetUser);
      setWishText(t.birthdaysTemplate1.replace('{name}', firstName));
      setIncludeSticker(true);
      setSentNotice('');
    }
  }, [open, initialTargetUser, t.birthdaysTemplate1]);

  const entries = useMemo(
    () => buildBirthdayEntries(contacts, localBirthdays),
    [contacts, localBirthdays],
  );

  const todayEntries = useMemo(() => entries.filter((e) => e.daysUntil === 0), [entries]);
  const upcomingEntries = useMemo(
    () => entries.filter((e) => e.daysUntil > 0 && e.daysUntil <= 30),
    [entries],
  );
  const laterEntries = useMemo(() => entries.filter((e) => e.daysUntil > 30), [entries]);

  const contactsWithoutServerBirthday = useMemo(
    () => contacts.filter((c) => !c.birthday),
    [contacts],
  );

  const isMyBirthdayToday = useMemo(() => {
    if (!currentUser.birthday) return false;
    return getDaysUntilBirthday(currentUser.birthday) === 0;
  }, [currentUser.birthday]);

  if (!open) return null;

  async function handleSaveMyBirthday(e: FormEvent) {
    e.preventDefault();
    setSavingMine(true);
    setMyError('');
    setMySavedNotice(false);
    try {
      const res = await updateMyProfile({ birthday: myBirthdayInput.trim() });
      onMyBirthdayUpdated(res.user);
      setMySavedNotice(true);
      setTimeout(() => setMySavedNotice(false), 2200);
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = (t.errors as Record<string, string>)[err.code];
        setMyError(mapped || t.errors.GENERIC);
      } else {
        setMyError(t.errors.NETWORK_ERROR);
      }
    } finally {
      setSavingMine(false);
    }
  }

  function openComposeFor(user: UserPublic) {
    const firstName = (user.displayName || user.username).trim();
    setComposeTarget(user);
    setWishText(t.birthdaysTemplate1.replace('{name}', firstName));
    setIncludeSticker(true);
    setSentNotice('');
  }

  function handleSaveLocal(e: FormEvent) {
    e.preventDefault();
    if (!addContactId || !addDate) return;
    onSaveLocalBirthday(addContactId, addDate);
    setAddContactId('');
    setAddDate('');
  }

  async function handleSendGreeting(e: FormEvent) {
    e.preventDefault();
    if (!composeTarget || sendingWish) return;
    const cleanText = wishText.trim();
    if (!cleanText && !includeSticker) return;
    setSendingWish(true);
    try {
      await onCongratulate(composeTarget, cleanText, includeSticker);
      setSentNotice(t.birthdaysGreetingSentNotice);
      setComposeTarget(null);
      setTimeout(() => {
        setSentNotice('');
      }, 2400);
    } finally {
      setSendingWish(false);
    }
  }

  const maxDateToday = new Date().toISOString().slice(0, 10);

  function renderEntryRow(entry: BirthdayEntry, highlightToday = false) {
    const isToday = entry.daysUntil === 0;
    const isTomorrow = entry.daysUntil === 1;
    const whenText = isToday
      ? t.birthdaysTodayBadge
      : isTomorrow
        ? t.birthdaysTomorrowBadge
        : t.birthdaysInDays.replace('{days}', String(entry.daysUntil));
    const ageLabel =
      entry.turningAge !== null
        ? t.birthdaysTurnsAge.replace('{age}', String(entry.turningAge))
        : '';

    return (
      <div
        key={entry.user.id}
        className={`rounded-2xl p-3 flex items-center gap-3 border ${
          highlightToday
            ? 'tc-gradient-soft border-[var(--tc-border-strong)]'
            : 'bg-[var(--tc-surface)] border-[var(--tc-border)]'
        }`}
      >
        <Avatar
          name={entry.user.displayName}
          imageUrl={entry.user.avatarUrl}
          color={entry.user.avatarColor}
          size="md"
          isOnline={Boolean(entry.user.isOnline)}
        />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-[var(--tc-text)] truncate">
            {entry.user.displayName}
          </div>
          <div className="text-xs text-[var(--tc-text-muted)] truncate">
            {formatBirthdayDisplay(entry.birthday, lang)}
            {ageLabel ? ` · ${ageLabel}` : ''}
            {` · ${whenText}`}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {entry.isLocalOverride && (
            <button
              type="button"
              onClick={() => onRemoveLocalBirthday(entry.user.id)}
              aria-label={t.birthdaysRemoveLocalAction}
              title={t.birthdaysRemoveLocalAction}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] hover:text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openComposeFor(entry.user)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer tc-press ${
              isToday
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : 'bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-[var(--tc-accent-cyan)] hover:border-[var(--tc-accent-cyan)]'
            }`}
          >
            <Gift className="w-3.5 h-3.5 shrink-0" />
            <span>{t.birthdaysCongratulateAction}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl tc-gradient-bg text-white flex items-center justify-center shrink-0">
              <Cake className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[var(--tc-text)] truncate">
                {t.birthdaysTitle}
              </h2>
              <p className="text-xs text-[var(--tc-text-muted)] truncate">{t.birthdaysSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeButton}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sentNotice && (
          <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{sentNotice}</span>
          </div>
        )}

        {isMyBirthdayToday && (
          <div className="rounded-2xl tc-gradient-bg p-3.5 text-white flex items-center gap-3 tc-shadow-glow">
            <PartyPopper className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold leading-relaxed">{t.birthdaysHappyOwnBanner}</p>
          </div>
        )}

        {/* Composer panel when congratulating a contact */}
        {composeTarget ? (
          <form
            onSubmit={handleSendGreeting}
            className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar
                  name={composeTarget.displayName}
                  imageUrl={composeTarget.avatarUrl}
                  color={composeTarget.avatarColor}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--tc-text)] truncate">
                    {t.birthdaysComposeTitle}
                  </div>
                  <div className="text-[11px] text-[var(--tc-accent-cyan)] truncate">
                    {composeTarget.displayName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setComposeTarget(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface)] cursor-pointer"
                aria-label={t.closeButton}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
                {t.birthdaysTemplateLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[t.birthdaysTemplate1, t.birthdaysTemplate2, t.birthdaysTemplate3].map(
                  (tpl, idx) => {
                    const filled = tpl.replace(
                      '{name}',
                      (composeTarget.displayName || composeTarget.username).trim(),
                    );
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setWishText(filled)}
                        className={`min-h-[34px] px-2 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer tc-press ${
                          wishText === filled
                            ? 'tc-gradient-bg text-white border-transparent'
                            : 'bg-[var(--tc-surface)] border-[var(--tc-border)] text-[var(--tc-text)]'
                        }`}
                      >
                        #{idx + 1}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            <textarea
              rows={3}
              value={wishText}
              onChange={(e) => setWishText(e.target.value)}
              placeholder={t.birthdaysCustomPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] resize-none"
            />

            <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--tc-text)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSticker}
                onChange={(e) => setIncludeSticker(e.target.checked)}
                className="w-4 h-4 accent-[var(--tc-accent-cyan)] rounded"
              />
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{t.birthdaysIncludeStickerLabel}</span>
            </label>

            <button
              type="submit"
              disabled={sendingWish || (!wishText.trim() && !includeSticker)}
              className="w-full min-h-[44px] rounded-2xl tc-gradient-bg tc-shadow-glow text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{sendingWish ? '...' : t.birthdaysSendGreetingButton}</span>
            </button>
          </form>
        ) : (
          <>
            {/* Today's Birthdays */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--tc-accent-cyan)] flex items-center gap-1.5">
                <PartyPopper className="w-3.5 h-3.5" />
                <span>{t.birthdaysTodaySection}</span>
              </div>
              {todayEntries.length === 0 ? (
                <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-3 text-xs text-[var(--tc-text-muted)]">
                  {t.birthdaysEmptyToday}
                </div>
              ) : (
                <div className="space-y-2">
                  {todayEntries.map((entry) => renderEntryRow(entry, true))}
                </div>
              )}
            </div>

            {/* Upcoming Birthdays (Next 30 Days) */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--tc-text-muted)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{t.birthdaysUpcomingSection}</span>
              </div>
              {upcomingEntries.length === 0 ? (
                <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-3 text-xs text-[var(--tc-text-muted)]">
                  {t.birthdaysEmptyUpcoming}
                </div>
              ) : (
                <div className="space-y-2">
                  {upcomingEntries.map((entry) => renderEntryRow(entry, false))}
                </div>
              )}
            </div>

            {laterEntries.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--tc-text-muted)]">
                  {t.birthdaysAllSavedSection}
                </div>
                <div className="space-y-2">
                  {laterEntries.map((entry) => renderEntryRow(entry, false))}
                </div>
              </div>
            )}

            {/* Add Birthday for Contact Locally */}
            {contactsWithoutServerBirthday.length > 0 && (
              <form
                onSubmit={handleSaveLocal}
                className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] p-3.5 space-y-2.5"
              >
                <div className="text-xs font-bold text-[var(--tc-text)]">
                  {t.birthdaysAddLocalTitle}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={addContactId}
                    onChange={(e) => setAddContactId(e.target.value)}
                    className="min-h-[42px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  >
                    <option value="">{t.birthdaysSelectContactPlaceholder}</option>
                    {contactsWithoutServerBirthday.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName} (@{c.username})
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    max={maxDateToday}
                    min="1900-01-01"
                    value={addDate}
                    onChange={(e) => setAddDate(e.target.value)}
                    className="min-h-[42px] px-3 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!addContactId || !addDate}
                  className="w-full min-h-[40px] rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-bold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.birthdaysSaveLocalButton}</span>
                </button>
              </form>
            )}

            {/* My Birthday Card */}
            <form
              onSubmit={handleSaveMyBirthday}
              className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] p-3.5 space-y-2.5"
            >
              <div>
                <div className="text-xs font-bold text-[var(--tc-text)]">
                  {t.birthdaysMyBirthdayTitle}
                </div>
                <p className="text-[11px] text-[var(--tc-text-muted)] mt-0.5">
                  {t.birthdaysMyBirthdayHint}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  max={maxDateToday}
                  min="1900-01-01"
                  value={myBirthdayInput}
                  onChange={(e) => setMyBirthdayInput(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                />
                <button
                  type="submit"
                  disabled={savingMine}
                  className="min-h-[42px] px-4 rounded-xl tc-gradient-bg text-white text-xs font-bold cursor-pointer tc-press disabled:opacity-60 shrink-0"
                >
                  {savingMine ? '...' : t.saveChanges}
                </button>
              </div>
              {myError && <p className="text-xs text-rose-500">{myError}</p>}
              {mySavedNotice && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.birthdaysSavedNotice}</span>
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
