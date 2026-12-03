import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {base32,totp,encryptSecret,decryptSecret,newTotpSecret,recoveryHash,verifyMfa} from '../security.js';
const withApp=fn=>async()=>{const a=await app();try{await fn(a);}finally{await a.close();}};
test('TOTP matches all RFC 6238 SHA1 reference vectors',async()=>{
 const key=base32(new TextEncoder().encode('12345678901234567890'));
 for(const [seconds,code]of [[59,'94287082'],[1111111109,'07081804'],[1111111111,'14050471'],[1234567890,'89005924'],[2000000000,'69279037'],[20000000000,'65353130']])assert.equal(await totp(key,seconds*1000,8),code);
});
test('Encrypted MFA secret is bound to the subject and cannot be substituted',async()=>{
 const env={SESSION_SECRET:'test-only-not-used-in-production'},secret=newTotpSecret(),encrypted=await encryptSecret(env,'account-a',secret);
 assert.equal(await decryptSecret(env,'account-a',encrypted),secret);assert.ok(!encrypted.includes(secret));await assert.rejects(decryptSecret(env,'account-b',encrypted));
});
test('MFA challenge issues no authenticated session until an unused code is verified',withApp(async a=>{
 const secret=newTotpSecret();await a.DB.prepare('INSERT INTO pb_mfa(subject,secret,enabled,last_step) VALUES(?,?,1,-1)').bind('owner',await encryptSecret(a.env,'owner',secret)).run();
 const login=await a.request('/login',{method:'POST',form:{pin:a.env.LOGIN_PIN}});assert.equal(login.status,303);assert.match(login.headers.get('Location'),/\/mfa$/);assert.match(login.headers.get('set-cookie'),/^pb_mfa=/);
 const pending=login.headers.get('set-cookie').split(';')[0];assert.equal((await a.request('/api/bootstrap',{cookie:pending})).status,401);
 const code=await totp(secret);const verified=await a.request('/mfa',{method:'POST',cookie:pending,form:{code}});assert.equal(verified.status,303);assert.ok(verified.headers.getSetCookie().some(c=>c.startsWith('pb_session=')));
 assert.equal(await verifyMfa(a.DB,a.env,'owner',code),false,'TOTP replay must fail');
 const consumed=await a.request('/mfa',{method:'POST',cookie:pending,form:{code}});assert.match(consumed.headers.get('Location'),/\/login$/);
}));
test('Recovery code is consumed exactly once, including concurrent submissions',withApp(async a=>{
 const secret=newTotpSecret(),code='1234567890abcdefghij';await a.DB.prepare('INSERT INTO pb_mfa(subject,secret,enabled,last_step) VALUES(?,?,1,-1)').bind('owner',await encryptSecret(a.env,'owner',secret)).run();await a.DB.prepare('INSERT INTO pb_mfa_recovery(subject,hash) VALUES(?,?)').bind('owner',await recoveryHash(a.env,'owner',code)).run();
 assert.deepEqual((await Promise.all([verifyMfa(a.DB,a.env,'owner',code),verifyMfa(a.DB,a.env,'owner',code)])).sort(),[false,true]);
}));
test('MFA setup remains disabled until verified and records an audit event',withApp(async a=>{
 const setup=await a.request('/account/mfa/setup',{method:'POST',cookie:a.cookies.owner,form:{pin:a.env.LOGIN_PIN}});assert.equal(setup.status,200);assert.equal(await a.DB.prepare('SELECT subject FROM pb_mfa').first(),null);
 const row=await a.DB.prepare("SELECT secret FROM pb_mfa_setup WHERE subject='owner'").first(),secret=await decryptSecret(a.env,'owner',row.secret);
 const confirm=await a.request('/account/mfa/confirm',{method:'POST',cookie:a.cookies.owner,form:{code:await totp(secret)}});assert.equal(confirm.status,200);assert.match(await confirm.text(),/Bewaar je herstelcodes/);
 assert.equal((await a.DB.prepare('SELECT COUNT(*) AS n FROM pb_mfa_recovery').first()).n,10);
 assert.ok(await a.DB.prepare("SELECT id FROM pb_change_log WHERE verb='Tweestapsverificatie ingeschakeld'").first());
}));
test('Five-minute server-side lock applies to every role; polling does not extend it',withApp(async a=>{
 for(const role of ['owner','supervisor','second','operator']){const nonce=a.cookies[role].match(/pb_session=[^.]+\.([^.]+)/)[1];await a.DB.prepare('UPDATE pb_admin_activity SET last_seen=? WHERE nonce=?').bind(Date.now()-299000,nonce).run();await a.request('/api/bootstrap',{cookie:a.cookies[role]});const last=(await a.DB.prepare('SELECT last_seen FROM pb_admin_activity WHERE nonce=?').bind(nonce).first()).last_seen;assert.ok(Date.now()-last>=299000);await a.DB.prepare('UPDATE pb_admin_activity SET last_seen=? WHERE nonce=?').bind(Date.now()-301000,nonce).run();assert.equal((await a.request('/api/bootstrap',{cookie:a.cookies[role]})).status,401,role);}
}));
