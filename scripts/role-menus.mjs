// Genereert per rol de menuonderdelen die bij standaardrechten zichtbaar zijn, uit de echte navigatiecode.
// Gebruik: node scripts/role-menus.mjs  (schrijft de blokken in docs/HANDLEIDING-*.md bij)
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {app} from '../tests/helpers/app.mjs';
const root=new URL('../',import.meta.url);
const source=readFileSync(new URL('worker.js',root),'utf8');
const page=JSON.parse(source.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice(22).replace(/;$/,''));
const pick=start=>{const i=page.indexOf(start);if(i<0)throw Error(start);return page.slice(i,page.indexOf('\n',i));};
const code=[pick('function pbViewerNavigation('),pick('const PB_VIEW_RIGHTS='),pick('const PB_MANAGEMENT_PATHS='),pick('const PB_NAV_PARENT='),pick('const nav='),pick('const pbCanOpen='),pick('function pbPersonnelRights('),pick('const pbNavGroups=')].join('\n');
// pbNavGroups spans several lines.
const groupsStart=page.indexOf('const pbNavGroups=['),groupsEnd=page.indexOf('];',groupsStart)+2;
const script=code.replace(pick('const pbNavGroups='),page.slice(groupsStart,groupsEnd))+'\n({nav,pbNavGroups,pbCanOpen,pbViewerNavigation,PB_NAV_PARENT});';
export const ROLES=[['supervisor','Supervisor'],['second','2e man'],['operator','Operator']];
export async function roleMenus(){
 const a=await app(),out={};
 // Process management is part of the documented menu wherever it is switched on (staging and, after approval, production).
 a.env.PB_PROCESS_ENABLED='1';
 try{
  for(const [role] of ROLES){
   const data=await(await a.request('/api/bootstrap',{cookie:a.cookies[role]})).json();
   const permissions=new Set(data.user.permissions);
   const ctx={USER_ROLE:data.role,PB_OWNER:false,pbMay:k=>permissions.has(k),icon:()=>'',state:data.state};
   const {nav,pbNavGroups,pbCanOpen,pbViewerNavigation,PB_NAV_PARENT}=vm.runInNewContext(script,ctx);
   const label=new Map(nav.map(n=>[n[0],n[1]]));
   const lines=[];
   if(data.role==='viewer'){
    lines.push('Je ziet de medewerkersweergave. Menu en onderbalk tonen alleen onderdelen waarvoor je recht hebt:','');
    for(const m of pbViewerNavigation('').matchAll(/<button([^>]*)><span>([^<]+)<\/span>/g))lines.push('- '+m[2]+(m[1].includes('pb-mobile-only')?' (alleen op de telefoon)':''));
   }else{
    lines.push('Standaard zichtbaar in het menu (de hoofdbeheerder kan dit per rol of per persoon aanpassen):','');
    for(const [,title,,keys] of pbNavGroups){const items=keys.filter(k=>label.has(k)&&pbCanOpen(k)&&!(PB_NAV_PARENT[k]&&pbCanOpen(PB_NAV_PARENT[k]))).map(k=>label.get(k));if(items.length)lines.push('- **'+title+'**: '+items.join(', '));}
    if(pbCanOpen('supervisor-dashboard'))lines.push('- **Supervisor-dashboard**');
   }
   out[role]=lines.join('\n');
  }
 }finally{await a.close();}
 return out;
}
// Ook de handboeken (handboeken/*.md) bevatten het menu per rol; zo kan een gewijzigd menu niet ongemerkt verouderen.
export const MENU_FILES=[['supervisor','docs/HANDLEIDING-SUPERVISOR.md'],['second','docs/HANDLEIDING-SUPERVISOR.md'],['operator','docs/HANDLEIDING-OPERATOR.md'],['supervisor','handboeken/supervisor.md'],['second','handboeken/tweede-man.md'],['operator','handboeken/operator.md']];
export function fill(text,role,block){
 const start='<!-- menu:'+role+' -->',end='<!-- /menu:'+role+' -->';
 const i=text.indexOf(start),j=text.indexOf(end);if(i<0||j<i)throw Error('Markering ontbreekt: '+role);
 return text.slice(0,i+start.length)+'\n'+block+'\n'+text.slice(j);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const menus=await roleMenus();
 for(const [role,file] of MENU_FILES){const p=new URL(file,root);writeFileSync(p,fill(readFileSync(p,'utf8'),role,menus[role]));}
}
