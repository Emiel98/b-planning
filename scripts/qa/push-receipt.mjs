// Run with SW_FILE pointing to the published /sw.js, then node scripts/qa/push-receipt.mjs.
// Only execute the script after verifying equality with the local source. No network traffic or physical device.
import {app} from '../../tests/helpers/app.mjs';
import {generateVapidKeys} from '@mmmike/web-push/vapid';
import {readFileSync} from 'node:fs';
import {createECDH,hkdfSync,createDecipheriv,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';

if(!process.env.SW_FILE)throw Error('Set SW_FILE to the downloaded service worker');
const sw=readFileSync(process.env.SW_FILE,'utf8');
const device=createECDH('prime256v1'),pk=device.generateKeys(),auth=randomBytes(16);
const endpoint='https://fcm.googleapis.com/fcm/send/isolated-test-fixture';
const sub={endpoint,keys:{auth:auth.toString('base64url'),p256dh:pk.toString('base64url')}};
const hk=(secret,salt,ctx,n)=>Buffer.from(hkdfSync('sha256',secret,salt,ctx,n));
let payload;
globalThis.fetch=async (url,options)=>{
 assert.equal(url,endpoint);
 const b=Buffer.from(options.body),salt=b.subarray(0,16),peer=b.subarray(21,21+b[20]);
 const ikm=hk(device.computeSecret(peer),auth,Buffer.concat([Buffer.from('WebPush: info\0'),pk,peer]),32);
 const cipher=createDecipheriv('aes-128-gcm',hk(ikm,salt,'Content-Encoding: aes128gcm\0',16),hk(ikm,salt,'Content-Encoding: nonce\0',12));
 cipher.setAuthTag(b.subarray(-16));
 const body=Buffer.concat([cipher.update(b.subarray(21+b[20],-16)),cipher.final()]);
 assert.equal(body.at(-1),2);
 payload=JSON.parse(body.subarray(0,-1).toString());
 return new Response(null,{status:201});
};
const a=await app();
try{
 const {publicKey,privateKey}=await generateVapidKeys();
 Object.assign(a.env,{VAPID_PUBLIC_KEY:publicKey,VAPID_PRIVATE_KEY:privateKey});
 const cookie=a.cookies.operator;
 const post=(route,json)=>a.request('/api/push/'+route,{cookie,method:'POST',json});
 assert.equal((await post('subscribe',sub)).status,200);
 // The second synthetic operator device uses the documented fixture credentials from tests/helpers/app.mjs.
 const user=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first();
 const form=await a.request('/accounts/device-code',{method:'POST',cookie:a.cookies.owner,form:{id:user.id}});
 const code=(await form.text()).match(/<code[^>]*>([0-9]{10})<[/]code>/)?.[1];
 assert.ok(code);
 const attach=()=>a.request('/device/activate',{method:'POST',form:{code,pin:'111112'}});
 const other=await attach();
 assert.equal(other.status,303);
 const otherCookie=other.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
 assert.notEqual((await attach()).status,303);
 const secondary=(action,json)=>a.request('/api/push/'+action,{cookie:otherCookie,method:'POST',json});
 const secondEndpoint=endpoint+'-second';
 assert.equal((await secondary('subscribe',{...sub,endpoint:secondEndpoint})).status,200);
 assert.equal((await secondary('test',{endpoint})).status,400);
 const result=await (await post('test',{endpoint})).json();
 assert.equal(result.sent,1);
 assert.equal(result.deliveryIds[0],payload.id);
 const localSW=await (await a.request('/sw.js')).text();
 assert.equal(sw===localSW,true);
 const events={},calls=[];
 let visible=false;
 const nav=[],origin='https://planning.test';
 const clients={matchAll:async()=>[],openWindow:async url=>nav.push(['open',url])};
 vm.runInNewContext(sw,{URL,clients,self:{location:{origin},addEventListener:(name,fn)=>events[name]=fn,registration:{showNotification:async(title,opts)=>{
  assert.equal(title,'Ploeg B · Testmelding');assert.equal(opts.data.url,'/notifications');visible=true;
 }}},fetch:async(url,opt)=>{
 assert.equal(url,'/api/push/receipt');
 const json=JSON.parse(opt.body);
 const response=await a.request(url,{method:'POST',json});
 calls.push([json.stage,response.status]);return response;
 }});
 let promise;
 events.push({data:{json:()=>payload},waitUntil:p=>{promise=p}});
 await promise;
 assert.equal(visible,true);assert.deepEqual(calls.sort(),[['received',200],['shown',200]]);
 const tap=async()=>{
  let closed=false;
  events.notificationclick({notification:{close:()=>{closed=true},data:{url:payload.url}},waitUntil:p=>{promise=p}});
  await promise; assert.equal(closed,true);
 };
 await tap();
 clients.matchAll=async()=>[{url:origin+'/',focus:async()=>nav.push(['focus']),navigate:async url=>nav.push(['navigate',url])}];
 await tap();
 assert.deepEqual(nav,[['open',origin+'/notifications'],['focus'],['navigate',origin+'/notifications']]);
 const records=async()=> (await (await a.request('/api/push/deliveries',{cookie})).json()).items[0];
 const row=await records();assert.ok(row.received_at&&row.shown_at);
 const postReceipt=async()=>a.request('/api/push/receipt',{method:'POST',json:{id:payload.id,receipt:payload.receipt,stage:'shown'}});
 assert.equal((await postReceipt()).status,200);assert.deepEqual(await records(),row);
 assert.equal((await a.request('/device/unlink',{cookie,method:'POST',form:{}})).status,303);
 assert.equal((await post('status',{endpoint})).status,401);
 assert.equal((await (await secondary('status',{endpoint:secondEndpoint})).json()).registered,true);
 assert.equal((await a.DB.prepare('SELECT count(*) n FROM pb_push_subscriptions').first()).n,1);
 assert.equal((await postReceipt()).status,404);
 console.log('OK: published SW matched, simulated device decrypted test, received and shown 200, repeat idempotent, revoked 404, second device still active, click with and without open client');
}finally{await a.close()}
