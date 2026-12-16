import {DatabaseSync} from 'node:sqlite';
import {createHmac, pbkdf2Sync, randomBytes, randomUUID} from 'node:crypto';
import worker from '../../worker.js';
export const origin='https://planning.test';
export class LocalD1 {
 constructor(){this.sqlite=new DatabaseSync(':memory:');this.sqlite.exec('PRAGMA foreign_keys=ON');}
 prepare(sql){const db=this;return {args:[],sql,bind(...args){this.args=args;return this;},async first(column){const row=db.sqlite.prepare(sql).get(...this.args);return column?row?.[column]??null:row??null;},async all(){return {results:db.sqlite.prepare(sql).all(...this.args),success:true};},run(){return Promise.resolve(db.run(this));}};}
 run(s){const meta=this.sqlite.prepare(s.sql).run(...s.args);return {success:true,meta:{changes:Number(meta.changes),last_row_id:Number(meta.lastInsertRowid)}};}
 async batch(statements){this.sqlite.exec('BEGIN');try{const results=statements.map(s=>this.run(s));this.sqlite.exec('COMMIT');return results;}catch(e){this.sqlite.exec('ROLLBACK');throw e;}}
 close(){this.sqlite.close();}
}
export async function app(){
 const DB=new LocalD1(),env={DB,LOGIN_PIN:'987654',SESSION_SECRET:'test-only-secret-for-local-qa-without-production-access'},pending=[];
 const ctx={waitUntil(p){pending.push(p);}};
 const request=async(path,{method='GET',cookie='',json,form,headers={},raw}={})=>{
  const h={...headers};if(cookie)h.Cookie=cookie;
  if(method!=='GET'&&!Object.hasOwn(h,'Origin'))h.Origin=origin;
  let body=raw;if(json!==undefined){h['Content-Type']='application/json';body=JSON.stringify(json);}if(form)body=new URLSearchParams(form);
  return worker.fetch(new Request(origin+path,{method,headers:h,body}),env,ctx);
 };
 await request('/login');
 const people=['Test Supervisor','Test Tweede','Test Operator','Andere Operator'].map((name,i)=>({id:'person-'+i,name,role:'Mengtanks',active:true,startDate:'2020-01-01'}));
 const state={people,tasks:['Mengtanks','Overwerk'],taskDefaults:[],qualifications:[],minimum:[],settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},demand:{},checklists:{},vacations:[]};
 for(const [key,value]of Object.entries(state))await DB.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1)').bind(key,JSON.stringify(value)).run();
 const ownerRes=await request('/login',{method:'POST',form:{pin:env.LOGIN_PIN}}),owner=ownerRes.headers.get('set-cookie').split(';')[0];
 const cookies={owner},devices={};
 for(const [i,role]of ['supervisor','second','operator','operator'].entries()){
  const id=randomUUID(),device=randomUUID(),credential=device+'.'+randomBytes(32).toString('base64url'),pin=String(111110+i),salt=randomBytes(16).toString('base64url');
  const sig=value=>createHmac('sha256',env.SESSION_SECRET).update(value).digest('base64url');
  await DB.prepare('INSERT INTO user_accounts(id,name,username,person_id,role,active,pin_salt,pin_hash,pin_lookup) VALUES(?,?,?,?,?,1,?,?,?)').bind(id,people[i].name,id,people[i].id,role,salt,pbkdf2Sync(pin,Buffer.from(salt,'base64url'),100000,32,'sha256').toString('base64url'),sig('account-pin-v6:'+pin)).run();
  await DB.prepare('INSERT INTO pb_devices(id,user_id,token_hash,created_at) VALUES(?,?,?,?)').bind(device,id,sig('pb-device-v45:'+credential),Date.now()).run();
  const res=await request('/login',{method:'POST',cookie:'pb_device='+credential,form:{pin}});
  const key=i===3?'other':role;devices[key]=credential;cookies[key]=res.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
 }
 return {DB,env,request,cookies,devices,state,close:async()=>{await Promise.allSettled(pending);DB.close();}};
}
