/**
 * Returns the public shareable origin for Taj Chat invite, profile, and group links.
 * Maps the private AI Studio editor preview origin (`https://ais-dev-...`) to the
 * public shared app origin (`https://ais-pre-...`) so recipients on other phones
 * open the shared deployment instead of a developer preview session.
 */
export function getPublicShareOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin.replace(/^https:\/\/ais-dev-/, 'https://ais-pre-');
}
