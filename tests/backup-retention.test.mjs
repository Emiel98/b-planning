import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveHash,verifyArchive,pruneArchives} from '../backup-archive.js';
function bucket(){const objects=new Map();return {objects,put:async(k,v)=>objects.set(k,String(v)),delete:async k=>objects.delete(k),get:async k=>objects.has(k)?{text:async()=>objects.get(k),arrayBuffer:async()=>new TextEncoder().encode(objects.get(k)).buffer}:null,list:async({prefix=''})=>({objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})};}
async function seed(b,key,schema=3){
 const documents=[{key:'test.pdf',backupKey:key+'/documents/test.pdf',size:3,sha256:await archiveHash('pdf')}];
 const items=[{key:'backup/database',value:JSON.stringify({tables:[{name:'planner_data',columns:[{name:'key'}],rows:[]}]}),version:1},{key:'backup/documents',value:JSON.stringify(documents),version:1}];
 const digest=await archiveHash(JSON.stringify(items.map(x=>[x.key,x.value,x.version])));
 items.push({key:'backup/manifest',value:JSON.stringify({schema,databaseTables:['planner_data'],entries:2,digest,documentsComplete:true}),version:1});
 await b.put(key,JSON.stringify({items,documents}));await b.put(documents[0].backupKey,'pdf');return digest;
}
test('retention keeps 14 recent snapshots, preserves legacy/corrupt archives and removes only expired complete snapshots',async()=>{
 const b=bucket();let newest,digest;
 for(let i=1;i<=14;i++){const key='ploeg-b/2026-12-'+String(i).padStart(2,'0')+'/'+String(i).padStart(36,'0')+'.json';const d=await seed(b,key);if(i===14){newest=key;digest=d;}}
 const expired='ploeg-b/2026-01-01/'+'a'.repeat(36)+'.json',legacy='ploeg-b/2026-01-02/'+'b'.repeat(36)+'.json',corrupt='ploeg-b/2026-01-03/'+'c'.repeat(36)+'.json';
 await seed(b,expired);await seed(b,legacy,2);await seed(b,corrupt);await b.put(corrupt+'/documents/test.pdf','bad');
 assert.equal((await verifyArchive(b,legacy)).status,'legacy-partial');
 assert.equal(await pruneArchives(b,newest,digest,Date.parse('2026-12-15T00:00:00Z')),1);
 assert.equal(await b.get(expired),null);assert.equal(await b.get(expired+'/documents/test.pdf'),null);
 assert.ok(await b.get(legacy));assert.ok(await b.get(corrupt));assert.ok(await b.get(newest));
 const old='ploeg-b/2026-01-04/'+'d'.repeat(36)+'.json';await seed(b,old);
 await b.put('ploeg-b/2026-12-13/'+String(13).padStart(36,'0')+'.json','corrupt manifest');
 assert.equal(await pruneArchives(b,newest,digest,Date.parse('2026-12-15T00:00:00Z')),0);assert.ok(await b.get(old));
});

test('legacy database-only verification respects the original digest and never allows pruning',async()=>{
 const b=bucket(),key='legacy.json',digest=await seed(b,key,2);
 const original=JSON.parse(b.objects.get(key));delete original.documents;
 await b.put(key,JSON.stringify(original));
 assert.equal((await verifyArchive(b,key,digest)).status,'legacy-database-only');
 assert.equal(await pruneArchives(b,key,digest),0);
 original.items[0].value='changed';await b.put(key,JSON.stringify(original));
 await assert.rejects(verifyArchive(b,key,digest),/SHA-256/);
});

test('rejects unknown schemas and incomplete coverage even if the item digest matches',async()=>{
 const b=bucket(),key='full.json',digest=await seed(b,key);
 const original=JSON.parse(b.objects.get(key)),entry=original.items.at(-1),manifest=JSON.parse(entry.value);
 for(const [patch,pattern] of [[{schema:4},/Onbekend/],[{databaseTables:['planner_data','user_accounts']},/dekking/],[{tables:['pb_document_versions']},/dekking/]]){
  entry.value=JSON.stringify({...manifest,...patch});await b.put(key,JSON.stringify(original));
  await assert.rejects(verifyArchive(b,key,digest),pattern);
 }
});
