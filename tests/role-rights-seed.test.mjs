// Onderdeel 5 (beoordeling O5-01): een onderbroken eerste start mag nooit een marker zonder standaardrechten achterlaten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalD1,origin} from './helpers/app.mjs';
import worker from '../worker.js';
import {technicalErrorCode} from '../system-status.js';

class FlakyD1 extends LocalD1{
 constructor(){super();this.failed=false;}
 async batch(statements){
  // Eenmalige kortstondige fout precies bij het zaaien van de standaardrechten.
  if(!this.failed&&statements.some(s=>/INTO pb_role_rights/.test(s.sql))&&statements.length>20){this.failed=true;throw new Error('Network connection lost.');}
  return super.batch(statements);
 }
}
async function start(DB){
 const env={DB,LOGIN_PIN:'987654',SESSION_SECRET:'test-only-secret-for-local-qa-without-production-access'},ctx={waitUntil(){}};
 const req=(path,init={})=>worker.fetch(new Request(origin+path,init),env,ctx);
 const statuses=[];
 for(let i=0;i<3;i++){const r=await req('/login');statuses.push(r.status);await r.arrayBuffer();}
 const login=await req('/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({pin:env.LOGIN_PIN}),redirect:'manual'});
 const cookie=login.headers.get('set-cookie')?.split(';')[0];
 for(let i=0;i<3;i++){const r=await req('/api/access-status',{headers:{Cookie:cookie}});statuses.push(r.status);await r.arrayBuffer();}
 const rows=await DB.prepare('SELECT role,permission,enabled FROM pb_role_rights ORDER BY role,permission').all();
 return {statuses,rights:rows.results,meta:await DB.prepare('SELECT COUNT(*) n FROM pb_role_meta').first()};
}
test('onderbroken eerste start: na herstel zijn alle standaardrechten aanwezig, gelijk aan een normale start',async()=>{
 const normal=await start(new LocalD1());
 const flaky=new FlakyD1();const after=await start(flaky);
 assert.equal(flaky.failed,true,'de fout is werkelijk opgetreden');
 assert.equal(after.meta.n,1);
 assert.ok(normal.rights.length>100,'normale start zaait de rechten');
 assert.deepEqual(after.rights,normal.rights,'zelfde rechtenset als een normale eerste start');
 // Precies de aanvraag met de storing faalt (met vaste code PLATFORM_TRANSIENT); de volgende werken normaal.
 assert.equal(after.statuses.filter(s=>s===500).length,1,after.statuses.join(','));assert.ok(after.statuses.slice(-2).every(s=>s===200),'daarna werkt de app normaal: '+after.statuses.join(','));
 assert.equal((await flaky.prepare("SELECT code FROM pb_system_errors").first()).code,'PLATFORM_TRANSIENT');
});
test('foutcategorieën: platformstoring en programmeerfout krijgen een eigen vaste code',()=>{
 assert.equal(technicalErrorCode(new Error('Network connection lost.')),'PLATFORM_TRANSIENT');
 assert.equal(technicalErrorCode(new Error('internal error; reference = abc')),'PLATFORM_TRANSIENT');
 assert.equal(technicalErrorCode(new Error('The script will never generate a response.')),'PLATFORM_TRANSIENT');
 assert.equal(technicalErrorCode(new TypeError("Cannot read properties of undefined (reading 'x')")),'CODE_ERROR');
 assert.equal(technicalErrorCode(new ReferenceError('x is not defined')),'CODE_ERROR');
 // Bestaande categorieën gaan voor.
 assert.equal(technicalErrorCode(new Error('D1_ERROR: internal error')),'D1_FAILED');
 assert.equal(technicalErrorCode(new Error('D1_ERROR: Durable Object reset because its code was updated.')),'D1_UNAVAILABLE');
 assert.equal(technicalErrorCode(new TypeError('Cannot perform I/O on behalf of a different request.')),'IO_CONTEXT');
 assert.equal(technicalErrorCode(new Error('iets onbekends')),'UNEXPECTED');
});
test('gelijktijdig toevoegen van dezelfde kolom: de tweede ALTER wordt verdragen',async()=>{
 const src=(await import('node:fs')).readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(!/prepare\('ALTER TABLE [a-z_]+ ADD/.test(src),'alle ALTER TABLE ADD COLUMN via pbAddColumn');
 // Twee eerste starts op dezelfde database na elkaar (tweede ziet de kolommen al) en een database waar de kolom al bestaat.
 const DB=new LocalD1();await start(DB);const again=await start(DB);assert.ok(again.statuses.every(s=>s===200||s===302||s===303),again.statuses.join(','));
});
