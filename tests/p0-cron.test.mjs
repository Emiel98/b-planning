import test from 'node:test';

test('Back-upcron detecteert ontbrekende documenten, bundelt waarschuwingen en bewaart de vorige kopie',async()=>{
 await import('./qa-cron.mjs');
});
