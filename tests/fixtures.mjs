// Fictitious test fixtures only. Never import this module from production.
export function buildTestState(now = new Date()) {
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const month=date.slice(0,7), people=['Alpha','Bravo','Charlie','Delta','Echo'].map((label,i)=>({id:'test-operator-'+i,name:'Operator '+label,role:i%2?'Proces B':'Proces A',active:true,startDate:'2026-01-01',endDate:''}));
 const state={people,tasks:['Proces A','Proces B','Leiding','Schoonmaak','Pauze','Anders','Overwerk','Ziek','Verlof','Overig afwezig','Opleiding/Training'],taskDefaults:[{task:'Pauze',hours:.5}],qualifications:people.map((p,i)=>({name:p.name,task:p.role,level:'Zelfstandig',date:month+'-01',note:''})),minimum:[{task:'Proces A',morning:1,afternoon:1,night:1},{task:'Proces B',morning:1,afternoon:1,night:1}],settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},sessions:{},demand:{[month]:[{task:'Proces A',quantity:10,rate:4},{task:'Proces B',quantity:6,rate:4}]},checklists:{},vacations:[]};
 const last=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 for(let n=1;n<=last;n++){const d=month+'-'+String(n).padStart(2,'0'),delta=Math.round((Date.parse(d+'T12:00Z')-Date.parse('2026-11-10T12:00Z'))/86400000),pos=((delta%10)+10)%10;if(pos>=6||d>date)continue;const shift=Math.floor(pos/2);state.sessions[d+'_'+shift]={date:d,shift,rows:people.map(p=>({name:p.name,attendance:8,task:p.role,hours:8,absenceType:'geen',absenceHours:''})),note:'Fictieve oefenregistratie; geen productiegegevens.'};state.checklists[d+'_'+shift]=[{title:'Veilige overdracht controleren',done:true}];}
 return state;
}
export const TEST_SEED=buildTestState();
