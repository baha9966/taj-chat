# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Rate-Limit IP Spoofing | `server.ts` | 477–481 | `getClientIp` manually read the leftmost `X-Forwarded-For` header value even though Express `trust proxy` was already configured, allowing any client to bypass IP rate limits with a forged header. | High | Fixed | Removed manual `X-Forwarded-For` parsing and switched to `req.ip \|\| req.socket?.remoteAddress`, honoring Express's trusted right-hand proxy boundary. |
| Session Revocation After Restart | `server.ts`, `server/auth.ts` | 950–954, 5178–5183 | Auth middleware and WebSocket verification skipped the active-session check whenever `existingSessions.length === 0`. Logging out of the last active device followed by a server restart could reactivate an unrevoked token, and the in-memory revocation store grew without expiration pruning. | High | Fixed | Enforced strict `existingSessions.some((s) => s.id === session.jti)` presence checks on both HTTP and WebSocket auth, replaced the unbounded revocation set with a TTL-pruning bounded map, and validated token claim types and `iat` bounds. |
| WebSocket Credential Exposure & Origin Hijack | `server.ts`, `src/App.tsx` | 5133–5242, 972–998 | WebSocket connections sent the long-lived session token in the `/ws?token=...` query string (exposing it in proxy logs and browser history) and did not verify the `Origin` header during upgrade. | High | Fixed | Verified `Origin` against the request host on `/ws` upgrades, replaced URL-token auth with a 5-second-timeout first-frame `{ type: 'auth', payload: { token } }` handshake, and triggered client sync upon `{ type: 'connected' }`. |
| Login Timing Oracle & CPU Stall | `server.ts`, `server/auth.ts` | 1189–1205 | Login skipped password hashing when an account did not exist, leaking account existence via response latency, and lacked an upper length limit before running `scryptSync`. | Medium | Fixed | Added a 256-character password length guard on login and ran constant-cost `verifyPassword` against a dynamic startup `DUMMY_PASSWORD_HASH` for missing or directory-only accounts. |
| Call ID Hijack & Signaling Flood | `server.ts` | 5310–5325 | `call:invite` accepted unvalidated `callId` strings without checking `activeCalls.has(callId)` or per-user invite rate limits, allowing a malicious caller to overwrite or disrupt an existing call state entry. | Medium | Fixed | Enforced strict `^[a-zA-Z0-9_-]{8,64}$` validation on `callId`, rejected duplicate IDs already present in `activeCalls`, and added per-user `callInviteLimiter` throttling. |
| Upload Content-Type & Polyglot Validation | `server.ts` | 285–419, 4817–4972 | Upload endpoints trusted client-declared `data:` or header MIME types without checking file signatures or rejecting disguised `<svg>` / `<script>` / HTML content. | Medium | Fixed | Added `validateUploadedMediaBytes` verifying magic-byte headers across images, audio, video, PDFs, and archives while rejecting HTML/SVG signatures in binary uploads across `/api/media`, `/api/media/file`, and `/api/stickers`. |
| Private Media Proxy Caching & Broadcast URL Hygiene | `server.ts` | 4282, 5015–5024 | `/api/media/:filename` returned `Cache-Control: public` (allowing shared proxy caching of private files), and `/api/broadcasts/:id/send` persisted invalid `mediaUrl` strings even when fallback message type was `text`. | Medium | Fixed | Switched `/api/media/:filename` to `Cache-Control: private, max-age=31536000, immutable` with `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`, and restricted broadcast `mediaUrl` storage strictly to `msgType === 'image'`. |
| Password Recovery, Phone Bind & OTP Memory Hardening | `server.ts`, `server/sms.ts` | 568–577, 1250–1255, 1856–1988, 22–98 | Password reset request/confirm, phone bind/verify, and QR status polling lacked dedicated rate limiters, OTP maps lacked periodic expiration pruning, and production logs still emitted plaintext OTP codes. | Medium | Fixed | Added `resetRequestIpLimiter`, `resetConfirmIpLimiter`, `phoneBindLimiter`, and `qrPollIpLimiter`, added bounded TTL cleanup in `OtpManager`, and redacted OTP codes from production server logs. |
| Story Audience & Viewer Privacy | `server.ts` | 2326–2425 | Any signed-in user with a story ID could record views outside the author's contacts/chats or while blocked, and non-authors received the full `viewerIds` list. | Medium | Fixed | Added audience and block verification before recording views and filtered `viewerIds` via `sanitizeStoryForViewer`. |
| Device PIN Key Derivation & Lockout | `src/components/PinLockModal.tsx` | 6–180 | The 4-digit PIN lock used single-pass SHA-256 with a static prefix and allowed unlimited attempts. | Medium | Fixed | Upgraded PIN storage to salted PBKDF2-SHA256 (`100,000` iterations bound to `userId`) and enforced a 30-second cooldown after 5 failed attempts. |
| Firestore Rules List & Owner Checks | `firestore.rules` | 26–128 | Array checks only inspected index `0` of `mutedChatIds`, did not explicitly exclude anonymous auth, and relied on path checks without `existing().ownerId`. | Medium | Fixed | Added `isVerifiedUser()`, multi-element `isValidMutedChatList`, length bounds, and explicit `existing().ownerId` ownership checks. |

### Additional Safeguards Added
| Area | File | How It's Protected |
|---|---|---|
| Security Headers, CSP & Auth No-Store | `server.ts` | Enforced `Content-Security-Policy` (scoped to app origin, Cloud Firestore, Firebase Auth, Google Fonts, and OpenStreetMap embeds), HTTPS `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cache-Control: no-store` on `/api/auth/*` endpoints. |
| Client Link & Media URL Sanitization | `src/components/HelpFeedbackModal.tsx`, `src/components/ChatMediaGalleryModal.tsx`, `src/components/ChatWindow.tsx` | Validated email syntax on `mailto:` support links, `/api/media/` paths on file downloads, and `https://www.openstreetmap.org/` prefixes on location map links. |
| Reverse-Proxy Deployment Templates | `deploy/nginx.conf`, `deploy/Caddyfile` | Added `server_tokens off`, `-Server`, HSTS, `X-Content-Type-Options`, and `Referrer-Policy` headers for production self-hosting. |
| Brute-Force & WebSocket Flood Limits | `server.ts` | Enforced sliding-window limiters across login, registration, messaging, uploads, AI helpers, feedback, calls, and `256 KB` WebSocket payload caps. |
| Automatic PIN Idle Lock | `src/App.tsx` | Locks the app after 5 minutes of inactivity outside active calls. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firestore Rules Default Deny & Timestamp Integrity | `firestore.rules` | Top-level catch-all denies all unspecified paths; `createdAt` and `updatedAt` match `request.time`; `ownerId` and `createdAt` remain immutable on update. |
| Auth Tokens & Passwords | `server/auth.ts`, `src/api/client.ts` | Passwords use random salts with `scryptSync` and timing-safe comparison; HMAC-SHA256 session tokens live only in JavaScript memory (`Bearer` header), never in browser storage. |
| File Upload Confinement | `server.ts` | Filenames are replaced with `crypto.randomUUID()` + allowlisted extensions and verified with `path.resolve` + `UPLOADS_DIR + path.sep` confinement. |

## PoC Verification

### Rate-Limit IP Spoofing Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Trusted Proxy Header Spoofing |
| Impact | High |
| Affected File | `server.ts:477-481` |
| Test Scenario | Attacker sends rapid `POST /api/auth/login` requests while rotating a forged `X-Forwarded-For` header value on each request. |

#### How It Was Fixed
Removed manual parsing of the leftmost `X-Forwarded-For` entry in `getClientIp` and relied directly on `req.ip`, which uses Express's `trust proxy: 1` right-to-left proxy boundary.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends `POST /api/auth/login` with spoofed header `X-Forwarded-For: 203.0.113.99` | Express resolves `req.ip` from the real socket/nearest trusted proxy at `server.ts:478` |
| 2 | `loginIpLimiter.check(clientIp)` tracks attempts against the true client IP key | Forged leftmost header is ignored |
| 3 | Once `loginIpLimiter` exceeds 35 failed attempts in 10 minutes | Endpoint returns `429 RATE_LIMITED_LOGIN` — **Handled Safely** |

### Session Revocation Bypass After Logout & Restart
#### Summary
| Field | Value |
|---|---|
| Issue Type | Improper Session Invalidation Across Restarts |
| Impact | High |
| Affected File | `server.ts:950-954`, `server.ts:5178-5183` |
| Test Scenario | User logs out of their only active session, the server restarts (clearing in-memory revocation lists), and a captured Bearer token from that prior session is replayed. |

#### How It Was Fixed
Removed the `existingSessions.length > 0 &&` guard so every authenticated HTTP request and WebSocket auth frame strictly requires the token's `jti` to still exist in persisted user sessions.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends the old Bearer token on `GET /api/chats` after server restart | `requireAuth` validates the HMAC signature and loads persisted sessions at `server.ts:950` |
| 2 | `existingSessions.some((s) => s.id === session.jti)` evaluates to `false` even when `existingSessions` is empty | Enters invalidation branch at `server.ts:951` |
| 3 | Middleware aborts request processing | Returns `401 Session invalidated` — **Handled Safely** |

### WebSocket URL Token Leak & Cross-Site Origin Hijack
#### Summary
| Field | Value |
|---|---|
| Issue Type | Credential Exposure in Query String & Missing Origin Check |
| Impact | High |
| Affected File | `server.ts:5133-5242`, `src/App.tsx:972-998` |
| Test Scenario | A malicious page on `https://evil.example` opens a WebSocket connection to `/ws`, or an authenticated socket connects without query-string tokens. |

#### How It Was Fixed
Added `Origin`-vs-`Host` verification during the HTTP `/ws` upgrade handshake and moved WebSocket authentication out of the URL query string into a 5-second first-frame `{ type: 'auth', payload: { token } }` handshake.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Cross-origin page initiates WebSocket upgrade to `/ws` with `Origin: https://evil.example` | `server.on('upgrade')` compares `originHost` against `rawHost` at `server.ts:5136-5159` |
| 2 | Mismatched origin fails the check | Socket immediately writes `HTTP/1.1 403 Forbidden` and destroys the socket — **Handled Safely** |
| 3 | Same-origin client opens `/ws` without `?token=` and sends `{ type: 'auth', payload: { token } }` | `activateAuthenticatedSocket` verifies token and persisted session before enabling message handlers — **Handled Safely** |

### Disguised HTML/SVG Upload & Public Cache Exposure
#### Summary
| Field | Value |
|---|---|
| Issue Type | Content Sniffing Polyglot Upload & Shared Cache Exposure |
| Impact | Medium |
| Affected File | `server.ts:285-419`, `server.ts:4889`, `server.ts:5015-5024` |
| Test Scenario | Authenticated user uploads `<svg onload=alert(1)>` labeled as `image/png` to `/api/media`, or fetches an uploaded asset expecting proxy caching. |

#### How It Was Fixed
Added `validateUploadedMediaBytes` checking binary magic numbers and rejecting `<svg`/`<script`/`<html` payloads on non-text MIME types, and updated `/api/media/:filename` headers to `Cache-Control: private` with `X-Frame-Options: DENY`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends `data:image/png;base64,...` containing `<svg...>` bytes to `POST /api/media` | `validateUploadedMediaBytes` inspects prefix and PNG magic bytes at `server.ts:297-318` |
| 2 | Signature check returns `false` | Endpoint returns `400 UNSUPPORTED_MEDIA_TYPE` without writing to disk — **Handled Safely** |
| 3 | Valid uploaded media fetched via `GET /api/media/:filename` | Served with `Cache-Control: private`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `sandbox` CSP — **Handled Safely** |

### Call ID Hijack Prevention
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Identifier Overwriting Active Call State |
| Impact | Medium |
| Affected File | `server.ts:5310-5325` |
| Test Scenario | Authenticated user sends a `call:invite` WebSocket frame with an existing `callId` belonging to another active call or malformed characters. |

#### How It Was Fixed
Enforced `^[a-zA-Z0-9_-]{8,64}$` syntax validation, rejected `call:invite` if `activeCalls.has(callId)` is already true, and throttled call invites per user via `callInviteLimiter`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client emits `call:invite` with a duplicate or malformed `callId` | Handler runs `!/^[a-zA-Z0-9_-]{8,64}$/.test(callId) \|\| activeCalls.has(callId)` at `server.ts:5314` |
| 2 | Guard triggers before mutating `activeCalls` or notifying peers | Sends `call:unavailable` back to sender without touching existing call state — **Handled Safely** |
