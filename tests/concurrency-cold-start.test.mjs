// Onderdeel 5: gelijktijdige aanvragen direct na een publicatie (koude isolate, lege database) mogen geen
// serverfout geven. Reproduceert de omstandigheden van de UNEXPECTED-fouten van 16/17-12 op live staging
// (o.a. /api/session-idle, /api/mobile-navigation, /api/process, /api/supervisor-dashboard, /login).
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createMiniflare} from './helpers/miniflare.mjs';
import {randomBytes,randomInt} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),origin='https://ploeg-b-planning-test.planningb.workers.dev',DB_ID='e7c1ea96-dd27-496d-998b-49c35bb603b4';
const cookies=r=>r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
// Verwachte antwoorden met een geldige hoofdbeheerderssessie: 200 met de juiste vorm. 401/403/redirect/5xx = fout.
const obj=b=>b&&typeof b==='object'&&!Array.isArray(b);
const EXPECT={
 '/api/session-idle':b=>obj(b)&&!b.error,
 '/api/mobile-navigation':b=>obj(b)&&!b.error,
 '/api/supervisor-dashboard':b=>obj(b)&&'tasks' in b&&'checks' in b,
 '/api/process':b=>obj(b)&&obj(b.config),
 '/api/release-history':b=>obj(b)&&!b.error,
 '/api/bootstrap':b=>obj(b)&&(obj(b.state)||b.unchanged===true),
 '/api/access-status':b=>obj(b)&&Array.isArray(b.permissions),
 '/api/notifications/unread':b=>obj(b)&&!b.error,
 '/admin-dashboard':'html','/system-status':'html','/':'html'};
const ROUTES=Object.keys(EXPECT);
test('koude start: gelijktijdige aanvragen met sessie geven geen serverfout',{timeout:240000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pb-cold-'));let mf;
 try{
  const bundle=join(dir,'worker.mjs');
  await build({entryPoints:[join(root,'staging-worker.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',keepNames:true});
  const pin=String(randomInt(100000,999999));
  mf=createMiniflare({rootPath:dir,modulesRoot:dir,modules:true,scriptPath:bundle,compatibilityDate:'2026-08-06',d1Databases:{DB:DB_ID},r2Buckets:['STAGING_DOCUMENTS','STAGING_BACKUPS'],
   bindings:{STAGING_MODE:'isolated',TEST_DATABASE_ID:DB_ID,LOGIN_PIN:pin,SESSION_SECRET:randomBytes(48).toString('hex')},outboundService:()=>new Response('geen extern verkeer',{status:503})});
  // Eerste aanvragen gelijktijdig: login plus anonieme aanvragen terwijl het schema nog wordt aangemaakt.
  const first=await Promise.all([mf.dispatchFetch(origin+'/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({pin}),redirect:'manual'}),...Array.from({length:30},(_, i)=>mf.dispatchFetch(origin+ROUTES[i%ROUTES.length],{redirect:'manual'}))]);
  const statuses=await Promise.all(first.map(async r=>{await r.arrayBuffer();return r.status;}));
  assert.equal(statuses[0],303,'login');assert.ok(statuses.every(s=>s<500),'koude start anoniem: '+statuses.join(','));
  const owner=cookies(first[0]);assert.match(owner,/=/,'sessiecookie');
  // Geldige sessie als hoofdbeheerder vóórdat de burst telt.
  const access=await mf.dispatchFetch(origin+'/api/access-status',{headers:{Cookie:owner}});assert.equal(access.status,200);
  const who=await access.json();assert.ok(Array.isArray(who.permissions)&&who.permissions.length>50,'hoofdbeheerder met rechten');
  const bad=[];
  const check=async(p,r)=>{
   const exp=EXPECT[p],text=await r.text();
   if(r.status!==200){bad.push(p+' '+r.status+(r.headers.get('location')?' -> '+r.headers.get('location'):''));return;}
   if(exp==='html'){if(!/<(html|main)/i.test(text))bad.push(p+' geen HTML');if(/\/login/.test(r.url)&&/name="pin"/.test(text))bad.push(p+' loginpagina');return;}
   let body;try{body=JSON.parse(text);}catch{bad.push(p+' geen JSON');return;}
   if(!exp(body))bad.push(p+' onverwachte vorm '+text.slice(0,80));
  };
  for(let round=0;round<2;round++){
   await Promise.all(Array.from({length:120},(_, i)=>{const p=ROUTES[i%ROUTES.length];return mf.dispatchFetch(origin+p,{headers:{Cookie:owner},redirect:'manual'}).then(r=>check(p,r));}));
  }
  assert.deepEqual(bad,[],'onverwachte antwoorden bij gelijktijdige aanvragen met sessie');
  // Standaardrechten volledig na een gelijktijdige koude start: elke rol heeft elk recht precies één keer.
  const db=await mf.getD1Database('DB');
  const rows=(await db.prepare('SELECT role,permission FROM pb_role_rights').all()).results;
  const roles=new Set(rows.map(r=>r.role)),perms=new Set(rows.map(r=>r.permission));
  assert.ok(roles.size>=3,'rollen: '+[...roles].join(','));assert.ok(perms.size>100,'rechten: '+perms.size);
  assert.equal(rows.length,roles.size*perms.size,'iedere rol/recht-combinatie aanwezig');
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM pb_role_meta').first()).n,1);
 }finally{if(mf)await mf.dispose();await rm(dir,{recursive:true,force:true});}
});
