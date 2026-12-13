// Run from the repository root with Node 24. Optional argument points at a previous worker.js.
// All test staff are independent. Processes A and B require one person each throughout the shift.
const assert=require('node:assert/strict');
const fs=require('fs');
const src=fs.readFileSync(process.argv[2]||'worker.js','utf8');
const run=new Function(src.slice(src.indexOf('function pbServerForecast('),src.indexOf('async function getBootstrap(db){'))+';return pbServerForecast')();
for (const n of [6,12,24]) {
 const tasks=['A','B','C','D','E','F'];
 const people=Array.from({length:n},(_,i)=>({name:'Test'+i,active:true,id:String(i),role:tasks[i%tasks.length]}));
 const fixture={
  settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},
  tasks:[...tasks,'Pauze','Schoonmaak'],people,sessions:{},vacations:[],
  qualifications:people.flatMap(p=>tasks.map(task=>({name:p.name,task,level:'Zelfstandig'}))),
  minimum:tasks.map((task,i)=>({
   task,priority:i+1,
   ...Object.fromEntries(['morning','afternoon','night'].flatMap(s=>[[s,i<2?1:0],[s+'Desired',1]]))
  })),
  taskDefaults:[{task:'A',hours:5},{task:'B',hours:6},{task:'C',hours:4},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]
 };
 const times=[];
 let f;
 for(let i=0;i<5;i++){
  const then=performance.now();
  f=run(fixture,'range','2026-12-13',30);
  times.push(Math.round(performance.now()-then));
 }
 const plans=f.plans.filter(p=>p.hourPlan);
 assert.equal(f.plans.length,30);
 assert.equal(plans.length,18);
 let uncovered=0,uncoveredShifts=0;
 for(const {hourPlan:plan} of plans){
  for(const task of ['A','B']){
   const supplied=plan.rows.filter(r=>!r.reviewOnly).reduce((a,r)=>a+Math.round((r.tasks.find(t=>t.task===task)?.hours||0)*100),0);
   const missing=Math.max(0,800-supplied);
   if(missing)uncoveredShifts++;
   uncovered+=missing;
   if(plan.coverage)assert.equal(plan.coverage.find(g=>g.task===task).missingHours,missing/100);
  }
  for(const row of plan.rows){
   assert.equal(row.tasks.find(t=>t.task==='Pauze').hours,.5);
   assert.equal(row.tasks.find(t=>t.task==='Schoonmaak').hours,1);
   assert.equal(row.tasks.reduce((sum,t)=>sum+t.hours,0),8);
  }
 }
 console.log(JSON.stringify({n,medianMs:times.sort((a,b)=>a-b)[2],days:plans.length,free:f.plans.length-plans.length,uncoveredShifts,uncoveredStaffHours:uncovered/100}));
 if(!process.argv[2])assert.equal(uncovered,0);
}

if(process.argv[2])process.exit(0);
// Reproducible mixed qualifications and hard constraints. Inspect totals independently of the summary.
let seed=20261213;
function pick(list){
 seed=(Math.imul(1664525,seed)+1013904223)>>>0;
 return list[seed%list.length];
}
let rows=0,mentored=0,processAllocations=0;
for(let scenario=0;scenario<200;scenario++){
 const tasks=['A','B','C','D'];
 const people=Array.from({length:pick([3,5,6,8,9])},(_,id)=>({name:'Test'+id,id:String(id),active:true,role:pick(tasks)}));
 const qualifications=people.flatMap(p=>tasks.map(task=>({
  name:p.name,task,level:pick(['Zelfstandig','Zelfstandig','Zelfstandig','In opleiding','Niet inzetbaar'])
 })));
 const minimum=tasks.map((task,i)=>({
  task,priority:1+i,planHours:pick([1,2.5,4,5,6.5]),planMode:pick(['flex','full','max','fixed','legacy']),
  ...Object.fromEntries(['morning','afternoon','night'].flatMap(s=>[[s,i===0?pick([1,2]):i===1?1:0],[s+'Desired',2]]))
 }));
 const state={settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},tasks:[...tasks,'Pauze','Schoonmaak'],
  people,qualifications,minimum,sessions:{},vacations:[],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]};
 const {hourPlan:plan}=run(state,'range','2026-12-01',1).plans[0];
 const count=Object.fromEntries(tasks.map(task=>[task,0]));
 for(const r of plan.rows){
  rows++;
  assert.equal(r.tasks.find(t=>t.task==='Pauze')?.hours,.5);
  assert.ok(r.tasks.find(t=>t.task==='Schoonmaak')?.hours>=1);
  assert.equal(r.windows,undefined);
  assert.equal(new Set(r.tasks.map(t=>t.task)).size,r.tasks.length);
  const end=r.tasks.reduce((n,t)=>n+Math.round(t.hours*100),0);
  for(const w of r.tasks){
   assert.ok(w.hours>0);
   if(!tasks.includes(w.task))continue;
   processAllocations++;
   const {level}=qualifications.find(q=>q.name===r.name&&q.task===w.task);
   if(r.mentor){
    mentored++;
    assert.equal(level,'In opleiding');
    assert.equal(r.reviewOnly,true);
    const mentor=plan.rows.find(a=>a.name===r.mentor&&!a.reviewOnly);
    assert.ok(mentor.tasks.some(v=>v.task===w.task&&v.hours>=w.hours));
   }else{
    assert.equal(level,'Zelfstandig');
    count[w.task]+=Math.round(w.hours*100);
   }
  }
  assert.equal(end+Math.round(r.unassigned*100/60),800);
  for(const {task,hours} of r.tasks){
   const rule=minimum.find(m=>m.task===task);
   if(rule?.planMode==='fixed')assert.equal(hours,rule.planHours);
   if(rule?.planMode==='max')assert.ok(hours<=rule.planHours);
   if(rule?.planMode==='full')assert.equal(hours,6.5);
  }
 }
 for(const g of plan.coverage){
  const n=minimum.find(m=>m.task===g.task).morning;
  const rule=minimum.find(m=>m.task===g.task);
  const expected=n*(['flex','fixed'].includes(rule.planMode)?rule.planHours:8);
  assert.equal(g.requiredHours,expected);
  const missing=Math.max(0,expected*100-count[g.task]);
  assert.equal(g.missingHours,missing/100);
 }
}
assert.ok(mentored>0);
console.log(JSON.stringify({scenarios:200,rows,processAllocations,mentored}));
