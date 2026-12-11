import crypto from 'crypto';
import { createRequire } from 'module';
import type {
  CallMediaType,
  DatabaseAdapter,
  NotificationLanguage,
  StoredMessage,
  StoredUser,
} from './db/adapter.ts';
import { normalizeNotificationSettings } from './db/adapter.ts';
import { getServerSecrets } from './secrets.ts';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');

interface PushLabels {
  newMessageGeneric: string;
  photoLabel: string;
  voiceLabel: string;
  videoNoteLabel: string;
  fileLabel: string;
  locationLabel: string;
  pollLabel: string;
  incomingVoiceCall: string;
  incomingVideoCall: string;
  missedCallTitle: string;
  acceptCall: string;
  declineCall: string;
}

const PUSH_LABELS: Record<NotificationLanguage, PushLabels> = {
  ru: {
    newMessageGeneric: 'Новое сообщение',
    photoLabel: 'Фото',
    voiceLabel: 'Голосовое сообщение',
    videoNoteLabel: 'Видеосообщение',
    fileLabel: 'Файл',
    locationLabel: 'Геолокация',
    pollLabel: 'Опрос',
    incomingVoiceCall: 'Входящий голосовой звонок',
    incomingVideoCall: 'Входящий видеозвонок',
    missedCallTitle: 'Пропущенный звонок',
    acceptCall: 'Принять',
    declineCall: 'Отклонить',
  },
  tj: {
    newMessageGeneric: 'Паёми нав',
    photoLabel: 'Сурат',
    voiceLabel: 'Паёми овозӣ',
    videoNoteLabel: 'Видеопаём',
    fileLabel: 'Файл',
    locationLabel: 'Макон',
    pollLabel: 'Пурсиш',
    incomingVoiceCall: 'Занги овозии воридотӣ',
    incomingVideoCall: 'Занги видеоии воридотӣ',
    missedCallTitle: 'Занги беҷавоб',
    acceptCall: 'Қабул',
    declineCall: 'Рад',
  },
  en: {
    newMessageGeneric: 'New message',
    photoLabel: 'Photo',
    voiceLabel: 'Voice message',
    videoNoteLabel: 'Video message',
    fileLabel: 'File',
    locationLabel: 'Location',
    pollLabel: 'Poll',
    incomingVoiceCall: 'Incoming voice call',
    incomingVideoCall: 'Incoming video call',
    missedCallTitle: 'Missed call',
    acceptCall: 'Accept',
    declineCall: 'Decline',
  },
  zh: {
    newMessageGeneric: '新消息',
    photoLabel: '图片',
    voiceLabel: '语音消息',
    videoNoteLabel: '视频消息',
    fileLabel: '文件',
    locationLabel: '位置',
    pollLabel: '投票',
    incomingVoiceCall: '语音来电',
    incomingVideoCall: '视频来电',
    missedCallTitle: '未接来电',
    acceptCall: '接听',
    declineCall: '拒绝',
  },
};

export interface PushManagerConfig {
  publicKey: string;
  configuredFromEnv: boolean;
}

export class WebPushService {
  private readonly db: DatabaseAdapter;
  private readonly publicKey: string;
  private readonly configuredFromEnv: boolean;
  private readonly actionHmacSecret: string;

  constructor(db: DatabaseAdapter) {
    this.db = db;
    const secrets = getServerSecrets();
    const subject = process.env.VAPID_SUBJECT?.trim() || 'mailto:admin@tajchat.local';

    this.publicKey = secrets.vapidPublicKey;
    this.configuredFromEnv = secrets.vapidFromEnv;
    webpush.setVapidDetails(subject, secrets.vapidPublicKey, secrets.vapidPrivateKey);

    if (!secrets.vapidFromEnv) {
      console.info(
        '[Taj Chat] VAPID keys loaded from DATA_DIR/.server-secrets.json (set VAPID_PUBLIC_KEY & VAPID_PRIVATE_KEY in env for multi-instance production).',
      );
    }

    this.actionHmacSecret = secrets.pushActionSecret;
  }

  getConfig(): PushManagerConfig {
    return {
      publicKey: this.publicKey,
      configuredFromEnv: this.configuredFromEnv,
    };
  }

  createCallDeclineToken(callId: string, calleeId: string): string {
    const exp = Date.now() + 120_000;
    const payload = `${callId}:${calleeId}:${exp}`;
    const sig = crypto.createHmac('sha256', this.actionHmacSecret).update(payload).digest('hex');
    return `${exp}.${calleeId}.${sig}`;
  }

  verifyCallDeclineToken(callId: string, token: string): { calleeId: string } | null {
    if (typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [expRaw, calleeId, sig] = parts;
    const exp = Number(expRaw);
    if (!Number.isFinite(exp) || Date.now() > exp || !calleeId || !sig) return null;

    const payload = `${callId}:${calleeId}:${exp}`;
    const expectedSig = crypto.createHmac('sha256', this.actionHmacSecret).update(payload).digest('hex');
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expectedSig, 'hex');
    if (a.length !== b.length || a.length === 0) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;
    return { calleeId };
  }

  private pickLang(user: StoredUser, subLang?: NotificationLanguage): NotificationLanguage {
    if (
      user.preferredLang === 'ru' ||
      user.preferredLang === 'tj' ||
      user.preferredLang === 'en' ||
      user.preferredLang === 'zh'
    ) {
      return user.preferredLang;
    }
    if (subLang === 'ru' || subLang === 'tj' || subLang === 'en' || subLang === 'zh') {
      return subLang;
    }
    return 'ru';
  }

  private formatMessageBody(
    message: StoredMessage,
    lang: NotificationLanguage,
    showMessageText: boolean,
  ): string {
    const labels = PUSH_LABELS[lang];
    if (!showMessageText) {
      return labels.newMessageGeneric;
    }
    if (message.type === 'image') {
      return message.text ? `${labels.photoLabel}: ${message.text.slice(0, 90)}` : labels.photoLabel;
    }
    if (message.type === 'voice') {
      return labels.voiceLabel;
    }
    if (message.type === 'video_note') {
      return labels.videoNoteLabel;
    }
    if (message.type === 'text') {
      return message.text.slice(0, 120) || labels.newMessageGeneric;
    }
    if (message.type === 'file') {
      return message.fileName ? `${labels.fileLabel}: ${message.fileName.slice(0, 80)}` : labels.fileLabel;
    }
    if (message.type === 'location') {
      return message.locationName
        ? `${labels.locationLabel}: ${message.locationName.slice(0, 80)}`
        : labels.locationLabel;
    }
    if (message.type === 'poll') {
      return message.poll?.question
        ? `${labels.pollLabel}: ${message.poll.question.slice(0, 90)}`
        : labels.pollLabel;
    }
    return labels.fileLabel;
  }

  private async deliverPayloadToUser(
    userId: string,
    buildPayload: (subLang: NotificationLanguage) => Record<string, unknown>,
    ttlSec = 86_400,
  ): Promise<void> {
    const subs = await this.db.getPushSubscriptionsForUser(userId);
    if (subs.length === 0) return;

    await Promise.all(
      subs.map(async (sub) => {
        const payload = JSON.stringify(buildPayload(sub.lang));
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            payload,
            { TTL: ttlSec },
          );
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: unknown }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await this.db.deletePushSubscriptionByEndpoint(sub.endpoint);
          }
        }
      }),
    );
  }

  async notifyNewMessage(params: {
    recipientUser: StoredUser;
    senderName: string;
    chatTitle?: string;
    message: StoredMessage;
  }): Promise<void> {
    const settings = normalizeNotificationSettings(params.recipientUser.notificationSettings);
    if (!settings.messages) return;
    if ((params.recipientUser.mutedChatIds || []).includes(params.message.chatId)) return;

    const unreadCount = await this.db.getTotalUnreadCountForUser(params.recipientUser.id);
    const title = params.chatTitle
      ? `${params.senderName} · ${params.chatTitle}`
      : params.senderName;

    await this.deliverPayloadToUser(params.recipientUser.id, (subLang) => {
      const lang = this.pickLang(params.recipientUser, subLang);
      return {
        kind: 'message',
        chatId: params.message.chatId,
        messageId: params.message.id,
        title,
        body: this.formatMessageBody(params.message, lang, settings.showMessageText),
        senderName: params.senderName,
        sound: settings.sound,
        unreadCount,
        lang,
        tag: `chat-${params.message.chatId}`,
      };
    });
  }

  async notifyIncomingCall(params: {
    calleeUser: StoredUser;
    callerUser: StoredUser;
    callId: string;
    chatId: string;
    mediaType: CallMediaType;
  }): Promise<void> {
    const settings = normalizeNotificationSettings(params.calleeUser.notificationSettings);
    if (!settings.calls) return;

    const unreadCount = await this.db.getTotalUnreadCountForUser(params.calleeUser.id);
    const declineToken = this.createCallDeclineToken(params.callId, params.calleeUser.id);

    await this.deliverPayloadToUser(
      params.calleeUser.id,
      (subLang) => {
        const lang = this.pickLang(params.calleeUser, subLang);
        const labels = PUSH_LABELS[lang];
        return {
          kind: 'call_incoming',
          callId: params.callId,
          chatId: params.chatId,
          mediaType: params.mediaType,
          title: params.callerUser.displayName,
          body: params.mediaType === 'video' ? labels.incomingVideoCall : labels.incomingVoiceCall,
          acceptLabel: labels.acceptCall,
          declineLabel: labels.declineCall,
          declineToken,
          sound: settings.sound,
          unreadCount,
          lang,
          tag: `call-${params.callId}`,
        };
      },
      45,
    );
  }

  async notifyMissedCall(params: {
    calleeUser: StoredUser;
    callerUser: StoredUser;
    chatId: string;
    callId: string;
  }): Promise<void> {
    const settings = normalizeNotificationSettings(params.calleeUser.notificationSettings);
    if (!settings.calls) return;

    const unreadCount = await this.db.getTotalUnreadCountForUser(params.calleeUser.id);

    await this.deliverPayloadToUser(params.calleeUser.id, (subLang) => {
      const lang = this.pickLang(params.calleeUser, subLang);
      const labels = PUSH_LABELS[lang];
      return {
        kind: 'call_missed',
        callId: params.callId,
        chatId: params.chatId,
        title: labels.missedCallTitle,
        body: params.callerUser.displayName,
        sound: settings.sound,
        unreadCount,
        lang,
        tag: `call-${params.callId}`,
      };
    });
  }
}
