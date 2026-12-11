// Конфигурация Capacitor для сборки iOS (App Store) и Android

const config = {
  appId: 'app.tajchat.messenger',
  appName: 'TajChat',
  webDir: '../dist',
  server: {
    url: 'https://mytajchat.com',
    cleartext: false,
  },
  ios: {
    contentInset: 'automatic',
    allowsLinkPreview: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
