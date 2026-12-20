// Local synthetic comparison. Counts first/all results, not Cloudflare billed scans.
import {app} from '../../tests/helpers/app.mjs';
import assert from 'node:assert/strict';
const a=await app();
try{
 const {DB,request,cookies}=a;
 for(let n=0;n<150;n++){
  const date=new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10);
  await DB.prepare("INSERT INTO planner_data(key,value,version) VALUES(?,?,1)").bind('session/'+date+'_0',JSON.stringify({date,shift:0,note:'Fictieve meting',rows:a.state.people.map(p=>({name:p.name,attendance:8,task:'Mengtanks',hours:8}))})).run();
 }
 let count=0,records=0;
 const prep=DB.prepare.bind(DB);
 DB.prepare=sql=>{
  const stmt=prep(sql);
  for(const name of ['first','all']){
   const orig=stmt[name].bind(stmt);
   stmt[name]=async(...args)=>{const r=await orig(...args);count++;records+=name==='all'?r.results.length:Number(r!=null);return r};
  }
  return stmt;
 };
 const read=async token=>{
  count=0;records=0;
  const response=await request('/api/bootstrap',{cookie:cookies.supervisor,headers:token?{'X-PB-Sync':token}:{}});
  assert.equal(response.status,200);
  const txt=await response.text(),data=JSON.parse(txt);
  return {count,records,bytes:Buffer.byteLength(txt),token:data.syncToken,unchanged:data.unchanged};
 };
 await read();
 for(let i=0;i<3;i++){
  const {token,...full}=await read();
  const {token:emptyToken,...short}=await read(token);
  assert.ok(short.unchanged);assert.ok(short.bytes<full.bytes);assert.ok(short.records<full.records);
  console.log(JSON.stringify({full,short}));
 }
}finally{await a.close()}
