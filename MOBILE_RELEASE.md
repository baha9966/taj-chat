# Публикация Taj Chat на телефоны и компьютеры

## 1. Установка без магазинов (PWA — работает сразу после подключения домена HTTPS)

1. Откройте ваш сайт `https://ваш-домен` в браузере:
   - **Android (Chrome)**: меню `⋮` → **«Установить приложение»**.
   - **iPhone / iPad (Safari)**: кнопка **«Поделиться»** → **«На экран Домой»**.
   - **ПК (Chrome / Edge)**: значок установки в правой части адресной строки.
2. Иконка и Service Worker уже настроены автоматически (`vite-plugin-pwa`, `public/pwa-*.png`, `public/apple-touch-icon.png`).

---

## 2. Google Play (Android через Bubblewrap / TWA)

Готовый шаблон лежит в `mobile/twa-manifest.json`, а сервер уже отдаёт `/.well-known/assetlinks.json`.

1. Установите JDK 17+ и Bubblewrap CLI:
   ```bash
   npm install -g @bubblewrap/cli
   ```
2. В `mobile/twa-manifest.json` уже прописан домен `mytajchat.com` (при необходимости обновите `packageId`, например `app.tajchat.messenger`).
3. Соберите `.aab` для Google Play:
   ```bash
   cd mobile
   bubblewrap build
   ```
   При первом запуске `bubblewrap` создаст ключ подписи `android.keystore` и выведет отпечаток **SHA-256**.
4. Пропишите этот отпечаток и имя пакета в `.env` на вашем сервере:
   ```env
   ANDROID_APP_PACKAGE_NAME="app.tajchat.messenger"
   ANDROID_SHA256_CERT_FINGERPRINTS="AA:BB:CC:..."
   ```
   После этого проверьте `https://ваш-домен/.well-known/assetlinks.json` — там появится ваш пакет, и браузерная строка в Android-приложении исчезнет.
5. Загрузите готовый `.aab` в **Google Play Console** (требуется аккаунт разработчика Google Play).

---

## 3. App Store (iPhone / iPad через Capacitor)

Готовый шаблон лежит в `mobile/capacitor.config.ts`. Сборка iOS-приложения выполняется на Mac с Xcode (требуется аккаунт Apple Developer).

1. Соберите веб-версию в корне проекта:
   ```bash
   npm run build
   ```
2. В отдельной рабочей папке (или в папке `mobile`) установите Capacitor и добавьте платформу iOS:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/ios
   npx cap add ios
   ```
   Убедитесь, что в `mobile/capacitor.config.ts` указан ваш боевой домен (`https://ваш-домен`) и нужные разрешения камеры/микрофона в `ios/App/App/Info.plist`:
   - `NSCameraUsageDescription`
   - `NSMicrophoneUsageDescription`
   - `NSPhotoLibraryUsageDescription`
   - `NSLocationWhenInUseUsageDescription`
3. Откройте проект в Xcode и отправьте в App Store Connect:
   ```bash
   npx cap sync ios
   npx cap open ios
   ```
   В Xcode выберите **Product → Archive → Distribute App → App Store Connect**.
