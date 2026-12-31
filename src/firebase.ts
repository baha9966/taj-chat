import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AppIconVariant,
  ChatWallpaperId,
  Language,
  MessageFontSize,
  ThemeMode,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface UserCloudSettingsInput {
  tajchatUserId: string;
  preferredLang: Language;
  themeMode: ThemeMode;
  appIconVariant: AppIconVariant;
  wallpaper: ChatWallpaperId;
  fontSize: MessageFontSize;
  showContactPhotoWatermark: boolean;
  mutedChatIds: string[];
}

export interface UserCloudSettings extends UserCloudSettingsInput {
  ownerId: string;
}

const VALID_LANGS: Language[] = ['ru', 'tj', 'en', 'zh'];
const VALID_THEMES: ThemeMode[] = ['dark', 'light'];
const VALID_ICONS: AppIconVariant[] = ['default', '1', '2', '3', '4', '5', '6', '7'];
const VALID_WALLPAPERS: ChatWallpaperId[] = ['default', 'aurora', 'midnight', 'emerald', 'warm'];
const VALID_FONT_SIZES: MessageFontSize[] = ['small', 'medium', 'large'];
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function sanitizeCloudInput(input: UserCloudSettingsInput): UserCloudSettingsInput {
  const tajchatUserId = VALID_ID_REGEX.test(input.tajchatUserId)
    ? input.tajchatUserId
    : 'user_default';
  const preferredLang: Language = VALID_LANGS.includes(input.preferredLang)
    ? input.preferredLang
    : 'ru';
  const themeMode: ThemeMode = VALID_THEMES.includes(input.themeMode) ? input.themeMode : 'dark';
  const appIconVariant: AppIconVariant = VALID_ICONS.includes(input.appIconVariant)
    ? input.appIconVariant
    : 'default';
  const wallpaper: ChatWallpaperId = VALID_WALLPAPERS.includes(input.wallpaper)
    ? input.wallpaper
    : 'default';
  const fontSize: MessageFontSize = VALID_FONT_SIZES.includes(input.fontSize)
    ? input.fontSize
    : 'medium';
  const showContactPhotoWatermark = Boolean(input.showContactPhotoWatermark);
  const mutedChatIds = Array.isArray(input.mutedChatIds)
    ? input.mutedChatIds
        .filter((id): id is string => typeof id === 'string' && id.length >= 1 && id.length <= 128)
        .slice(0, 100)
    : [];

  return {
    tajchatUserId,
    preferredLang,
    themeMode,
    appIconVariant,
    wallpaper,
    fontSize,
    showContactPhotoWatermark,
    mutedChatIds,
  };
}

export async function signInWithGoogleCloud(): Promise<User> {
  const cred = await signInWithPopup(auth, googleAuthProvider);
  return cred.user;
}

export async function signOutGoogleCloud(): Promise<void> {
  await signOut(auth);
}

export function subscribeCloudAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function loadUserCloudSettings(uid: string): Promise<UserCloudSettings | null> {
  if (!VALID_ID_REGEX.test(uid)) return null;
  const docPath = `users/${uid}/private/settings`;
  const ref = doc(db, 'users', uid, 'private', 'settings');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<UserCloudSettings>;
    const sanitized = sanitizeCloudInput({
      tajchatUserId: typeof raw.tajchatUserId === 'string' ? raw.tajchatUserId : 'user_default',
      preferredLang: raw.preferredLang as Language,
      themeMode: raw.themeMode as ThemeMode,
      appIconVariant: raw.appIconVariant as AppIconVariant,
      wallpaper: raw.wallpaper as ChatWallpaperId,
      fontSize: raw.fontSize as MessageFontSize,
      showContactPhotoWatermark: Boolean(raw.showContactPhotoWatermark),
      mutedChatIds: Array.isArray(raw.mutedChatIds) ? raw.mutedChatIds : [],
    });
    return {
      ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : uid,
      ...sanitized,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveUserCloudSettings(
  uid: string,
  input: UserCloudSettingsInput,
): Promise<void> {
  if (!VALID_ID_REGEX.test(uid)) return;
  const docPath = `users/${uid}/private/settings`;
  const ref = doc(db, 'users', uid, 'private', 'settings');
  const clean = sanitizeCloudInput(input);

  let existsAlready = false;
  try {
    const existingSnap = await getDoc(ref);
    existsAlready = existingSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existsAlready) {
    try {
      await setDoc(ref, {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}
