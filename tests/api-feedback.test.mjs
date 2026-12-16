import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
// P7.11 Q: de browser toont bij iedere mislukte aanvraag wat er gebeurde en wat de gebruiker kan doen.
const line=readFileSync(new URL('../worker.js',import.meta.url),'utf8').split('\n').find(l=>l.startsWith('const PAGE_TEMPLATE'));
const page=JSON.parse(line.slice(line.indexOf('"'),line.lastIndexOf('"')+1));
const start=page.indexOf('async function api(path,options={}){'),end=page.indexOf('\n}\n',start)+3;
const make=fetch=>{const ctx={fetch,window:{location:{assign(){}}},Error,Object};vm.runInNewContext(page.slice(start,end),ctx);return ctx.api;};
const reply=(status,body)=>async()=>({status,ok:status<400,json:async()=>{if(body===undefined)throw SyntaxError('x');return body;}});
test('Foutmeldingen bij netwerk, rechten, conflict, server en onverwachte antwoorden',async()=>{
 await assert.rejects(make(async()=>{throw TypeError('offline');})('/api/x'),e=>e.network&&/Geen verbinding/.test(e.message));
 await assert.rejects(make(reply(403,{}))('/api/x'),/geen bevoegdheid/);
 await assert.rejects(make(reply(403,{error:'Geen toegang tot het supervisor-dashboard.'}))('/api/x'),/supervisor-dashboard/);
 await assert.rejects(make(reply(409,{}))('/api/x'),/ander apparaat gewijzigd/);
 await assert.rejects(make(reply(429,{}))('/api/x'),/Wacht even/);
 await assert.rejects(make(reply(500,{error:'Onverwachte fout.',reference:'ab12'}))('/api/x'),e=>/Onverwachte fout\. \(referentie ab12\)/.test(e.message)&&e.status===500);
 await assert.rejects(make(reply(502))('/api/x'),/onverwacht antwoord \(502\)/);
 assert.deepEqual(await make(reply(200,{ok:1}))('/api/x'),{ok:1});
});
