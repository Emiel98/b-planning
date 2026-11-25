import { generateVapidKeys } from '@mmmike/web-push/vapid';

const { publicKey, privateKey } = await generateVapidKeys();
console.log('Voeg deze twee waarden toe bij Cloudflare → Worker → Settings → Variables and Secrets:');
console.log('VAPID_PUBLIC_KEY=' + publicKey);
console.log('VAPID_PRIVATE_KEY=' + privateKey);
console.log('\nBewaar de private key alleen in Cloudflare Secret. Niet committen of delen.');
