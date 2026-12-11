/**
 * Unified phone normalization & search helpers for Taj Chat.
 * Canonical format: `+<country_code><digits>`, e.g. `+992987883910`.
 */
export function normalizePhone(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .trim();
  if (!trimmed) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;

  const hasPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  // International dialing prefix `00...` without `+`
  if (!hasPlus && digits.startsWith('00') && digits.length >= 11) {
    digits = digits.slice(2);
  }

  // Exact 9 local Tajik digits (even if saved previously as `+988079966`) -> `+992...`
  if (digits.length === 9) {
    return `+992${digits}`;
  }

  // Handle explicit `+9920XXXXXXXXX` (trunk zero after country code)
  if (digits.startsWith('9920') && digits.length === 13) {
    return `+992${digits.slice(4)}`;
  }

  if (!hasPlus && (digits.startsWith('0') || digits.startsWith('8')) && digits.length >= 10) {
    const rest = digits.slice(1);
    if (rest.length === 9) {
      return `+992${rest}`;
    }
    if (digits.startsWith('8') && rest.length === 10) {
      return `+7${rest}`;
    }
    if (rest.length >= 10 && rest.length <= 15) {
      return `+${rest}`;
    }
    return null;
  }

  if (digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }

  return null;
}

/**
 * Returns true if the search string looks like a phone number query (digits/phone punctuation, >= 6 digits).
 */
export function isPhoneSearchQuery(raw: string): boolean {
  const trimmed = raw
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .trim();
  if (!trimmed) return false;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 6;
}
