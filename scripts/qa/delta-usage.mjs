// Local synthetic measurement: rows read and bytes per poll after one shift change, full bootstrap versus delta.
// 300 fictitious shifts, four fictitious employees. A full table scan counts every row of the table.
import {app} from '../../tests/helpers/app.mjs';
const a=await app(),{DB}=a;
for(let n=0;n<300;n++){const date=new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10);await DB.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1)').bind('session/'+date+'_0',JSON.stringify({date,shift:0,note:'',rows:a.state.people.map(p=>({name:p.name,attendance:8,task:'Mengtanks',hours:8}))})).run();}
let rows=0;const prep=DB.prepare.bind(DB);
DB.prepare=sql=>{const st=prep(sql);for(const name of ['first','all']){const o=st[name].bind(st);st[name]=async(...x)=>{const r=await o(...x);try{if(/^\s*SELECT/i.test(sql)){const plan=DB.sqlite.prepare('EXPLAIN QUERY PLAN '+sql).all(...st.args).map(r=>r.detail).join('|');const m=plan.match(/SCAN (\w+)/);rows+=m&&!/USING/.test(plan)?Number(DB.sqlite.prepare('SELECT COUNT(*) n FROM '+m[1]).get().n):DB.sqlite.prepare(sql).all(...st.args).length;}}catch{}return r}}return st};
const out={};
for(const role of ['supervisor','operator']){
 const cookie=a.cookies[role],first=await(await a.request('/api/bootstrap',{cookie})).json();
 await DB.prepare("UPDATE planner_data SET value=?,version=version+1 WHERE key='session/2026-03-01_0'").bind(JSON.stringify({date:'2026-03-01',shift:0,note:'gewijzigd',rows:[]})).run();
 rows=0;let r=await a.request('/api/bootstrap',{cookie});const fullBytes=(await r.text()).length,fullRows=rows;
 rows=0;r=await a.request('/api/bootstrap',{cookie,headers:{'X-PB-Sync':first.syncToken,'X-PB-Seq':String(first.syncSeq),'X-PB-Base':first.syncBase}});const t=await r.text(),deltaRows=rows;
 if(!JSON.parse(t).delta)throw Error('expected delta');
 out[role]={full:{rows:fullRows,bytes:fullBytes},delta:{rows:deltaRows,bytes:t.length}};
}
console.log(JSON.stringify(out));
await a.close();
