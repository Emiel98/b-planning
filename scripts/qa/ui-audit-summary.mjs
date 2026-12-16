// Vat een UI-audit samen (P7.11 R). Gebruik: node scripts/qa/ui-audit-summary.mjs <label> [vergelijk-label] [--md]
import {readFileSync} from 'node:fs';
const [label,compare]=process.argv.slice(2).filter(a=>!a.startsWith('--')),md=process.argv.includes('--md');
const load=l=>JSON.parse(readFileSync(`/tmp/ui-audit/${l}/report.json`,'utf8'));
export function summarize(r){
 const res=r.results,ok=res.filter(x=>!x.failure);
 const overflow=ok.filter(x=>x.overflow>1),targets=ok.filter(x=>x.targets?.length),errors=ok.filter(x=>x.errors?.length),fail=res.filter(x=>x.failure);
 const axe=new Map();
 for(const x of ok)for(const v of x.axe||[]){const a=axe.get(v.id)||{id:v.id,impact:v.impact,help:v.help,screens:new Set(),nodes:0,sample:v.sample};a.screens.add(x.role+'/'+x.view+'@'+x.width+'/'+x.theme);a.nodes+=v.nodes;axe.set(v.id,a);}
 const tgt=new Map();for(const x of targets)for(const t of x.targets){const k=t.replace(/ \d+×\d+$/,'');tgt.set(k,(tgt.get(k)||0)+1);}
 return {checked:res.length,screens:new Set(res.map(x=>x.role+'/'+x.view)).size,overflow,targets,errors,fail,axe:[...axe.values()].sort((a,b)=>b.screens.size-a.screens.size),tgt:[...tgt.entries()].sort((a,b)=>b[1]-a[1])};
}
const s=summarize(load(label));
const line=(k,v,w)=>console.log((md?'| '+k+' | '+v+' |'+(w!==undefined?' '+w+' |':''):k.padEnd(40)+' '+v+(w!==undefined?'  (was '+w+')':'')));
let c=null;if(compare)c=summarize(load(compare));
console.log(md?`| Meting | ${label} |${c?' '+compare+' |':''}\n|---|---|${c?'---|':''}`:'== '+label);
line('Gecontroleerde schermtoestanden',s.checked,c?.checked);
line('Unieke schermen (rol/scherm)',s.screens,c?.screens);
line('Horizontaal scrollen van de pagina',s.overflow.length,c?.overflow.length);
line('Schermen met te kleine aanraakgebieden',s.targets.length,c?.targets.length);
line('WCAG-regels geschonden (axe)',s.axe.length,c?.axe.length);
line('WCAG-schendingen (elementen, totaal)',s.axe.reduce((a,x)=>a+x.nodes,0),c?.axe.reduce((a,x)=>a+x.nodes,0));
line('JavaScript-fouten',s.errors.length,c?.errors.length);
line('Niet te openen schermen',s.fail.length,c?.fail.length);
if(!md){
 console.log('\n-- overflow');for(const x of s.overflow.slice(0,40))console.log(x.role,x.view,x.width,x.theme,'+'+x.overflow+'px',x.offenders.slice(0,2).join(' | '));
 console.log('\n-- axe');for(const a of s.axe)console.log(a.id,a.impact,a.screens.size,'schermen',a.nodes,'el ·',a.sample.slice(0,2).join(' || ').slice(0,200));
 console.log('\n-- doelen (top)');for(const [k,n] of s.tgt.slice(0,30))console.log(n,k);
 console.log('\n-- fouten');for(const x of s.errors.slice(0,10))console.log(x.role,x.view,x.width,x.errors[0].slice(0,150));
 for(const x of s.fail.slice(0,10))console.log('FAIL',x.role,x.view,x.width,x.failure.slice(0,150));
}
