import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
// P7.7: een open scherm dat elke paar seconden pollt, schrijft niet bij iedere aanvraag naar D1.
test('Apparaat-laatst-gezien wordt hoogstens eens per 5 minuten bijgewerkt',async()=>{
 const a=await app();
 try{
  const c={cookie:a.cookies.supervisor+'; pb_device='+a.devices.supervisor};
  await a.request('/api/notifications/unread',c);
  const row=()=>a.DB.prepare('SELECT m.last_seen_at AS t FROM pb_device_metadata m JOIN pb_devices d ON d.id=m.device_id JOIN user_accounts u ON u.id=d.user_id WHERE u.person_id=?').bind('person-0').first();
  const first=(await row())?.t;assert.ok(first,'eerste aanvraag registreert het apparaat');
  await a.DB.prepare('UPDATE pb_device_metadata SET last_seen_at=?').bind(first-60000).run();
  await a.request('/api/notifications/unread',c);
  assert.equal((await row()).t,first-60000,'binnen 5 minuten geen nieuwe schrijfactie');
  await a.DB.prepare('UPDATE pb_device_metadata SET last_seen_at=?').bind(first-301000).run();
  await a.request('/api/notifications/unread',c);
  assert.ok((await row()).t>=first,'na 5 minuten wel bijgewerkt');
 }finally{await a.close();}
});
