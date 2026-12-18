import crypto from 'crypto';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

const vapid = webpush.generateVAPIDKeys();
const authSecret = crypto.randomBytes(32).toString('hex');
const pushActionSecret = crypto.randomBytes(32).toString('hex');
const turnStaticAuthSecret = crypto.randomBytes(32).toString('hex');

console.log('# Скопируйте эти ключи в ваш .env или Secrets панели хостинга (не делитесь ими публично):');
console.log(`AUTH_SECRET="${authSecret}"`);
console.log(`PUSH_ACTION_SECRET="${pushActionSecret}"`);
console.log(`VAPID_PUBLIC_KEY="${vapid.publicKey}"`);
console.log(`VAPID_PRIVATE_KEY="${vapid.privateKey}"`);
console.log(`TURN_STATIC_AUTH_SECRET="${turnStaticAuthSecret}"`);
