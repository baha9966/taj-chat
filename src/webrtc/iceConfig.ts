import { fetchRtcConfig } from '../api/client';

/**
 * Базовый список STUN-серверов для прямого WebRTC-соединения.
 */
export const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

/**
 * Сюда можно добавить свой TURN-сервер вручную (или задать TURN_URL / TURN_USERNAME / TURN_CREDENTIAL
 * на сервере в .env, чтобы /api/rtc/config отдавал их автоматически),
 * если звонки должны стабильно проходить через строгий мобильный NAT / корпоративный firewall:
 *
 * export const CUSTOM_TURN_SERVERS: RTCIceServer[] = [
 *   {
 *     urls: 'turn:turn.example.com:3478',
 *     username: 'tajchat',
 *     credential: 'your-turn-secret',
 *   },
 * ];
 */
export const CUSTOM_TURN_SERVERS: RTCIceServer[] = [];

export async function getRtcConfiguration(): Promise<RTCConfiguration> {
  try {
    const res = await fetchRtcConfig();
    if (Array.isArray(res.iceServers) && res.iceServers.length > 0) {
      return {
        iceServers: [...res.iceServers, ...CUSTOM_TURN_SERVERS],
        iceCandidatePoolSize: 4,
      };
    }
  } catch {
    // Fallback to default public STUN + custom TURN servers
  }
  return {
    iceServers: [...DEFAULT_STUN_SERVERS, ...CUSTOM_TURN_SERVERS],
    iceCandidatePoolSize: 4,
  };
}
