// Compatibiliteitscontrole met gegevens in het productieformaat (zie docs/PRODUCTIEVOORBEREIDING.md §2b).
// Gebruik: node scripts/integratie/compat-oude-data.mjs (maakt de databases en roept dit script aan), of los:
//   node scripts/integratie/compat-crawl.mjs <repo-map met de te testen worker.js> <map met .db-bestanden> [rapport.json]
// Opent iedere database met de te testen code, logt in als hoofdbeheerder en laadt alle GET-routes uit docs/API.md,
// met en zonder Procesbeheer. Een status >= 500 of een technical_error-logregel telt als fout. Alleen lokaal, fictieve data.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
const repo=process.argv[2],dir=process.argv[3],out=process.argv[4]||'/tmp/pb-compat-rapport.json',work=dir+'/.werkkopie.sqlite';
const worker=(await import(repo+'/worker.js')).default;
const md=fs.readFileSync(new URL('../../docs/API.md',import.meta.url),'utf8');
class LocalD1{constructor(f){this.sqlite=new DatabaseSync(f);this.sqlite.exec('PRAGMA foreign_keys=ON');}
 prepare(sql){const db=this;return {args:[],sql,bind(...a){this.args=a;return this;},async first(c){const r=db.sqlite.prepare(sql).get(...this.args);return c?r?.[c]??null:r??null;},async all(){return {results:db.sqlite.prepare(sql).all(...this.args),success:true,meta:{}};},async run(){return db.run(this);},async raw(){return db.sqlite.prepare(sql).raw?db.sqlite.prepare(sql).all(...this.args).map(Object.values):[];}};}
 run(s){const m=this.sqlite.prepare(s.sql).run(...s.args);return {success:true,meta:{changes:Number(m.changes),last_row_id:Number(m.lastInsertRowid)}};}
 async batch(st){this.sqlite.exec('BEGIN');try{const r=st.map(s=>this.run(s));this.sqlite.exec('COMMIT');return r;}catch(e){this.sqlite.exec('ROLLBACK');throw e;}}
 async exec(q){this.sqlite.exec(q);return {count:1};}}
const routes=[...md.matchAll(/^\| `([^`]+)` \| [^|]*\| ([^|]*)\|/gm)].filter(([,r,m])=>!r.includes('*')&&!r.startsWith('/test-centre')&&(m.includes('GET')||m.trim()==='—')).map(([,r])=>r);
const extra=['/api/process?date=2026-11-10','/?view=controle','/?view=planning','/api/personnel-forecast?from=2026-11-09&to=2026-11-15','/admin-dashboard','/api/admin-dashboard','/api/supervisor-dashboard'];
const all=[...new Set([...routes,...extra])];
const logs=[];for(const k of ['log','error','warn'])console[k]=(...a)=>logs.push(a.map(String).join(' '));
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.db'));
const failures=[];let requests=0;
for(const file of files){
 fs.copyFileSync(dir+'/'+file,work);
 for(const variant of [{},{PB_PROCESS_ENABLED:'1'}]){
  const env={DB:new LocalD1(work),LOGIN_PIN:'987654',SESSION_SECRET:'test-only-secret-for-local-qa-without-production-access',...variant};
  const ctx={pending:[],waitUntil(p){this.pending.push(p);}};
  const req=async(path,o={})=>{logs.length=0;requests++;const r=await worker.fetch(new Request('https://planning.test'+path,o),env,ctx);await Promise.allSettled(ctx.pending);const t=await r.text();return {status:r.status,text:t,logs:[...logs]};};
  let cookie='';
  try{await req('/login');const res=await worker.fetch(new Request('https://planning.test/login',{method:'POST',headers:{Origin:'https://planning.test','Content-Type':'application/x-www-form-urlencoded'},body:'pin=987654'}),env,ctx);cookie=(res.headers.get('set-cookie')||'').split(';')[0];}catch(e){failures.push({file,route:'/login',error:String(e)});continue;}
  if(!cookie){failures.push({file,route:'/login',error:'geen sessie'});continue;}
  for(const route of all){
   try{const r=await req(route,{headers:{Cookie:cookie}});
    const tech=r.logs.filter(l=>l.includes('technical_error'));
    if(r.status>=500||tech.length)failures.push({file,variant:Object.keys(variant).join(),route,status:r.status,tech,body:r.text.slice(0,160)});}
   catch(e){failures.push({file,route,error:String(e).slice(0,300)});}
  }
  env.DB.sqlite.close();
 }
}
fs.rmSync(work,{force:true});fs.writeFileSync(out,JSON.stringify({databases:files.length,routes:all.length,requests,failures},null,1));
process.stdout.write(JSON.stringify({databases:files.length,routes:all.length,requests,failures:failures.length})+'\n');
