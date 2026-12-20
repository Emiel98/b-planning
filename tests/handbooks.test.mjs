import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {app} from './helpers/app.mjs';
import {collect} from '../scripts/handboeken/build.mjs';
import {changedChapters,handbookAccess} from '../handbooks.js';

const dist=new URL('../handboeken/dist/',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(readFileSync(new URL('manifest.json',dist),'utf8'));

test('handboeken: bronnen geldig (menuonderdelen, schermafdrukken, verwijzingen) en pakket actueel',()=>{
 const books=collect();
 assert.equal(books.length,7,'zeven handboeken');
 for(const b of books){
  assert.deepEqual(b.errors,[],b.id);
  const m=manifest.handbooks.find(h=>h.id===b.id);assert.ok(m,'ontbreekt in manifest: '+b.id);
  assert.equal(m.sourceHash,b.sourceHash,b.id+': pakket verouderd. Voer node scripts/handboeken/build.mjs uit.');
  const pdf=readFileSync(new URL(m.pdf.file,dist));assert.equal(sha(pdf),m.pdf.sha256);assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  assert.equal(sha(readFileSync(new URL(m.content.file,dist))),m.content.sha256);
  for(const i of m.images)assert.equal(sha(readFileSync(new URL('img/'+i.file,dist))),i.sha256,i.file);
  assert.ok(m.chapters.length>=6,b.id+': te weinig hoofdstukken');
  assert.ok(m.images.length>=3,b.id+': te weinig schermafdrukken');
 }
 const tech=manifest.handbooks.find(h=>h.id==='technisch-beheer');assert.equal(tech.confidential,true);
});

test('gewijzigde hoofdstukken en toegang per rol',()=>{
 assert.deepEqual(changedChapters(null,{chapters:[{id:'a',title:'A',hash:'1'}]}),[],'eerste publicatie');
 assert.deepEqual(changedChapters({chapters:[{id:'a',title:'A',hash:'1'},{id:'b',title:'B',hash:'2'}]},{chapters:[{id:'a',title:'A',hash:'1'},{id:'b',title:'B',hash:'3'},{id:'c',title:'C',hash:'4'}]}).map(c=>c.id+':'+c.status),['b:gewijzigd','c:nieuw']);
 const permit=()=>true;
 assert.equal(handbookAccess({audience:['operator']},{userId:'x',staffRole:'operator'},permit),true);
 assert.equal(handbookAccess({audience:['supervisor']},{userId:'x',staffRole:'operator'},permit),false);
 assert.equal(handbookAccess({audience:['supervisor'],confidential:true},{userId:'x',staffRole:'supervisor'},permit),false);
 assert.equal(handbookAccess({audience:[],confidential:true},{userId:null,staffRole:'owner'},permit),true);
});

function r2(){const m=new Map();return {m,async put(k,v){m.set(k,new Uint8Array(v instanceof Uint8Array?v:new Uint8Array(await new Response(v).arrayBuffer())));},async get(k){const v=m.get(k);if(!v)return null;return {body:new Blob([v]).stream(),async arrayBuffer(){return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength);},async text(){return new TextDecoder().decode(v);}};},async delete(k){m.delete(k);}};}
const assets={async fetch(req){const p=new URL(req.url).pathname.slice(1);const f=new URL(p,dist);if(!p||p.includes('..')||!existsSync(f))return new Response('',{status:404});return new Response(readFileSync(f));}};

test('publiceren, documentencentrum, online lezen, zoeken en afscherming (ook directe links en API)',async()=>{
 const a=await app();a.env.DOCUMENTS=r2();a.env.HANDBOOKS=assets;
 try{
  const own=await (await a.request('/handbooks',{cookie:a.cookies.owner})).text();
  assert.match(own,/Handboeken beheren/);assert.match(own,/Nog niet gepubliceerd/);
  assert.equal((await a.request('/handbooks/publish',{method:'POST',cookie:a.cookies.supervisor,form:{id:'operator',confirm:'1'}})).status,403);
  const noConfirm=await a.request('/handbooks/publish',{method:'POST',cookie:a.cookies.owner,form:{id:'operator'}});assert.match(noConfirm.headers.get('location'),/fout=/);
  for(const id of manifest.handbooks.map(h=>h.id)){const r=await a.request('/handbooks/publish',{method:'POST',cookie:a.cookies.owner,form:{id,confirm:'1'}});assert.match(r.headers.get('location'),/gepubliceerd=/,id);}
  const again=await a.request('/handbooks/publish',{method:'POST',cookie:a.cookies.owner,form:{id:'operator',confirm:'1'}});assert.match(decodeURIComponent(again.headers.get('location')),/al gepubliceerd/);
  // Operator: alleen de handboeken voor zijn rol, ook in het documentencentrum.
  const list=await (await a.request('/handbooks',{cookie:a.cookies.operator})).text();
  assert.match(list,/Handboek voor operators|Operator/);assert.doesNotMatch(list,/Technisch beheer/);assert.doesNotMatch(list,/Handboeken beheren/);
  for(const path of ['/handbooks/technisch-beheer','/handbooks/technisch-beheer/pdf','/handbooks/hoofdbeheerder','/handbooks/supervisor/pdf'])assert.equal((await a.request(path,{cookie:a.cookies.operator})).status,404,path);
  const docs=(await (await a.request('/api/documents',{cookie:a.cookies.operator})).json()).documents;
  assert.ok(docs.some(d=>d.handbook==='operator'));assert.ok(!docs.some(d=>d.handbook==='technisch-beheer'||d.handbook==='hoofdbeheerder'));
  // Supervisor (documentbeheerder) ziet geen vertrouwelijke handboeken, ook niet via de document-API.
  const sdocs=(await (await a.request('/api/documents',{cookie:a.cookies.supervisor})).json()).documents;
  assert.ok(sdocs.some(d=>d.handbook==='supervisor'));assert.ok(!sdocs.some(d=>d.handbook==='technisch-beheer'));
  const tech=(await a.DB.prepare("SELECT d.id,v.id AS v FROM pb_documents d JOIN pb_document_versions v ON v.document_id=d.id JOIN pb_handbooks h ON h.document_id=d.id WHERE h.id='technisch-beheer'").first());
  assert.equal((await a.request('/api/documents/download?id='+tech.id+'&version='+tech.v,{cookie:a.cookies.supervisor})).status,404);
  assert.equal((await a.request('/api/documents/archive?id='+tech.id,{method:'POST',cookie:a.cookies.supervisor})).status,409);
  // Online lezen, hoofdstuknavigatie, zoeken, PDF en afbeeldingen.
  const view=await (await a.request('/handbooks/operator',{cookie:a.cookies.operator})).text();
  assert.match(view,/Inhoudsopgave/);assert.match(view,/PDF downloaden/);assert.match(view,/Afdrukken/);
  const img=view.match(/src="(\/handbooks\/operator\/img\/[^"]+)"/);
  if(img)assert.equal((await a.request(img[1],{cookie:a.cookies.operator})).status,200);
  const pdf=await a.request('/handbooks/operator/pdf',{cookie:a.cookies.operator});assert.equal(pdf.status,200);assert.equal(pdf.headers.get('content-type'),'application/pdf');
  const search=await (await a.request('/handbooks?q=pincode',{cookie:a.cookies.operator})).text();assert.match(search,/<mark>/i);
  assert.equal((await a.request('/handbooks/operator',{})).status>=300,true,'anoniem geen toegang');
  // Controle van gepubliceerde bestanden.
  const verify=await a.request('/handbooks/verify',{method:'POST',cookie:a.cookies.owner});assert.match(decodeURIComponent(verify.headers.get('location')),/in orde/);
  const hist=await (await a.request('/handbooks',{cookie:a.cookies.owner})).text();assert.match(hist,/Versiegeschiedenis/);assert.match(hist,/Gepubliceerd \(actueel\)/);
 }finally{await a.close();}
});
