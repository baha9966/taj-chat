# Пошаговый запуск Taj Chat в полноценный продакшен

---

## Шаг 1. Постоянный сервер + свой домен + HTTPS

### Вариант А — Свой VPS (Ubuntu 24.04) через Docker Compose (самый простой)
1. В DNS-настройках домена создайте A-запись `@` (и при желании `turn`) → IP вашего сервера.
2. Установите Docker и скопируйте проект на сервер (`/opt/tajchat`).
3. Подготовьте ключи и файл настроек:
   ```bash
   cp .env.example .env
   npm install
   npm run generate:keys
   ```
   Вставьте сгенерированные ключи в `.env`, а также задайте:
   - `NODE_ENV="production"`
   - `APP_URL="https://mytajchat.com"`
   - `DATA_DIR="/app/data"`
4. В файле `deploy/Caddyfile` уже прописан домен `mytajchat.com` (при смене домена отредактируйте его там).
5. Запустите мессенджер вместе с автоматическим HTTPS (Caddy сам получит SSL-сертификат Let's Encrypt):
   ```bash
   docker compose --profile proxy up -d --build
   ```
   Все данные и локальные файлы автоматически сохраняются в папке `./data` и не пропадают при перезапуске.

### Вариант Б — VPS через Node.js + PM2 + Caddy (без Docker)
1. Установите Node.js 22+, PM2 (`npm install -g pm2`) и `caddy`.
2. Заполните `.env` (сгенерируйте ключи командой `npm run generate:keys`), соберите проект и запустите:
   ```bash
   npm install
   npm run build
   pm2 start deploy/ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```
3. Скопируйте `deploy/Caddyfile` в `/etc/caddy/Caddyfile`, впишите свой домен и перезапустите `sudo systemctl reload caddy`.

### Вариант В — Облако (Railway / Google Cloud Run)
- Для **Railway** в корне уже лежит `railway.json` и `Dockerfile`: подключите репозиторий GitHub, добавьте Volume в `/data`, задайте `DATA_DIR=/data`, `NODE_ENV=production`, `APP_URL=https://ваш-домен` и ключи из `npm run generate:keys`.
- Для **Cloud Run** используйте `Dockerfile` и обязательно подключите облачное хранилище из Шага 2 (так как локальный диск Cloud Run эфемерный).

---

## Шаг 2. Постоянная база и облачное хранилище файлов (S3 / Cloudflare R2 / GCS)

Локальная база `tajchat-db.json` уже сохраняется атомарно в `DATA_DIR` (достаточно постоянного Volume на VPS или Railway).
Для хранения фото, видео, кружков и документов в облаке **Cloudflare R2**, **Amazon S3** или **Google Cloud Storage (S3 Interop)** пропишите в `.env`:

```env
S3_BUCKET="имя-бакета"
S3_ENDPOINT="https://<account_id>.r2.cloudflarestorage.com"   # для R2 (или оставьте пустым для AWS S3)
S3_REGION="auto"                                             # "auto" для R2 или ваш регион AWS/GCS
S3_ACCESS_KEY_ID="ваш_access_key"
S3_SECRET_ACCESS_KEY="ваш_secret_key"
S3_KEY_PREFIX="media"
S3_FORCE_PATH_STYLE="true"
```

Когда `S3_BUCKET` задан, сервер автоматически начинает сохранять и отдавать все загруженные медиафайлы через облако с поддержкой потоковой перемотки (`Range`) и защищёнными заголовками.

---

## Шаг 3. Реальная отправка кодов / SMS (сброс пароля и привязка номера)

В проекте встроены четыре шлюза (при `SMS_PROVIDER="auto"` проверяются в порядке: Telegram Gateway → Twilio → SMS.ru → Eskiz). Заполните один из вариантов в `.env`:

1. **Telegram Gateway** (быстрый и надёжный вариант для `+992` и любых стран, код приходит в Telegram):
   ```env
   SMS_PROVIDER="telegram"
   TELEGRAM_GATEWAY_TOKEN="ваш_токен_с_gateway.telegram.org"
   ```
2. **Twilio** (международные SMS, включая `+992` и `+7`):
   ```env
   SMS_PROVIDER="twilio"
   TWILIO_ACCOUNT_SID="AC..."
   TWILIO_AUTH_TOKEN="..."
   TWILIO_FROM_NUMBER="+1..."
   ```
3. **SMS.ru**:
   ```env
   SMS_PROVIDER="smsru"
   SMS_RU_API_ID="..."
   ```
4. **Eskiz** (преимущественно Узбекистан `+998`):
   ```env
   SMS_PROVIDER="eskiz"
   ESKIZ_EMAIL="ваш_email"
   ESKIZ_PASSWORD="ваш_пароль"
   ESKIZ_FROM="4546"
   ```

Если `SMS_PROVIDER` не настроен, в `NODE_ENV=production` код больше не показывается на экране браузера.

---

## Шаг 4. TURN-сервер для звонков (3G/4G и строгий NAT) + постоянные ключи

1. Сгенерируйте постоянные ключи один раз и пропишите их в `.env`:
   ```bash
   npm run generate:keys
   ```
   (Даже без `.env` сервер теперь автоматически сохраняет `AUTH_SECRET` и VAPID-ключи в `DATA_DIR/.server-secrets.json`, чтобы сессии и push-уведомления не слетали при перезапуске.)
2. Настройте TURN:
   - **Свой `coturn` через Docker Compose**: в `deploy/turnserver.conf` уже указан `turn.mytajchat.com` — впишите туда ваш секрет вместо `REPLACE_WITH_TURN_STATIC_AUTH_SECRET`, откройте порты `3478/udp`, `3478/tcp`, `5349/tcp`, `49152-65535/udp`, запустите `docker compose --profile proxy --profile turn up -d`, и в `.env` укажите:
     ```env
     TURN_URLS="turn:turn.mytajchat.com:3478?transport=udp,turn:turn.mytajchat.com:3478?transport=tcp"
     TURN_STATIC_AUTH_SECRET="такой_же_секрет_как_в_turnserver.conf"
     ```
   - **Готовый сервис Metered.ca**:
     ```env
     METERED_DOMAIN="yourapp.metered.live"
     METERED_SECRET_KEY="ваш_api_ключ"
     ```

---

## Шаг 5. Публикация на телефоны и компьютеры

Подробная инструкция по установке PWA, сборке Android `.aab` (Google Play / Bubblewrap) и iOS-приложения (App Store / Capacitor) находится в файле [`MOBILE_RELEASE.md`](./MOBILE_RELEASE.md).
