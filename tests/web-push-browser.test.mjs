import test from 'node:test';
import assert from 'node:assert/strict';
import {generateVapidKeys} from '@mmmike/web-push/vapid';
import {randomBytes} from 'node:crypto';
import {app} from './helpers/app.mjs';

const subscription=async name=>({
 endpoint:'https://updates.push.services.mozilla.com/wpush/v2/fixture-'+name,
 keys:{auth:randomBytes(16).toString('base64url'),p256dh:(await generateVapidKeys()).publicKey}
});
async function setup(t,providerStatus=201){
 const sent=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  const req=new Request(url,options);
  assert.equal(req.method,'POST');
  assert.equal(req.headers.get('content-encoding'),'aes128gcm');
  assert.match(req.headers.get('authorization'),/^vapid /i);
  assert.ok((await req.arrayBuffer()).byteLength>100);
  sent.push(url);
  return new Response(null,{status:providerStatus});
 });
 const a=await app();
 t.after(()=>a.close());
 const {publicKey,privateKey}=await generateVapidKeys();
 Object.assign(a.env,{VAPID_PUBLIC_KEY:publicKey,VAPID_PRIVATE_KEY:privateKey});
 const cookie=a.cookies.operator;
 const post=(route,json,source=cookie)=>a.request('/api/push/'+route,{cookie:source,method:'POST',json});
 return {a,sent,cookie,post};
}
test('Webpush zonder eigen Firebase-project test uitsluitend het gekozen abonnement',async t=>{
 const {a,sent,cookie,post}=await setup(t);
 const config=await (await a.request('/api/push/config',{cookie})).json();
 assert.ok(config.enabled && config.personalAccount);
 const reg=await subscription('browser'),other=await subscription('other');
 const {endpoint}=reg;
 assert.equal((await post('subscribe',other)).status,200);
 assert.equal((await post('subscribe',reg)).status,200);
 assert.equal((await post('subscribe',reg,a.cookies.other)).status,409);
 assert.equal((await post('test',{endpoint},a.cookies.other)).status,400);
 assert.equal((await (await post('status',{endpoint})).json()).registered,true);
 const accepted=await post('test',{endpoint});
 assert.equal(accepted.status,200);
 const result=await accepted.json();
 assert.deepEqual(sent,[endpoint]);
 assert.equal(result.sent,1);
 assert.equal(result.deliveryIds.length,1);
 assert.equal((await post('test',{endpoint})).status,429);
 const status=await a.DB.prepare('SELECT status,received_at,shown_at FROM pb_push_deliveries WHERE id=?').bind(result.deliveryIds[0]).first();
 assert.equal(status.status,'accepted');
 assert.equal(status.received_at,null);
 assert.equal(status.shown_at,null);
 assert.equal((await post('unsubscribe',{endpoint})).status,200);
 assert.equal((await (await post('status',{endpoint})).json()).registered,false);
 assert.equal((await (await post('status',{endpoint:other.endpoint})).json()).registered,true);
});
test('Een verlopen abonnement verwijdert geen ander abonnement op hetzelfde apparaat',async t=>{
 const {post,sent}=await setup(t,410);
 const first=await subscription('expired'),other=await subscription('active');
 for(const reg of [first,other])assert.equal((await post('subscribe',reg)).status,200);
 assert.equal((await post('test',{endpoint:first.endpoint})).status,410);
 assert.deepEqual(sent,[first.endpoint]);
 for(const reg of [first,other])assert.equal((await (await post('status',{endpoint:reg.endpoint})).json()).registered,reg===other);
});
test('Android toont webpushhulp en verbergt de optionele koppelcode bij het laden',async t=>{
 const {a,cookie}=await setup(t);
 const response=await a.request('/notifications',{cookie,headers:{'X-PB-Embedded':'1'}});
 assert.equal(response.status,200);
 const html=await response.text();
 assert.ok(html.includes('Pushmeldingen op Android'));
 assert.ok(html.includes('id="pb-native-panel" hidden'));
 const state=await (await a.request('/api/native-push/status',{cookie})).json();
 assert.equal(state.enabled,false);
});
