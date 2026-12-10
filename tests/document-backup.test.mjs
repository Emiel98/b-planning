import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const start=source.indexOf('async function pbBackupDocuments(');
const end=source.indexOf('async function pbBackupWarning(',start);
const backup=new Function(source.slice(start,end)+';return pbBackupDocuments')();
const bytes=new TextEncoder().encode('test document');
const object=()=>({arrayBuffer:async()=>bytes.buffer,httpMetadata:{contentType:'application/pdf'}});
test('copies paginated documents and verifies bytes',async()=>{
 const src={list:async({cursor})=>cursor?{objects:[{key:'b.pdf'}],truncated:false}:{objects:[{key:'a.pdf'}],truncated:true,cursor:'next'},get:async()=>object()};
 const saved=new Map();const dst={put:async(k,v)=>saved.set(k,v),get:async k=>({arrayBuffer:async()=>saved.get(k)})};
 const result=await backup(src,dst,'snapshot');assert.equal(result.length,2);assert.equal(saved.size,2);assert.equal(result[0].sha256.length,64);
});
test('rejects corrupted copies',async()=>{
 const src={list:async()=>({objects:[{key:'a.pdf'}]}),get:async()=>object()};
 await assert.rejects(backup(src,{put:async()=>{},get:async()=>({arrayBuffer:async()=>new Uint8Array([0]).buffer})},'snapshot'),/niet intact/);
});
test('rejects missing document binding',async()=>{await assert.rejects(backup(null,{},'snapshot'),/niet gekoppeld/);});
