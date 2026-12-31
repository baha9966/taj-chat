import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  DatabaseAdapter,
  MessagePoll,
  MessageReactions,
  PublicUser,
  PushSubscriptionRecord,
  StoredBroadcastList,
  StoredChat,
  StoredCommunity,
  StoredCustomSticker,
  StoredFeedbackItem,
  StoredMessage,
  StoredScheduledMessage,
  StoredStory,
  StoredUser,
  StoredUserSession,
} from './adapter.ts';
import { maskPhone, normalizePhone, toPublicUser } from './adapter.ts';

interface PersistedSchema {
  users: StoredUser[];
  chats: StoredChat[];
  messages: StoredMessage[];
  scheduledMessages: StoredScheduledMessage[];
  stories: StoredStory[];
  pushSubscriptions: PushSubscriptionRecord[];
  customStickers: StoredCustomSticker[];
  userSessions?: StoredUserSession[];
  feedbackItems?: StoredFeedbackItem[];
  broadcastLists?: StoredBroadcastList[];
  communities?: StoredCommunity[];
  migrations?: {
    phoneNormalizedV1?: boolean;
    phoneNormalizedV2?: boolean;
    phoneForceReloginV1?: boolean;
    freshResetV1?: boolean;
  };
}

const SEED_DIRECTORY_USERS: StoredUser[] = [
  {
    id: 'dir-farhod',
    username: 'farhod',
    displayName: 'Фарход Раҳимов',
    bio: 'Душанбе · Разработчик и любитель горных походов',
    avatarUrl: '',
    avatarColor: '#7C3AED',
    passwordHash: '',
    isDirectoryOnly: true,
    createdAt: '2026-01-10T09:00:00.000Z',
    lastSeenAt: '2026-11-25T10:00:00.000Z',
  },
  {
    id: 'dir-madina',
    username: 'madina',
    displayName: 'Мадина Каримова',
    bio: 'Хуҷанд · Дизайнер интерфейсов · Taj Chat Community',
    avatarUrl: '',
    avatarColor: '#9333EA',
    passwordHash: '',
    isDirectoryOnly: true,
    createdAt: '2026-01-12T11:30:00.000Z',
    lastSeenAt: '2026-11-25T12:15:00.000Z',
  },
  {
    id: 'dir-rustam',
    username: 'rustam',
    displayName: 'Рустам Шарипов',
    bio: 'Бохтар · Фотография и музыка',
    avatarUrl: '',
    avatarColor: '#6D28D9',
    passwordHash: '',
    isDirectoryOnly: true,
    createdAt: '2026-01-15T14:20:00.000Z',
    lastSeenAt: '2026-11-25T14:40:00.000Z',
  },
];

export class FileDatabaseAdapter implements DatabaseAdapter {
  private readonly dataFile: string;
  private state: PersistedSchema = {
    users: [],
    chats: [],
    messages: [],
    scheduledMessages: [],
    stories: [],
    pushSubscriptions: [],
    customStickers: [],
    userSessions: [],
    feedbackItems: [],
    broadcastLists: [],
    communities: [],
  };

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.dataFile = path.join(dataDir, 'tajchat-db.json');
  }

  async init(): Promise<void> {
    if (fs.existsSync(this.dataFile)) {
      try {
        const raw = fs.readFileSync(this.dataFile, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedSchema>;
        this.state = {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          chats: Array.isArray(parsed.chats) ? parsed.chats : [],
          messages: Array.isArray(parsed.messages) ? parsed.messages : [],
          scheduledMessages: Array.isArray(parsed.scheduledMessages) ? parsed.scheduledMessages : [],
          stories: Array.isArray(parsed.stories) ? parsed.stories : [],
          pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
          customStickers: Array.isArray(parsed.customStickers) ? parsed.customStickers : [],
          userSessions: Array.isArray(parsed.userSessions) ? parsed.userSessions : [],
          feedbackItems: Array.isArray(parsed.feedbackItems) ? parsed.feedbackItems : [],
          broadcastLists: Array.isArray(parsed.broadcastLists) ? parsed.broadcastLists : [],
          communities: Array.isArray(parsed.communities) ? parsed.communities : [],
          migrations: parsed.migrations,
        };
      } catch {
        this.state = {
          users: [],
          chats: [],
          messages: [],
          scheduledMessages: [],
          stories: [],
          pushSubscriptions: [],
          customStickers: [],
          userSessions: [],
          feedbackItems: [],
          broadcastLists: [],
          communities: [],
        };
      }
    }

    // Ensure baseline directory profiles exist for contact discovery
    let modified = false;
    for (const seed of SEED_DIRECTORY_USERS) {
      if (!this.state.users.some((u) => u.id === seed.id)) {
        this.state.users.push(seed);
        modified = true;
      }
    }

    // One-time migration: normalize legacy stored phone and secondaryPhone numbers to unified `+<country><digits>` format
    if (!this.state.migrations?.phoneNormalizedV1 || !this.state.migrations?.phoneNormalizedV2) {
      for (const user of this.state.users) {
        if (typeof user.phone === 'string' && user.phone.trim()) {
          const fixed = normalizePhone(user.phone);
          if (fixed && fixed !== user.phone) {
            user.phone = fixed;
            modified = true;
          }
        }
        if (typeof user.secondaryPhone === 'string' && user.secondaryPhone.trim()) {
          const fixedSecond = normalizePhone(user.secondaryPhone);
          if (fixedSecond && fixedSecond !== user.secondaryPhone) {
            user.secondaryPhone = fixedSecond;
            modified = true;
          }
        }
      }
      this.state.migrations = {
        ...this.state.migrations,
        phoneNormalizedV1: true,
        phoneNormalizedV2: true,
      };
      modified = true;
    }

    // One-time migration: deduplicate registered phones, require fresh phone sign-in, and revoke all existing sessions
    if (!this.state.migrations?.phoneForceReloginV1) {
      const nowIso = new Date().toISOString();
      const claimedPhones = new Set<string>();
      const sortedUsers = [...this.state.users].sort((a, b) =>
        (a.createdAt || '').localeCompare(b.createdAt || ''),
      );
      let dedupedCount = 0;

      for (const user of sortedUsers) {
        if (user.isDirectoryOnly) continue;

        if (typeof user.phone === 'string' && user.phone.trim()) {
          const norm = normalizePhone(user.phone) || user.phone.trim();
          if (claimedPhones.has(norm)) {
            user.phone = undefined;
            dedupedCount += 1;
          } else {
            user.phone = norm;
            claimedPhones.add(norm);
          }
        } else if (user.phone !== undefined) {
          user.phone = undefined;
        }

        if (typeof user.secondaryPhone === 'string' && user.secondaryPhone.trim()) {
          const normSecond = normalizePhone(user.secondaryPhone) || user.secondaryPhone.trim();
          if (claimedPhones.has(normSecond)) {
            user.secondaryPhone = undefined;
            dedupedCount += 1;
          } else {
            user.secondaryPhone = normSecond;
            claimedPhones.add(normSecond);
          }
        } else if (user.secondaryPhone !== undefined) {
          user.secondaryPhone = undefined;
        }

        user.phoneVerified = false;
        user.sessionsRevokedAt = nowIso;
      }

      const clearedSessions = Array.isArray(this.state.userSessions)
        ? this.state.userSessions.length
        : 0;
      this.state.userSessions = [];
      this.state.pushSubscriptions = [];
      this.state.migrations = {
        ...this.state.migrations,
        phoneNormalizedV1: true,
        phoneNormalizedV2: true,
        phoneForceReloginV1: true,
      };
      modified = true;
      console.info(
        `[Taj Chat] Phone DB refresh complete: uniquePhones=${claimedPhones.size}, deduped=${dedupedCount}, revokedSessions=${clearedSessions}`,
      );
    }

    // One-time migration: complete fresh reset of all user accounts, chats, messages, media, and sessions
    if (!this.state.migrations?.freshResetV1) {
      const removedUsers = this.state.users.filter((u) => !u.isDirectoryOnly).length;
      const removedChats = this.state.chats.length;
      const removedMessages = this.state.messages.length;

      this.state.users = SEED_DIRECTORY_USERS.map((seed) => ({ ...seed }));
      this.state.chats = [];
      this.state.messages = [];
      this.state.scheduledMessages = [];
      this.state.stories = [];
      this.state.pushSubscriptions = [];
      this.state.customStickers = [];
      this.state.userSessions = [];
      this.state.feedbackItems = [];
      this.state.broadcastLists = [];
      this.state.communities = [];

      const uploadsDir = path.join(path.dirname(this.dataFile), 'uploads');
      if (fs.existsSync(uploadsDir)) {
        try {
          for (const entry of fs.readdirSync(uploadsDir)) {
            const fullPath = path.join(uploadsDir, entry);
            const resolved = path.resolve(fullPath);
            if (resolved.startsWith(path.resolve(uploadsDir) + path.sep)) {
              fs.rmSync(resolved, { recursive: true, force: true });
            }
          }
        } catch (err) {
          console.warn('[Taj Chat] Could not clear uploads folder during reset:', err);
        }
      }

      this.state.migrations = {
        ...this.state.migrations,
        phoneNormalizedV1: true,
        phoneNormalizedV2: true,
        phoneForceReloginV1: true,
        freshResetV1: true,
      };
      modified = true;
      console.info(
        `[Taj Chat] Fresh reset complete: removedUsers=${removedUsers}, removedChats=${removedChats}, removedMessages=${removedMessages}`,
      );
    }

    if (modified || !fs.existsSync(this.dataFile)) {
      this.flush();
    }
  }

  private flush(): void {
    const tmpFile = `${this.dataFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmpFile, this.dataFile);
  }

  async getUserById(id: string): Promise<StoredUser | null> {
    return this.state.users.find((u) => u.id === id) ?? null;
  }

  async getUserByUsername(username: string): Promise<StoredUser | null> {
    const normalized = username.trim().toLowerCase();
    return this.state.users.find((u) => u.username.toLowerCase() === normalized) ?? null;
  }

  private findPhoneOwnerSync(phone: string, excludeUserId?: string): StoredUser | null {
    const normalized = normalizePhone(phone);
    if (!normalized) return null;
    return (
      this.state.users.find((u) => {
        if (excludeUserId && u.id === excludeUserId) return false;
        const p1 = u.phone ? normalizePhone(u.phone) || u.phone : '';
        const p2 = u.secondaryPhone ? normalizePhone(u.secondaryPhone) || u.secondaryPhone : '';
        return (Boolean(p1) && p1 === normalized) || (Boolean(p2) && p2 === normalized);
      }) ?? null
    );
  }

  async getUserByPhone(phone: string): Promise<StoredUser | null> {
    return this.findPhoneOwnerSync(phone);
  }

  async searchUsers(query: string, excludeUserId?: string): Promise<PublicUser[]> {
    const cleaned = query
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
      .replace(/\u00A0/g, ' ')
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .trim();

    let extractedUsername = '';
    if (cleaned) {
      if (/^tajchat:\/\/u\//i.test(cleaned)) {
        extractedUsername = cleaned
          .replace(/^tajchat:\/\/u\//i, '')
          .split(/[/?#]/)[0]
          .replace(/^@/, '')
          .trim()
          .toLowerCase();
      } else if (/^https?:\/\//i.test(cleaned) || /[?&]u=/i.test(cleaned)) {
        try {
          const parsed = new URL(/^https?:\/\//i.test(cleaned) ? cleaned : `https://tajchat.app/${cleaned.replace(/^\/+/, '')}`);
          const uParam = parsed.searchParams.get('u');
          if (uParam) {
            extractedUsername = uParam.replace(/^@/, '').trim().toLowerCase();
          }
        } catch {
          // Ignore invalid URL syntax
        }
      }
    }

    const q = (extractedUsername || cleaned).toLowerCase().replace(/^@/, '');
    const isPhoneLike = Boolean(cleaned) && !extractedUsername && /^[+\d\s().-]+$/.test(cleaned);
    const rawDigits = isPhoneLike ? cleaned.replace(/\D/g, '') : '';
    const normalizedPhone = !extractedUsername ? normalizePhone(cleaned) : null;
    const normalizedDigits = normalizedPhone ? normalizedPhone.replace(/\D/g, '') : '';
    const viewer = excludeUserId
      ? this.state.users.find((u) => u.id === excludeUserId)
      : undefined;
    const savedContactIds = new Set(viewer?.contactIds || []);

    const matched: Array<{ user: PublicUser; priority: number; subPriority: number }> = [];

    for (const u of this.state.users) {
      if (excludeUserId && u.id === excludeUserId) continue;

      const isSaved = savedContactIds.has(u.id);
      const subPriority = isSaved ? 0 : u.isDirectoryOnly ? 2 : 1;

      const candidatePhones =
        u.allowFindByPhone !== false
          ? [u.phone, u.secondaryPhone]
              .map((raw) => (raw ? normalizePhone(raw) || raw : ''))
              .filter(Boolean)
          : [];

      if (!q) {
        const maskedPhones =
          isSaved && candidatePhones.length > 0
            ? candidatePhones.map((p) => maskPhone(p)).filter(Boolean)
            : undefined;
        matched.push({
          user: toPublicUser(u, maskedPhones ? { maskedPhones } : undefined),
          priority: subPriority,
          subPriority,
        });
        continue;
      }

      const matchesText = extractedUsername
        ? u.username.toLowerCase() === extractedUsername || u.username.toLowerCase().includes(extractedUsername)
        : u.username.toLowerCase().includes(q) ||
          u.displayName.toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q);

      let matchesExactPhone = false;
      let matchesTailPhone = false;

      for (const storedNormalized of candidatePhones) {
        const uDigits = storedNormalized.replace(/\D/g, '');
        if (normalizedPhone && storedNormalized === normalizedPhone) {
          matchesExactPhone = true;
          break;
        }
        if (isPhoneLike && rawDigits.length >= 4) {
          if (
            uDigits.endsWith(rawDigits) ||
            uDigits.includes(rawDigits) ||
            (Boolean(normalizedDigits) && uDigits.endsWith(normalizedDigits))
          ) {
            matchesTailPhone = true;
          }
        }
      }

      if (!matchesText && !matchesExactPhone && !matchesTailPhone) {
        continue;
      }

      const matchedByPhone = matchesExactPhone || matchesTailPhone;
      const priority = matchesExactPhone ? 0 : matchesTailPhone ? 1 : 2;
      const maskedPhones =
        (matchedByPhone || isSaved) && candidatePhones.length > 0
          ? candidatePhones.map((p) => maskPhone(p)).filter(Boolean)
          : undefined;
      matched.push({
        user: toPublicUser(u, maskedPhones ? { maskedPhones } : undefined),
        priority,
        subPriority,
      });
    }

    return matched
      .sort(
        (a, b) =>
          a.priority - b.priority ||
          a.subPriority - b.subPriority ||
          a.user.displayName.localeCompare(b.user.displayName),
      )
      .slice(0, 100)
      .map((item) => item.user);
  }

  async createUser(user: StoredUser): Promise<StoredUser> {
    const normalizedUsername = user.username.trim().toLowerCase();
    if (this.state.users.some((u) => u.username.toLowerCase() === normalizedUsername)) {
      const err = new Error('USERNAME_TAKEN') as Error & { code?: string };
      err.code = 'USERNAME_TAKEN';
      throw err;
    }

    const normalizedPhone = user.phone ? normalizePhone(user.phone) || user.phone.trim() : undefined;
    const rawSecondary = user.secondaryPhone
      ? normalizePhone(user.secondaryPhone) || user.secondaryPhone.trim()
      : undefined;
    const normalizedSecondary =
      rawSecondary && rawSecondary !== normalizedPhone ? rawSecondary : undefined;

    if (normalizedPhone && this.findPhoneOwnerSync(normalizedPhone)) {
      const err = new Error('PHONE_TAKEN') as Error & { code?: string };
      err.code = 'PHONE_TAKEN';
      throw err;
    }
    if (normalizedSecondary && this.findPhoneOwnerSync(normalizedSecondary)) {
      const err = new Error('PHONE_TAKEN') as Error & { code?: string };
      err.code = 'PHONE_TAKEN';
      throw err;
    }

    const toStore: StoredUser = {
      ...user,
      username: normalizedUsername,
      ...(normalizedPhone ? { phone: normalizedPhone } : {}),
      ...(normalizedSecondary ? { secondaryPhone: normalizedSecondary } : {}),
    };
    this.state.users.push(toStore);
    this.flush();
    return toStore;
  }

  async updateUser(
    id: string,
    patch: Partial<
      Pick<
        StoredUser,
        | 'displayName'
        | 'bio'
        | 'birthday'
        | 'avatarUrl'
        | 'lastSeenAt'
        | 'phone'
        | 'secondaryPhone'
        | 'phoneVerified'
        | 'allowFindByPhone'
        | 'notificationSettings'
        | 'privacySettings'
        | 'appearanceSettings'
        | 'preferredLang'
        | 'contactIds'
        | 'savedPhoneContacts'
        | 'hiddenChatIds'
        | 'pinnedChatIds'
        | 'mutedChatIds'
        | 'lockedChatIds'
        | 'blockedUserIds'
        | 'businessProfile'
      >
    >,
  ): Promise<StoredUser | null> {
    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const nextPatch = { ...patch };
    if (typeof nextPatch.birthday === 'string') {
      const cleanedBday = nextPatch.birthday.trim();
      nextPatch.birthday = cleanedBday || undefined;
    }
    if (typeof nextPatch.phone === 'string' && nextPatch.phone.trim()) {
      const normalizedPhone = normalizePhone(nextPatch.phone) || nextPatch.phone.trim();
      if (this.findPhoneOwnerSync(normalizedPhone, id)) {
        const err = new Error('PHONE_TAKEN') as Error & { code?: string };
        err.code = 'PHONE_TAKEN';
        throw err;
      }
      nextPatch.phone = normalizedPhone;
    }
    if (typeof nextPatch.secondaryPhone === 'string') {
      const cleanedSecond = nextPatch.secondaryPhone.trim();
      if (!cleanedSecond) {
        nextPatch.secondaryPhone = undefined;
      } else {
        const normalizedSecond = normalizePhone(cleanedSecond) || cleanedSecond;
        const effectivePrimary =
          nextPatch.phone ?? this.state.users[idx].phone ?? '';
        const normalizedPrimary = effectivePrimary
          ? normalizePhone(effectivePrimary) || effectivePrimary
          : '';
        if (normalizedPrimary && normalizedSecond === normalizedPrimary) {
          nextPatch.secondaryPhone = undefined;
        } else if (this.findPhoneOwnerSync(normalizedSecond, id)) {
          const err = new Error('PHONE_TAKEN') as Error & { code?: string };
          err.code = 'PHONE_TAKEN';
          throw err;
        } else {
          nextPatch.secondaryPhone = normalizedSecond;
        }
      }
    }
    this.state.users[idx] = { ...this.state.users[idx], ...nextPatch };
    this.flush();
    return this.state.users[idx];
  }

  async addUserContact(userId: string, contactId: string): Promise<StoredUser | null> {
    if (userId === contactId) return null;
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    const contactExists = this.state.users.some((u) => u.id === contactId);
    if (userIdx === -1 || !contactExists) return null;

    const current = Array.isArray(this.state.users[userIdx].contactIds)
      ? this.state.users[userIdx].contactIds!
      : [];
    if (!current.includes(contactId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        contactIds: [...current, contactId],
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async removeUserContact(userId: string, contactId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const current = Array.isArray(this.state.users[userIdx].contactIds)
      ? this.state.users[userIdx].contactIds!
      : [];
    if (current.includes(contactId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        contactIds: current.filter((id) => id !== contactId),
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async addSavedPhoneContact(
    userId: string,
    contact: { name: string; phone1: string; phone2?: string },
  ): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const p1 = normalizePhone(contact.phone1) || contact.phone1.trim();
    const p2Raw = contact.phone2 ? contact.phone2.trim() : '';
    const p2 = p2Raw ? normalizePhone(p2Raw) || p2Raw : undefined;
    const existingList = Array.isArray(this.state.users[userIdx].savedPhoneContacts)
      ? this.state.users[userIdx].savedPhoneContacts!
      : [];

    const newEntry = {
      id: crypto.randomUUID(),
      name: contact.name.trim().slice(0, 60),
      phone1: p1,
      ...(p2 && p2 !== p1 ? { phone2: p2 } : {}),
      createdAt: new Date().toISOString(),
    };

    const nextContactIds = new Set(
      Array.isArray(this.state.users[userIdx].contactIds)
        ? this.state.users[userIdx].contactIds!
        : [],
    );

    const matchedUser1 = await this.getUserByPhone(p1);
    if (matchedUser1 && matchedUser1.id !== userId) {
      nextContactIds.add(matchedUser1.id);
    }
    if (p2) {
      const matchedUser2 = await this.getUserByPhone(p2);
      if (matchedUser2 && matchedUser2.id !== userId) {
        nextContactIds.add(matchedUser2.id);
      }
    }

    this.state.users[userIdx] = {
      ...this.state.users[userIdx],
      savedPhoneContacts: [newEntry, ...existingList].slice(0, 300),
      contactIds: Array.from(nextContactIds),
    };
    this.flush();
    return this.state.users[userIdx];
  }

  async removeSavedPhoneContact(userId: string, entryId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const existingList = Array.isArray(this.state.users[userIdx].savedPhoneContacts)
      ? this.state.users[userIdx].savedPhoneContacts!
      : [];
    const filtered = existingList.filter((item) => item.id !== entryId);
    if (filtered.length !== existingList.length) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        savedPhoneContacts: filtered,
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async blockUserContact(userId: string, targetUserId: string): Promise<StoredUser | null> {
    if (userId === targetUserId) return null;
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    const targetExists = this.state.users.some((u) => u.id === targetUserId);
    if (userIdx === -1 || !targetExists) return null;

    const current = Array.isArray(this.state.users[userIdx].blockedUserIds)
      ? this.state.users[userIdx].blockedUserIds!
      : [];
    if (!current.includes(targetUserId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        blockedUserIds: [...current, targetUserId],
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async unblockUserContact(userId: string, targetUserId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const current = Array.isArray(this.state.users[userIdx].blockedUserIds)
      ? this.state.users[userIdx].blockedUserIds!
      : [];
    if (current.includes(targetUserId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        blockedUserIds: current.filter((id) => id !== targetUserId),
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async hideChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    const chat = this.state.chats.find((c) => c.id === chatId && c.participantIds.includes(userId));
    if (userIdx === -1 || !chat) return null;

    const current = Array.isArray(this.state.users[userIdx].hiddenChatIds)
      ? this.state.users[userIdx].hiddenChatIds!
      : [];
    if (!current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        hiddenChatIds: [...current, chatId],
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async unhideChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const current = Array.isArray(this.state.users[userIdx].hiddenChatIds)
      ? this.state.users[userIdx].hiddenChatIds!
      : [];
    if (current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        hiddenChatIds: current.filter((id) => id !== chatId),
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async pinChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    const chat = this.state.chats.find((c) => c.id === chatId && c.participantIds.includes(userId));
    if (userIdx === -1 || !chat) return null;

    const current = Array.isArray(this.state.users[userIdx].pinnedChatIds)
      ? this.state.users[userIdx].pinnedChatIds!
      : [];
    if (!current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        pinnedChatIds: [chatId, ...current],
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async unpinChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const current = Array.isArray(this.state.users[userIdx].pinnedChatIds)
      ? this.state.users[userIdx].pinnedChatIds!
      : [];
    if (current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        pinnedChatIds: current.filter((id) => id !== chatId),
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async muteChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    const chat = this.state.chats.find((c) => c.id === chatId && c.participantIds.includes(userId));
    if (userIdx === -1 || !chat) return null;

    const current = Array.isArray(this.state.users[userIdx].mutedChatIds)
      ? this.state.users[userIdx].mutedChatIds!
      : [];
    if (!current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        mutedChatIds: [...current, chatId],
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async unmuteChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const current = Array.isArray(this.state.users[userIdx].mutedChatIds)
      ? this.state.users[userIdx].mutedChatIds!
      : [];
    if (current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        mutedChatIds: current.filter((id) => id !== chatId),
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async lockChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    const chat = this.state.chats.find((c) => c.id === chatId && c.participantIds.includes(userId));
    if (userIdx === -1 || !chat) return null;

    const current = Array.isArray(this.state.users[userIdx].lockedChatIds)
      ? this.state.users[userIdx].lockedChatIds!
      : [];
    if (!current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        lockedChatIds: [...current, chatId],
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async unlockChatForUser(userId: string, chatId: string): Promise<StoredUser | null> {
    const userIdx = this.state.users.findIndex((u) => u.id === userId);
    if (userIdx === -1) return null;

    const current = Array.isArray(this.state.users[userIdx].lockedChatIds)
      ? this.state.users[userIdx].lockedChatIds!
      : [];
    if (current.includes(chatId)) {
      this.state.users[userIdx] = {
        ...this.state.users[userIdx],
        lockedChatIds: current.filter((id) => id !== chatId),
      };
      this.flush();
    }
    return this.state.users[userIdx];
  }

  async updateUserPassword(id: string, passwordHash: string, updatedAt: string): Promise<boolean> {
    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.state.users[idx] = {
      ...this.state.users[idx],
      passwordHash,
      passwordUpdatedAt: updatedAt,
    };
    this.flush();
    return true;
  }

  async revokeAllUserSessions(id: string, revokedAt: string): Promise<boolean> {
    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.state.users[idx] = {
      ...this.state.users[idx],
      sessionsRevokedAt: revokedAt,
    };
    this.flush();
    return true;
  }

  async deleteUserAccount(
    userId: string,
  ): Promise<{ removedChatIds: string[]; updatedChats: StoredChat[] } | null> {
    const exists = this.state.users.some((u) => u.id === userId);
    if (!exists) return null;

    this.state.users = this.state.users
      .filter((u) => u.id !== userId)
      .map((u) => ({
        ...u,
        ...(Array.isArray(u.contactIds)
          ? { contactIds: u.contactIds.filter((id) => id !== userId) }
          : {}),
        ...(Array.isArray(u.blockedUserIds)
          ? { blockedUserIds: u.blockedUserIds.filter((id) => id !== userId) }
          : {}),
      }));

    this.state.pushSubscriptions = this.state.pushSubscriptions.filter(
      (s) => s.userId !== userId,
    );
    this.state.customStickers = this.state.customStickers.filter(
      (s) => s.ownerId !== userId,
    );
    this.state.scheduledMessages = this.state.scheduledMessages.filter(
      (s) => s.senderId !== userId,
    );
    this.state.stories = this.state.stories
      .filter((s) => s.userId !== userId)
      .map((s) => ({
        ...s,
        viewerIds: s.viewerIds.filter((vid) => vid !== userId),
      }));
    this.state.userSessions = (this.state.userSessions || []).filter(
      (s) => s.userId !== userId,
    );
    this.state.feedbackItems = (this.state.feedbackItems || []).filter(
      (f) => f.userId !== userId,
    );
    this.state.broadcastLists = (this.state.broadcastLists || [])
      .filter((b) => b.ownerId !== userId)
      .map((b) => ({
        ...b,
        recipientIds: b.recipientIds.filter((rid) => rid !== userId),
      }));
    this.state.communities = (this.state.communities || [])
      .filter((c) => c.ownerId !== userId)
      .map((c) => ({
        ...c,
        adminIds: c.adminIds.filter((id) => id !== userId),
        memberIds: c.memberIds.filter((id) => id !== userId),
      }));

    for (const msg of this.state.messages) {
      if (Array.isArray(msg.starredByUserIds) && msg.starredByUserIds.includes(userId)) {
        msg.starredByUserIds = msg.starredByUserIds.filter((id) => id !== userId);
      }
    }

    const removedChatIds: string[] = [];
    const updatedChats: StoredChat[] = [];
    const remainingChats: StoredChat[] = [];

    for (const chat of this.state.chats) {
      if (!chat.participantIds.includes(userId)) {
        remainingChats.push(chat);
        continue;
      }

      const nextParticipants = chat.participantIds.filter((id) => id !== userId);
      const shouldRemoveChat =
        chat.type === 'saved' ||
        nextParticipants.length === 0 ||
        (chat.type === 'direct' && nextParticipants.length < 2);

      if (shouldRemoveChat) {
        removedChatIds.push(chat.id);
        continue;
      }

      let nextAdmins = Array.isArray(chat.adminIds)
        ? chat.adminIds.filter((id) => id !== userId)
        : [];
      let nextCreatedBy = chat.createdBy;
      if (nextCreatedBy === userId) {
        nextCreatedBy = nextAdmins[0] || nextParticipants[0];
        if (nextCreatedBy && !nextAdmins.includes(nextCreatedBy)) {
          nextAdmins = [nextCreatedBy, ...nextAdmins];
        }
      }

      const updatedChat: StoredChat = {
        ...chat,
        participantIds: nextParticipants,
        adminIds: nextAdmins,
        createdBy: nextCreatedBy,
      };
      remainingChats.push(updatedChat);
      updatedChats.push(updatedChat);
    }

    const removedSet = new Set(removedChatIds);
    this.state.chats = remainingChats;
    if (removedSet.size > 0) {
      this.state.messages = this.state.messages.filter((m) => !removedSet.has(m.chatId));
      this.state.scheduledMessages = this.state.scheduledMessages.filter(
        (s) => !removedSet.has(s.chatId),
      );
      this.state.communities = (this.state.communities || []).map((c) => ({
        ...c,
        groupIds: c.groupIds.filter((gid) => !removedSet.has(gid)),
      }));
      for (const u of this.state.users) {
        if (Array.isArray(u.hiddenChatIds)) {
          u.hiddenChatIds = u.hiddenChatIds.filter((cid) => !removedSet.has(cid));
        }
        if (Array.isArray(u.pinnedChatIds)) {
          u.pinnedChatIds = u.pinnedChatIds.filter((cid) => !removedSet.has(cid));
        }
        if (Array.isArray(u.mutedChatIds)) {
          u.mutedChatIds = u.mutedChatIds.filter((cid) => !removedSet.has(cid));
        }
        if (Array.isArray(u.lockedChatIds)) {
          u.lockedChatIds = u.lockedChatIds.filter((cid) => !removedSet.has(cid));
        }
      }
    }

    this.flush();
    return { removedChatIds, updatedChats };
  }

  async getChatById(chatId: string): Promise<StoredChat | null> {
    return this.state.chats.find((c) => c.id === chatId) ?? null;
  }

  async getChatByInviteCode(inviteCode: string): Promise<StoredChat | null> {
    const clean = inviteCode.trim();
    if (!clean) return null;
    return this.state.chats.find((c) => c.inviteCode && c.inviteCode === clean) ?? null;
  }

  async findDirectChat(userA: string, userB: string): Promise<StoredChat | null> {
    return (
      this.state.chats.find(
        (c) =>
          c.type === 'direct' &&
          c.participantIds.length === 2 &&
          c.participantIds.includes(userA) &&
          c.participantIds.includes(userB),
      ) ?? null
    );
  }

  async getChatsForUser(userId: string): Promise<StoredChat[]> {
    return this.state.chats
      .filter((c) => c.participantIds.includes(userId))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async discoverPublicChannels(query = ''): Promise<StoredChat[]> {
    const q = query.trim().toLowerCase();
    return this.state.chats
      .filter((c) => {
        if (c.type !== 'channel' || !c.isPublic) return false;
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.participantIds.length - a.participantIds.length || a.title.localeCompare(b.title))
      .slice(0, 50);
  }

  async createChat(chat: StoredChat): Promise<StoredChat> {
    this.state.chats.push(chat);
    this.flush();
    return chat;
  }

  async updateChat(
    chatId: string,
    patch: {
      title?: string;
      pinnedMessageId?: string | null;
      disappearingTimerSec?: number;
      adminIds?: string[];
      onlyAdminsCanEditInfo?: boolean;
      onlyAdminsCanInvite?: boolean;
      inviteCode?: string | null;
      isPublic?: boolean;
      description?: string;
      communityId?: string | null;
    },
  ): Promise<StoredChat | null> {
    const idx = this.state.chats.findIndex((c) => c.id === chatId);
    if (idx === -1) return null;
    const current = this.state.chats[idx];
    const next: StoredChat = { ...current };
    if (typeof patch.title === 'string') {
      next.title = patch.title;
      next.updatedAt = new Date().toISOString();
    }
    if (patch.pinnedMessageId === null) {
      delete next.pinnedMessageId;
      next.updatedAt = new Date().toISOString();
    } else if (typeof patch.pinnedMessageId === 'string') {
      next.pinnedMessageId = patch.pinnedMessageId;
      next.updatedAt = new Date().toISOString();
    }
    if (typeof patch.disappearingTimerSec === 'number') {
      if (patch.disappearingTimerSec <= 0) {
        delete next.disappearingTimerSec;
      } else {
        next.disappearingTimerSec = patch.disappearingTimerSec;
      }
    }
    if (Array.isArray(patch.adminIds)) {
      const validParticipants = new Set(next.participantIds);
      const cleanAdmins = Array.from(
        new Set(patch.adminIds.filter((uid) => validParticipants.has(uid))),
      );
      if (validParticipants.has(next.createdBy) && !cleanAdmins.includes(next.createdBy)) {
        cleanAdmins.unshift(next.createdBy);
      }
      next.adminIds = cleanAdmins;
      next.updatedAt = new Date().toISOString();
    }
    if (typeof patch.onlyAdminsCanEditInfo === 'boolean') {
      next.onlyAdminsCanEditInfo = patch.onlyAdminsCanEditInfo;
      next.updatedAt = new Date().toISOString();
    }
    if (typeof patch.onlyAdminsCanInvite === 'boolean') {
      next.onlyAdminsCanInvite = patch.onlyAdminsCanInvite;
      next.updatedAt = new Date().toISOString();
    }
    if (patch.inviteCode === null) {
      delete next.inviteCode;
      next.updatedAt = new Date().toISOString();
    } else if (typeof patch.inviteCode === 'string' && patch.inviteCode.trim()) {
      next.inviteCode = patch.inviteCode.trim();
      next.updatedAt = new Date().toISOString();
    }
    if (typeof patch.isPublic === 'boolean') {
      next.isPublic = patch.isPublic;
      next.updatedAt = new Date().toISOString();
    }
    if (typeof patch.description === 'string') {
      next.description = patch.description;
      next.updatedAt = new Date().toISOString();
    }
    if (patch.communityId === null) {
      delete next.communityId;
      next.updatedAt = new Date().toISOString();
    } else if (typeof patch.communityId === 'string' && patch.communityId.trim()) {
      next.communityId = patch.communityId.trim();
      next.updatedAt = new Date().toISOString();
    }
    this.state.chats[idx] = next;
    this.flush();
    return next;
  }

  async addChatParticipants(chatId: string, userIds: string[]): Promise<StoredChat | null> {
    const idx = this.state.chats.findIndex((c) => c.id === chatId);
    if (idx === -1) return null;
    const current = this.state.chats[idx];
    const nextParticipants = [...current.participantIds];
    let changed = false;
    for (const uid of userIds) {
      if (!nextParticipants.includes(uid)) {
        nextParticipants.push(uid);
        changed = true;
      }
    }
    if (changed) {
      this.state.chats[idx] = {
        ...current,
        participantIds: nextParticipants,
        updatedAt: new Date().toISOString(),
      };
      this.flush();
    }
    return this.state.chats[idx];
  }

  async removeChatParticipant(chatId: string, userId: string): Promise<StoredChat | null> {
    const idx = this.state.chats.findIndex((c) => c.id === chatId);
    if (idx === -1) return null;
    const current = this.state.chats[idx];
    if (!current.participantIds.includes(userId)) {
      return current;
    }
    this.state.chats[idx] = {
      ...current,
      participantIds: current.participantIds.filter((pid) => pid !== userId),
      ...(Array.isArray(current.adminIds)
        ? { adminIds: current.adminIds.filter((aid) => aid !== userId) }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    this.flush();
    return this.state.chats[idx];
  }

  async touchChat(chatId: string, updatedAt: string): Promise<void> {
    const chat = this.state.chats.find((c) => c.id === chatId);
    if (chat) {
      chat.updatedAt = updatedAt;
      this.flush();
    }
  }

  private isMessageExpired(m: StoredMessage, nowMs = Date.now()): boolean {
    if (!m.expiresAt) return false;
    const expMs = Date.parse(m.expiresAt);
    return Number.isFinite(expMs) && expMs <= nowMs;
  }

  async getMessagesForChat(chatId: string, viewerId?: string): Promise<StoredMessage[]> {
    const nowMs = Date.now();
    return this.state.messages
      .filter(
        (m) =>
          m.chatId === chatId &&
          !this.isMessageExpired(m, nowMs) &&
          (!viewerId || !Array.isArray(m.hiddenForUserIds) || !m.hiddenForUserIds.includes(viewerId)),
      )
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async getMessageById(chatId: string, messageId: string): Promise<StoredMessage | null> {
    const msg = this.state.messages.find((m) => m.id === messageId && m.chatId === chatId) ?? null;
    if (!msg || this.isMessageExpired(msg)) return null;
    return msg;
  }

  async searchMessagesForUser(userId: string, query: string, limit = 40): Promise<StoredMessage[]> {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return [];
    const userChatIds = new Set(
      this.state.chats.filter((c) => c.participantIds.includes(userId)).map((c) => c.id),
    );
    const nowMs = Date.now();
    const matched: StoredMessage[] = [];
    for (let i = this.state.messages.length - 1; i >= 0; i -= 1) {
      const m = this.state.messages[i];
      if (!userChatIds.has(m.chatId)) continue;
      if (m.type === 'call') continue;
      if (this.isMessageExpired(m, nowMs)) continue;
      if (Array.isArray(m.hiddenForUserIds) && m.hiddenForUserIds.includes(userId)) continue;

      const haystack = [
        m.text || '',
        m.fileName || '',
        m.locationName || '',
        m.poll?.question || '',
        m.transcript || '',
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(needle)) {
        matched.push(m);
        if (matched.length >= limit) break;
      }
    }
    return matched.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getStarredMessagesForUser(userId: string): Promise<StoredMessage[]> {
    const userChatIds = new Set(
      this.state.chats.filter((c) => c.participantIds.includes(userId)).map((c) => c.id),
    );
    const nowMs = Date.now();
    return this.state.messages
      .filter(
        (m) =>
          userChatIds.has(m.chatId) &&
          !this.isMessageExpired(m, nowMs) &&
          Array.isArray(m.starredByUserIds) &&
          m.starredByUserIds.includes(userId) &&
          (!Array.isArray(m.hiddenForUserIds) || !m.hiddenForUserIds.includes(userId)),
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getCallMessagesForUser(userId: string): Promise<StoredMessage[]> {
    const userChatIds = new Set(
      this.state.chats.filter((c) => c.participantIds.includes(userId)).map((c) => c.id),
    );
    return this.state.messages
      .filter(
        (m) =>
          m.type === 'call' &&
          userChatIds.has(m.chatId) &&
          (!Array.isArray(m.hiddenForUserIds) || !m.hiddenForUserIds.includes(userId)),
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 100);
  }

  async getLastMessageForChat(chatId: string, viewerId?: string): Promise<StoredMessage | null> {
    const msgs = await this.getMessagesForChat(chatId, viewerId);
    return msgs.length > 0 ? msgs[msgs.length - 1] : null;
  }

  async getUnreadCount(chatId: string, userId: string): Promise<number> {
    const nowMs = Date.now();
    return this.state.messages.filter(
      (m) =>
        m.chatId === chatId &&
        !this.isMessageExpired(m, nowMs) &&
        m.senderId !== userId &&
        !m.readBy.includes(userId) &&
        (!Array.isArray(m.silentReadBy) || !m.silentReadBy.includes(userId)) &&
        (!Array.isArray(m.hiddenForUserIds) || !m.hiddenForUserIds.includes(userId)),
    ).length;
  }

  async getTotalUnreadCountForUser(userId: string): Promise<number> {
    const nowMs = Date.now();
    const userChatIds = new Set(
      this.state.chats.filter((c) => c.participantIds.includes(userId)).map((c) => c.id),
    );
    return this.state.messages.filter(
      (m) =>
        userChatIds.has(m.chatId) &&
        !this.isMessageExpired(m, nowMs) &&
        m.senderId !== userId &&
        !m.readBy.includes(userId) &&
        (!Array.isArray(m.silentReadBy) || !m.silentReadBy.includes(userId)) &&
        (!Array.isArray(m.hiddenForUserIds) || !m.hiddenForUserIds.includes(userId)),
    ).length;
  }

  async addMessage(message: StoredMessage): Promise<StoredMessage> {
    this.state.messages.push(message);
    const chat = this.state.chats.find((c) => c.id === message.chatId);
    if (chat) {
      chat.updatedAt = message.createdAt;
    }
    this.flush();
    return message;
  }

  async updateMessage(
    chatId: string,
    messageId: string,
    patch: { text?: string; editedAt?: string; transcript?: string },
  ): Promise<StoredMessage | null> {
    const idx = this.state.messages.findIndex((m) => m.id === messageId && m.chatId === chatId);
    if (idx === -1) return null;
    const current = this.state.messages[idx];
    const next: StoredMessage = { ...current };
    if (typeof patch.text === 'string') {
      next.text = patch.text;
    }
    if (typeof patch.editedAt === 'string') {
      next.editedAt = patch.editedAt;
    }
    if (typeof patch.transcript === 'string') {
      next.transcript = patch.transcript;
    }
    this.state.messages[idx] = next;
    this.flush();
    return next;
  }

  async consumeViewOnceMessage(
    chatId: string,
    messageId: string,
    viewerId: string,
  ): Promise<StoredMessage | null> {
    const idx = this.state.messages.findIndex((m) => m.id === messageId && m.chatId === chatId);
    if (idx === -1) return null;
    const msg = this.state.messages[idx];
    if (!msg.viewOnce) return null;

    const viewedBy = Array.isArray(msg.viewOnceViewedBy) ? [...msg.viewOnceViewedBy] : [];
    if (!viewedBy.includes(viewerId)) {
      viewedBy.push(viewerId);
    }

    const next: StoredMessage = {
      ...msg,
      viewOnceConsumed: true,
      viewOnceViewedBy: viewedBy,
    };
    delete next.mediaUrl;
    this.state.messages[idx] = next;
    this.flush();
    return next;
  }

  async updateLiveLocationMessage(
    chatId: string,
    messageId: string,
    senderId: string,
    patch: {
      latitude?: number;
      longitude?: number;
      locationName?: string;
      mapUrl?: string;
      liveUntil?: string;
    },
  ): Promise<StoredMessage | null> {
    const idx = this.state.messages.findIndex(
      (m) => m.id === messageId && m.chatId === chatId && m.senderId === senderId && m.type === 'location',
    );
    if (idx === -1) return null;
    const current = this.state.messages[idx];
    const next: StoredMessage = { ...current };
    if (typeof patch.latitude === 'number' && Number.isFinite(patch.latitude)) {
      next.latitude = patch.latitude;
    }
    if (typeof patch.longitude === 'number' && Number.isFinite(patch.longitude)) {
      next.longitude = patch.longitude;
    }
    if (typeof patch.locationName === 'string') {
      next.locationName = patch.locationName;
    }
    if (typeof patch.mapUrl === 'string') {
      next.mapUrl = patch.mapUrl;
    }
    if (typeof patch.liveUntil === 'string') {
      next.liveUntil = patch.liveUntil;
    }
    this.state.messages[idx] = next;
    this.flush();
    return next;
  }

  async toggleStarMessage(
    chatId: string,
    messageId: string,
    userId: string,
    star?: boolean,
  ): Promise<string[] | null> {
    const msg = this.state.messages.find((m) => m.id === messageId && m.chatId === chatId);
    if (!msg || this.isMessageExpired(msg)) return null;

    const current = Array.isArray(msg.starredByUserIds) ? [...msg.starredByUserIds] : [];
    const has = current.includes(userId);
    const shouldStar = typeof star === 'boolean' ? star : !has;

    if (shouldStar && !has) {
      current.push(userId);
    } else if (!shouldStar && has) {
      msg.starredByUserIds = current.filter((id) => id !== userId);
      this.flush();
      return msg.starredByUserIds;
    }
    msg.starredByUserIds = current;
    this.flush();
    return msg.starredByUserIds;
  }

  async deleteMessage(
    chatId: string,
    messageId: string,
    requesterId: string,
    allowModerator = false,
  ): Promise<boolean> {
    const idx = this.state.messages.findIndex(
      (m) =>
        m.id === messageId &&
        m.chatId === chatId &&
        (m.senderId === requesterId || allowModerator),
    );
    if (idx === -1) return false;
    this.state.messages.splice(idx, 1);
    const chat = this.state.chats.find((c) => c.id === chatId);
    if (chat && chat.pinnedMessageId === messageId) {
      delete chat.pinnedMessageId;
    }
    this.flush();
    return true;
  }

  async hideMessageForUser(
    chatId: string,
    messageId: string,
    userId: string,
  ): Promise<boolean> {
    const msg = this.state.messages.find(
      (m) => m.id === messageId && m.chatId === chatId,
    );
    if (!msg) return false;
    const hidden = Array.isArray(msg.hiddenForUserIds) ? [...msg.hiddenForUserIds] : [];
    if (!hidden.includes(userId)) {
      hidden.push(userId);
      msg.hiddenForUserIds = hidden;
    }
    if (Array.isArray(msg.starredByUserIds) && msg.starredByUserIds.includes(userId)) {
      msg.starredByUserIds = msg.starredByUserIds.filter((id) => id !== userId);
    }
    this.flush();
    return true;
  }

  async toggleMessageReaction(
    chatId: string,
    messageId: string,
    userId: string,
    emoji: string,
  ): Promise<MessageReactions | null> {
    const msg = this.state.messages.find(
      (m) => m.id === messageId && m.chatId === chatId && m.type !== 'call',
    );
    if (!msg) return null;

    const current: MessageReactions = {};
    let alreadyHadSame = false;

    if (msg.reactions) {
      for (const [key, users] of Object.entries(msg.reactions)) {
        if (!Array.isArray(users)) continue;
        if (key === emoji && users.includes(userId)) {
          alreadyHadSame = true;
        }
        const filtered = users.filter((uid) => uid !== userId);
        if (filtered.length > 0) {
          current[key] = filtered;
        }
      }
    }

    if (!alreadyHadSame) {
      current[emoji] = [...(current[emoji] || []), userId];
    }

    msg.reactions = Object.keys(current).length > 0 ? current : undefined;
    this.flush();
    return current;
  }

  async voteMessagePoll(
    chatId: string,
    messageId: string,
    userId: string,
    optionIds: string[],
  ): Promise<MessagePoll | null> {
    const msg = this.state.messages.find(
      (m) => m.id === messageId && m.chatId === chatId && m.type === 'poll' && m.poll,
    );
    if (!msg || !msg.poll || this.isMessageExpired(msg)) return null;

    const validIds = new Set(msg.poll.options.map((o) => o.id));
    let selected = Array.from(new Set(optionIds.filter((id) => validIds.has(id))));
    if (!msg.poll.multipleChoice && selected.length > 1) {
      selected = [selected[0]];
    }
    const selectedSet = new Set(selected);

    msg.poll = {
      ...msg.poll,
      options: msg.poll.options.map((opt) => {
        const withoutUser = opt.voterIds.filter((uid) => uid !== userId);
        return {
          ...opt,
          voterIds: selectedSet.has(opt.id) ? [...withoutUser, userId] : withoutUser,
        };
      }),
    };
    this.flush();
    return msg.poll;
  }

  async pruneExpiredMessages(): Promise<Array<{ chatId: string; messageId: string }>> {
    const nowMs = Date.now();
    const expired: Array<{ chatId: string; messageId: string }> = [];
    const kept: StoredMessage[] = [];
    for (const m of this.state.messages) {
      if (this.isMessageExpired(m, nowMs)) {
        expired.push({ chatId: m.chatId, messageId: m.id });
        const chat = this.state.chats.find((c) => c.id === m.chatId);
        if (chat && chat.pinnedMessageId === m.id) {
          delete chat.pinnedMessageId;
        }
      } else {
        kept.push(m);
      }
    }
    if (expired.length > 0) {
      this.state.messages = kept;
      this.flush();
    }
    return expired;
  }

  async markChatRead(
    chatId: string,
    userId: string,
    options?: { silent?: boolean },
  ): Promise<string[]> {
    const nowMs = Date.now();
    const updatedIds: string[] = [];
    const silent = options?.silent === true;
    for (const msg of this.state.messages) {
      const alreadyRead =
        msg.readBy.includes(userId) ||
        (Array.isArray(msg.silentReadBy) && msg.silentReadBy.includes(userId));
      if (
        msg.chatId === chatId &&
        !this.isMessageExpired(msg, nowMs) &&
        !alreadyRead &&
        (!Array.isArray(msg.hiddenForUserIds) || !msg.hiddenForUserIds.includes(userId))
      ) {
        if (silent) {
          msg.silentReadBy = Array.isArray(msg.silentReadBy) ? [...msg.silentReadBy, userId] : [userId];
        } else {
          msg.readBy.push(userId);
        }
        updatedIds.push(msg.id);
      }
    }
    if (updatedIds.length > 0) {
      this.flush();
    }
    return updatedIds;
  }

  async getScheduledMessagesForChat(
    chatId: string,
    senderId: string,
  ): Promise<StoredScheduledMessage[]> {
    return this.state.scheduledMessages
      .filter((s) => s.chatId === chatId && s.senderId === senderId)
      .sort((a, b) => Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor));
  }

  async addScheduledMessage(item: StoredScheduledMessage): Promise<StoredScheduledMessage> {
    this.state.scheduledMessages.push(item);
    this.flush();
    return item;
  }

  async deleteScheduledMessage(
    chatId: string,
    scheduledId: string,
    requesterId: string,
    allowModerator = false,
  ): Promise<boolean> {
    const idx = this.state.scheduledMessages.findIndex(
      (s) =>
        s.id === scheduledId &&
        s.chatId === chatId &&
        (s.senderId === requesterId || allowModerator),
    );
    if (idx === -1) return false;
    this.state.scheduledMessages.splice(idx, 1);
    this.flush();
    return true;
  }

  async popDueScheduledMessages(nowIso: string): Promise<StoredScheduledMessage[]> {
    const nowMs = Date.parse(nowIso);
    const due: StoredScheduledMessage[] = [];
    const remaining: StoredScheduledMessage[] = [];
    for (const item of this.state.scheduledMessages) {
      const targetMs = Date.parse(item.scheduledFor);
      if (Number.isFinite(targetMs) && targetMs <= nowMs) {
        due.push(item);
      } else {
        remaining.push(item);
      }
    }
    if (due.length > 0) {
      this.state.scheduledMessages = remaining;
      this.flush();
    }
    return due.sort((a, b) => Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor));
  }

  async getStoryById(storyId: string): Promise<StoredStory | null> {
    const story = this.state.stories.find((s) => s.id === storyId) ?? null;
    if (!story) return null;
    const expMs = Date.parse(story.expiresAt);
    if (Number.isFinite(expMs) && expMs <= Date.now()) return null;
    return story;
  }

  async getActiveStoriesForUsers(userIds: string[]): Promise<StoredStory[]> {
    const nowMs = Date.now();
    const allowed = new Set(userIds);
    const active: StoredStory[] = [];
    let hadExpired = false;
    const kept: StoredStory[] = [];

    for (const s of this.state.stories) {
      const expMs = Date.parse(s.expiresAt);
      if (Number.isFinite(expMs) && expMs <= nowMs) {
        hadExpired = true;
        continue;
      }
      kept.push(s);
      if (allowed.has(s.userId)) {
        active.push(s);
      }
    }

    if (hadExpired) {
      this.state.stories = kept;
      this.flush();
    }

    return active.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async createStory(story: StoredStory): Promise<StoredStory> {
    const nowMs = Date.now();
    this.state.stories = this.state.stories.filter((s) => {
      const expMs = Date.parse(s.expiresAt);
      return !Number.isFinite(expMs) || expMs > nowMs;
    });
    this.state.stories.push(story);
    this.flush();
    return story;
  }

  async markStoryViewed(storyId: string, userId: string): Promise<StoredStory | null> {
    const story = this.state.stories.find((s) => s.id === storyId);
    if (!story) return null;
    const expMs = Date.parse(story.expiresAt);
    if (Number.isFinite(expMs) && expMs <= Date.now()) return null;

    if (!story.viewerIds.includes(userId) && story.userId !== userId) {
      story.viewerIds.push(userId);
      this.flush();
    }
    return story;
  }

  async deleteStory(storyId: string, userId: string): Promise<boolean> {
    const idx = this.state.stories.findIndex((s) => s.id === storyId && s.userId === userId);
    if (idx === -1) return false;
    this.state.stories.splice(idx, 1);
    this.flush();
    return true;
  }

  async savePushSubscription(
    sub: Omit<PushSubscriptionRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<PushSubscriptionRecord> {
    const now = new Date().toISOString();
    const existingIdx = this.state.pushSubscriptions.findIndex((s) => s.endpoint === sub.endpoint);
    if (existingIdx !== -1) {
      const updated: PushSubscriptionRecord = {
        ...this.state.pushSubscriptions[existingIdx],
        userId: sub.userId,
        keys: sub.keys,
        lang: sub.lang,
        userAgent: sub.userAgent,
        updatedAt: now,
      };
      this.state.pushSubscriptions[existingIdx] = updated;
      this.flush();
      return updated;
    }

    const created: PushSubscriptionRecord = {
      id: crypto.randomUUID(),
      userId: sub.userId,
      endpoint: sub.endpoint,
      keys: sub.keys,
      lang: sub.lang,
      userAgent: sub.userAgent,
      createdAt: now,
      updatedAt: now,
    };
    this.state.pushSubscriptions.push(created);

    // Cap stored devices per user at 20 (prune oldest)
    const userSubs = this.state.pushSubscriptions
      .filter((s) => s.userId === sub.userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    if (userSubs.length > 20) {
      const keepIds = new Set(userSubs.slice(0, 20).map((s) => s.id));
      this.state.pushSubscriptions = this.state.pushSubscriptions.filter(
        (s) => s.userId !== sub.userId || keepIds.has(s.id),
      );
    }

    this.flush();
    return created;
  }

  async deletePushSubscriptionByEndpoint(endpoint: string, userId?: string): Promise<boolean> {
    const before = this.state.pushSubscriptions.length;
    this.state.pushSubscriptions = this.state.pushSubscriptions.filter((s) => {
      if (s.endpoint !== endpoint) return true;
      if (userId && s.userId !== userId) return true;
      return false;
    });
    const changed = this.state.pushSubscriptions.length !== before;
    if (changed) {
      this.flush();
    }
    return changed;
  }

  async getPushSubscriptionsForUser(userId: string): Promise<PushSubscriptionRecord[]> {
    return this.state.pushSubscriptions.filter((s) => s.userId === userId);
  }

  async getCustomStickersForUser(ownerId: string): Promise<StoredCustomSticker[]> {
    return this.state.customStickers
      .filter((s) => s.ownerId === ownerId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getCustomStickerById(stickerId: string): Promise<StoredCustomSticker | null> {
    return this.state.customStickers.find((s) => s.id === stickerId) ?? null;
  }

  async createCustomSticker(sticker: StoredCustomSticker): Promise<StoredCustomSticker> {
    this.state.customStickers.push(sticker);
    this.flush();
    return sticker;
  }

  async deleteCustomSticker(stickerId: string, ownerId: string): Promise<boolean> {
    const idx = this.state.customStickers.findIndex(
      (s) => s.id === stickerId && s.ownerId === ownerId,
    );
    if (idx === -1) return false;
    this.state.customStickers.splice(idx, 1);
    this.flush();
    return true;
  }

  async getUserSessions(userId: string): Promise<StoredUserSession[]> {
    return (this.state.userSessions || [])
      .filter((s) => s.userId === userId)
      .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));
  }

  async upsertUserSession(session: StoredUserSession): Promise<StoredUserSession> {
    if (!Array.isArray(this.state.userSessions)) {
      this.state.userSessions = [];
    }
    const idx = this.state.userSessions.findIndex((s) => s.id === session.id);
    if (idx !== -1) {
      this.state.userSessions[idx] = session;
    } else {
      this.state.userSessions.push(session);
      const userSessions = this.state.userSessions
        .filter((s) => s.userId === session.userId)
        .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));
      if (userSessions.length > 25) {
        const keepIds = new Set(userSessions.slice(0, 25).map((s) => s.id));
        this.state.userSessions = this.state.userSessions.filter(
          (s) => s.userId !== session.userId || keepIds.has(s.id),
        );
      }
    }
    this.flush();
    return session;
  }

  async touchUserSession(sessionId: string, lastActiveAt: string): Promise<void> {
    if (!Array.isArray(this.state.userSessions)) return;
    const target = this.state.userSessions.find((s) => s.id === sessionId);
    if (!target) return;
    if (Date.parse(lastActiveAt) - Date.parse(target.lastActiveAt) < 60_000) {
      return;
    }
    target.lastActiveAt = lastActiveAt;
    this.flush();
  }

  async deleteUserSession(userId: string, sessionId: string): Promise<boolean> {
    if (!Array.isArray(this.state.userSessions)) return false;
    const before = this.state.userSessions.length;
    this.state.userSessions = this.state.userSessions.filter(
      (s) => !(s.userId === userId && s.id === sessionId),
    );
    const changed = this.state.userSessions.length !== before;
    if (changed) {
      this.flush();
    }
    return changed;
  }

  async deleteOtherUserSessions(userId: string, keepSessionId?: string): Promise<string[]> {
    if (!Array.isArray(this.state.userSessions)) return [];
    const removedIds: string[] = [];
    this.state.userSessions = this.state.userSessions.filter((s) => {
      if (s.userId === userId && (!keepSessionId || s.id !== keepSessionId)) {
        removedIds.push(s.id);
        return false;
      }
      return true;
    });
    if (removedIds.length > 0) {
      this.flush();
    }
    return removedIds;
  }

  async createFeedback(item: StoredFeedbackItem): Promise<StoredFeedbackItem> {
    if (!Array.isArray(this.state.feedbackItems)) {
      this.state.feedbackItems = [];
    }
    this.state.feedbackItems.push(item);
    if (this.state.feedbackItems.length > 500) {
      this.state.feedbackItems = this.state.feedbackItems.slice(-500);
    }
    this.flush();
    return item;
  }

  async getFeedbackForUser(userId: string): Promise<StoredFeedbackItem[]> {
    return (this.state.feedbackItems || [])
      .filter((f) => f.userId === userId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 30);
  }

  async getBroadcastListsForUser(ownerId: string): Promise<StoredBroadcastList[]> {
    return (this.state.broadcastLists || [])
      .filter((b) => b.ownerId === ownerId)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  async getBroadcastListById(id: string): Promise<StoredBroadcastList | null> {
    return (this.state.broadcastLists || []).find((b) => b.id === id) ?? null;
  }

  async createBroadcastList(list: StoredBroadcastList): Promise<StoredBroadcastList> {
    if (!Array.isArray(this.state.broadcastLists)) {
      this.state.broadcastLists = [];
    }
    this.state.broadcastLists.push(list);
    this.flush();
    return list;
  }

  async updateBroadcastList(
    id: string,
    ownerId: string,
    patch: { title?: string; recipientIds?: string[] },
  ): Promise<StoredBroadcastList | null> {
    if (!Array.isArray(this.state.broadcastLists)) return null;
    const idx = this.state.broadcastLists.findIndex((b) => b.id === id && b.ownerId === ownerId);
    if (idx === -1) return null;
    const current = this.state.broadcastLists[idx];
    const next: StoredBroadcastList = {
      ...current,
      ...(typeof patch.title === 'string' ? { title: patch.title } : {}),
      ...(Array.isArray(patch.recipientIds)
        ? { recipientIds: Array.from(new Set(patch.recipientIds)) }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    this.state.broadcastLists[idx] = next;
    this.flush();
    return next;
  }

  async deleteBroadcastList(id: string, ownerId: string): Promise<boolean> {
    if (!Array.isArray(this.state.broadcastLists)) return false;
    const idx = this.state.broadcastLists.findIndex((b) => b.id === id && b.ownerId === ownerId);
    if (idx === -1) return false;
    this.state.broadcastLists.splice(idx, 1);
    this.flush();
    return true;
  }

  async getCommunitiesForUser(userId: string): Promise<StoredCommunity[]> {
    return (this.state.communities || [])
      .filter((c) => c.memberIds.includes(userId) || c.ownerId === userId)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  async getAllCommunities(query = ''): Promise<StoredCommunity[]> {
    const q = query.trim().toLowerCase();
    return (this.state.communities || [])
      .filter((c) => {
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.memberIds.length - a.memberIds.length || a.title.localeCompare(b.title))
      .slice(0, 50);
  }

  async getCommunityById(id: string): Promise<StoredCommunity | null> {
    return (this.state.communities || []).find((c) => c.id === id) ?? null;
  }

  async createCommunity(community: StoredCommunity): Promise<StoredCommunity> {
    if (!Array.isArray(this.state.communities)) {
      this.state.communities = [];
    }
    this.state.communities.push(community);
    this.flush();
    return community;
  }

  async updateCommunity(
    id: string,
    patch: { title?: string; description?: string; adminIds?: string[] },
  ): Promise<StoredCommunity | null> {
    if (!Array.isArray(this.state.communities)) return null;
    const idx = this.state.communities.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const current = this.state.communities[idx];
    const next: StoredCommunity = {
      ...current,
      ...(typeof patch.title === 'string' ? { title: patch.title } : {}),
      ...(typeof patch.description === 'string' ? { description: patch.description } : {}),
      ...(Array.isArray(patch.adminIds) ? { adminIds: Array.from(new Set(patch.adminIds)) } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.state.communities[idx] = next;
    this.flush();
    return next;
  }

  async addGroupToCommunity(communityId: string, chatId: string): Promise<StoredCommunity | null> {
    if (!Array.isArray(this.state.communities)) return null;
    const idx = this.state.communities.findIndex((c) => c.id === communityId);
    const chat = this.state.chats.find((ch) => ch.id === chatId);
    if (idx === -1 || !chat) return null;

    const current = this.state.communities[idx];
    const nextGroups = current.groupIds.includes(chatId)
      ? current.groupIds
      : [...current.groupIds, chatId];
    const nextMembers = Array.from(new Set([...current.memberIds, ...chat.participantIds]));
    this.state.communities[idx] = {
      ...current,
      groupIds: nextGroups,
      memberIds: nextMembers,
      updatedAt: new Date().toISOString(),
    };
    chat.communityId = communityId;
    this.flush();
    return this.state.communities[idx];
  }

  async joinCommunity(communityId: string, userId: string): Promise<StoredCommunity | null> {
    if (!Array.isArray(this.state.communities)) return null;
    const idx = this.state.communities.findIndex((c) => c.id === communityId);
    if (idx === -1) return null;
    const current = this.state.communities[idx];
    if (!current.memberIds.includes(userId)) {
      this.state.communities[idx] = {
        ...current,
        memberIds: [...current.memberIds, userId],
        updatedAt: new Date().toISOString(),
      };
      this.flush();
    }
    return this.state.communities[idx];
  }

  async deleteCommunity(id: string): Promise<boolean> {
    if (!Array.isArray(this.state.communities)) return false;
    const idx = this.state.communities.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    this.state.communities.splice(idx, 1);
    for (const chat of this.state.chats) {
      if (chat.communityId === id) {
        delete chat.communityId;
      }
    }
    this.flush();
    return true;
  }
}
