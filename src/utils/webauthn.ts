const PASSKEY_KEY_PREFIX = 'tajchat_passkey_cred_';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function isPlatformBiometricSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
    return false;
  }
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export function hasSavedPasskey(userId: string): boolean {
  try {
    return Boolean(localStorage.getItem(`${PASSKEY_KEY_PREFIX}${userId}`));
  } catch {
    return false;
  }
}

export function clearSavedPasskey(userId: string): void {
  try {
    localStorage.removeItem(`${PASSKEY_KEY_PREFIX}${userId}`);
  } catch {
    // Ignore storage error
  }
}

export async function registerPlatformPasskey(
  userId: string,
  username: string,
  displayName: string,
): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('PASSKEY_UNSUPPORTED');
  }
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userHandle = new TextEncoder().encode(userId.slice(0, 64));

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: 'Taj Chat',
      },
      user: {
        id: userHandle,
        name: username || userId,
        displayName: displayName || username || 'Taj Chat User',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60_000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;

  if (!credential || !credential.rawId) {
    throw new Error('PASSKEY_CANCELLED');
  }

  const credIdB64 = toBase64Url(new Uint8Array(credential.rawId));
  localStorage.setItem(`${PASSKEY_KEY_PREFIX}${userId}`, credIdB64);
  return true;
}

export async function verifyPlatformPasskey(userId: string): Promise<boolean> {
  const savedId = localStorage.getItem(`${PASSKEY_KEY_PREFIX}${userId}`);
  if (!savedId) return false;
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('PASSKEY_UNSUPPORTED');
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const allowId = fromBase64Url(savedId);

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [
        {
          type: 'public-key',
          id: allowId as unknown as BufferSource,
          transports: ['internal', 'hybrid'],
        },
      ],
      userVerification: 'required',
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!assertion || !assertion.rawId) {
    return false;
  }
  const returnedId = toBase64Url(new Uint8Array(assertion.rawId));
  return returnedId === savedId;
}
