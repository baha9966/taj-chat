import type { Language, UserPublic } from '../types';

export interface BirthdayEntry {
  user: UserPublic;
  birthday: string;
  daysUntil: number;
  turningAge: number | null;
  isLocalOverride: boolean;
}

const LOCAL_BIRTHDAYS_PREFIX = 'tajchat_contact_birthdays_';

export function isValidBirthdayString(raw: string | undefined | null): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(raw.trim());
}

export function getDaysUntilBirthday(birthday: string, now = new Date()): number | null {
  if (!isValidBirthdayString(birthday)) return null;
  const [yStr, mStr, dStr] = birthday.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (!Number.isFinite(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next.getTime() < today.getTime()) {
    next = new Date(now.getFullYear() + 1, month - 1, day);
  }
  return Math.round((next.getTime() - today.getTime()) / 86400000);
}

export function getTurningAge(birthday: string, now = new Date()): number | null {
  if (!isValidBirthdayString(birthday)) return null;
  const [yStr, mStr, dStr] = birthday.split('-');
  const birthYear = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (!Number.isFinite(birthYear) || birthYear < 1900) return null;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisYearBday = new Date(now.getFullYear(), month - 1, day);
  const targetYear =
    thisYearBday.getTime() < today.getTime() ? now.getFullYear() + 1 : now.getFullYear();
  const age = targetYear - birthYear;
  return age >= 1 && age <= 130 ? age : null;
}

export function formatBirthdayDisplay(birthday: string, lang: Language): string {
  if (!isValidBirthdayString(birthday)) return '';
  const [, mStr, dStr] = birthday.split('-');
  const date = new Date(2024, Number(mStr) - 1, Number(dStr));
  const locale =
    lang === 'ru'
      ? 'ru-RU'
      : lang === 'tj'
        ? 'tg-TJ'
        : lang === 'zh'
          ? 'zh-CN'
          : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(date);
  } catch {
    return `${dStr}.${mStr}`;
  }
}

export function loadLocalContactBirthdays(ownerId: string): Record<string, string> {
  if (typeof window === 'undefined' || !ownerId) return {};
  try {
    const raw = localStorage.getItem(`${LOCAL_BIRTHDAYS_PREFIX}${ownerId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && isValidBirthdayString(v)) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveLocalContactBirthdays(ownerId: string, map: Record<string, string>): void {
  if (typeof window === 'undefined' || !ownerId) return;
  try {
    localStorage.setItem(`${LOCAL_BIRTHDAYS_PREFIX}${ownerId}`, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function buildBirthdayEntries(
  users: UserPublic[],
  localMap: Record<string, string>,
  now = new Date(),
): BirthdayEntry[] {
  const entries: BirthdayEntry[] = [];
  for (const user of users) {
    const localBday = localMap[user.id];
    const effective = isValidBirthdayString(user.birthday)
      ? user.birthday
      : isValidBirthdayString(localBday)
        ? localBday
        : null;
    if (!effective) continue;
    const daysUntil = getDaysUntilBirthday(effective, now);
    if (daysUntil === null) continue;
    entries.push({
      user,
      birthday: effective,
      daysUntil,
      turningAge: getTurningAge(effective, now),
      isLocalOverride: !isValidBirthdayString(user.birthday) && isValidBirthdayString(localBday),
    });
  }
  entries.sort((a, b) => {
    if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
    return a.user.displayName.localeCompare(b.user.displayName);
  });
  return entries;
}
