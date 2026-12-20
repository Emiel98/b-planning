// Local synthetic measurement of rows read per five-minute cron run (300 fictitious shifts). Approximation: a full scan counts all rows of the table.
import {app,LocalD1} from '../../tests/helpers/app.mjs';
import worker from '../../worker.js';
const a=await app();
const {DB,env}=a;await a.request('/api/bootstrap',{cookie:a.cookies.owner});
for(let n=0;n<300;n++){const date=new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10);await DB.prepare("INSERT OR IGNORE INTO planner_data(key,value,version) VALUES(?,?,1)").bind('session/'+date+'_0',JSON.stringify({date,shift:0,note:'',rows:a.state.people.map(p=>({name:p.name,attendance:8,task:'Mengtanks',hours:8}))})).run();await DB.prepare('INSERT OR IGNORE INTO pb_shift_locks(key,closed_at,actor) VALUES(?,?,?)').bind('session/'+date+'_0',Date.now(),'x').run();}
// enable mail reports so the mail tick does work

const per=new Map();let total=0;
const prep=DB.prepare.bind(DB);
DB.prepare=sql=>{const st=prep(sql);for(const name of ['first','all','run']){const o=st[name].bind(st);st[name]=async(...x)=>{const r=await o(...x);let n=0;try{const plan=DB.sqlite.prepare('EXPLAIN QUERY PLAN '+sql).all(...st.args).map(r=>r.detail).join('|');if(/^\s*SELECT/i.test(sql)){const rows=DB.sqlite.prepare(sql).all(...st.args).length;n=/SCAN (?!.*USING)/.test(plan)?(()=>{const t=plan.match(/SCAN (\w+)/)[1];return Number(DB.sqlite.prepare('SELECT COUNT(*) n FROM '+t).get().n)})():rows;}}catch{}total+=n;per.set(sql.slice(0,90),(per.get(sql.slice(0,90))||0)+n);return r}}return st};
for(const run of [1,2,3,4,5]){if(run===3)await a.request('/api/bootstrap',{cookie:a.cookies.supervisor});if(run===3)await DB.prepare('INSERT OR REPLACE INTO pb_report_mail(id,value) VALUES(1,?)').bind(JSON.stringify({email:'x@example.invalid',day:true,cycle:true,month:true,delay:5,orientation:'portrait',since:0,verified:false})).run();if(run===5)await DB.prepare("UPDATE pb_report_jobs SET status='Verzonden'").run();total=0;per.clear();const pending=[];await worker.scheduled({cron:'*/5 * * * *'},env,{waitUntil:p=>pending.push(p)});await Promise.allSettled(pending);console.log('run',run,'rows read ≈',total);}
console.log([...per].sort((x,y)=>y[1]-x[1]).slice(0,10).map(([s,n])=>n+'  '+s).join('\n'));
await a.close();
