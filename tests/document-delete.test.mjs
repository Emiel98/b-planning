import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {documentSchema,documentsRoute} from '../document-centre.js';
const doc='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',v1='33333333-3333-4333-8333-333333333333',v2='44444444-4444-4444-8444-444444444444',v3='55555555-5555-4555-8555-555555555555';
const key=(d,v)=>'documents/'+d+'/'+v;
const owner={staffRole:'owner',userId:null,name:'Beheerder'},supervisor={staffRole:'supervisor',userId:'supervisor',name:'Supervisor'};
async function fixture(){
 const sql=new DatabaseSync(':memory:');
 const db={prepare(text){const bound=args=>({bind:(...args)=>bound(args),run:async()=>({meta:{changes:Number(sql.prepare(text).run(...args).changes)}}),first:async()=>sql.prepare(text).get(...args),all:async()=>({results:sql.prepare(text).all(...args)})});return bound([]);},batch:async statements=>{sql.exec('BEGIN');try{const results=[];for(const stmt of statements)results.push(await stmt.run());sql.exec('COMMIT');return results;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 await documentSchema(db);
 sql.exec('CREATE TABLE pb_change_log(ts INTEGER,actor TEXT,verb TEXT,target TEXT)');
 for(const id of [doc,other])sql.prepare('INSERT INTO pb_documents(id,title,category,audience,required,created,updated) VALUES(?,?,?,?,?,?,?)').run(id,'Handboek','Overig','["supervisor"]',1,1,1);
 for(const [d,v,n] of [[doc,v1,1],[doc,v2,2],[other,v3,1]]){sql.prepare('INSERT INTO pb_document_versions VALUES(?,?,?,?,?,?,?,?,?,?)').run(v,d,n,key(d,v),'test.pdf','application/pdf',10,1,'Beheerder','');sql.prepare('INSERT INTO pb_document_reads VALUES(?,?,?)').run(v,'u',1);}
 const objects=new Set([key(doc,v1),key(doc,v2),key(other,v3)]),env={DB:db,DOCUMENTS:{delete:async k=>{objects.delete(k);}}};
 const req=(identity=owner,body={confirm:'DELETE'},origin=true,method='POST',id=doc,permit=()=>true)=>{const url=new URL('https://test.invalid/api/documents/delete?id='+id);return documentsRoute(new Request(url,{method,headers:{'Content-Type':'application/json'},...(method==='GET'?{}:{body:JSON.stringify(body)})}),env,url,identity,permit,{csrf:()=>origin});};
 return {sql,env,objects,req};
}
test('Permanent deletion cannot be delegated to supervisor and requires explicit confirmation and CSRF',async()=>{
 const {sql,objects,req}=await fixture();try{
 assert.equal((await req(supervisor)).status,403);
 assert.equal((await req({staffRole:'admin',userId:null})).status,403);
 assert.equal((await req({staffRole:'owner',userId:'u'})).status,403);
 assert.equal((await req(owner,{})).status,400);
 assert.equal((await req(owner,{confirm:'DELETE'},false)).status,403);
 assert.equal((await req(owner,{confirm:'DELETE'},true,'GET')).status,404);
 assert.equal(objects.size,3);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_documents').get().n,2);
 }finally{sql.close();}
});
test('Owner permanently removes only selected document, all versions, reads and R2 files; audit remains',async()=>{
 const {sql,objects,req}=await fixture();try{
 assert.equal((await req()).status,200);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_documents WHERE id=?').get(doc).n,0);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_document_versions WHERE document_id=?').get(doc).n,0);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_document_reads WHERE version_id IN (?,?)').get(v1,v2).n,0);
 assert.deepEqual([...objects],[key(other,v3)]);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_documents WHERE id=?').get(other).n,1);
 assert.equal(sql.prepare('SELECT verb FROM pb_change_log').get().verb,'Document definitief verwijderd');
 assert.equal((await req()).status,404);
 }finally{sql.close();}
});
test('Failed R2 cleanup retains archive and metadata for a safe retry',async()=>{
 const {sql,env,objects,req}=await fixture();try{
 const original=env.DOCUMENTS.delete;env.DOCUMENTS.delete=async k=>{if(k===key(doc,v2))throw Error('R2 unavailable');await original(k);};
 assert.equal((await req()).status,503);
 assert.equal(sql.prepare('SELECT archived FROM pb_documents WHERE id=?').get(doc).archived,1);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_document_versions WHERE document_id=?').get(doc).n,2);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM pb_change_log').get().n,0);
 env.DOCUMENTS.delete=original;assert.equal((await req()).status,200);
 assert.deepEqual([...objects],[key(other,v3)]);
 }finally{sql.close();}
});
