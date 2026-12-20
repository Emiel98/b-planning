// Genereert docs/ROLLEN-EN-RECHTEN.md uit de werkelijke standaardrechten na initialisatie van een lege lokale D1.
// Gebruik: node scripts/rights-doc.mjs > docs/ROLLEN-EN-RECHTEN.md
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {app} from '../tests/helpers/app.mjs';
const ROLES=[['supervisor','Supervisor'],['second','2e man'],['operator','Operator']];
const GROUPS={dienst:'Dienst',rooster:'Rooster',vakantie:'Vakantie',controle:'Controle',uren:'Uren',extern_overwerk:'Extern overwerk',rapportages:'Rapportages',afdrukken:'Afdrukken',operators:'Operators',werkzaamheden:'Werkzaamheden',kwalificaties:'Kwalificaties',planning:'Intelligente planning',productie:'Productieplanning',instellingen:'Instellingen',meldingen:'Meldingen',audit:'Audit',backups:'Back-ups',diensttaken:'Diensttaken',documenten:'Documenten',mobiele_navigatie:'Mobiele navigatie',rollen:'Rollen en accounts',supervisor:'Supervisor-dashboard',systeemstatus:'Systeemstatus',testcentrum:'Testcentrum (alleen staging)',ziekte:'Ziekte'};
export async function rightsDoc(){
 const root=new URL('../',import.meta.url);
 const text=readFileSync(new URL('worker.js',root),'utf8')+readFileSync(new URL('document-centre.js',root),'utf8');
 const labels=new Map();
 for(const m of text.matchAll(/\[\s*(["'])([a-z_]+\.[a-z_]+)\1\s*,\s*(["'])((?:(?!\3).){3,120})\3/g))if(!labels.has(m[2])&&!/^[a-z_]+\.[a-z_]+$/.test(m[4]))labels.set(m[2],m[4]); // geen sleutel-naar-sleutel-lijsten (bijv. afhankelijkheden) als omschrijving
 const a=await app();
 try{
  for(const path of ['/api/bootstrap','/accounts'])await a.request(path,{cookie:a.cookies.owner});
  const rows=await a.DB.prepare('SELECT role,permission,enabled FROM pb_role_rights ORDER BY permission,role').all();
  const matrix=new Map();
  for(const r of rows.results){if(!matrix.has(r.permission))matrix.set(r.permission,{});matrix.get(r.permission)[r.role]=Number(r.enabled)===1;}
  const keys=[...matrix.keys()].sort((x,y)=>x.localeCompare(y));
  const out=['# Rollen en bevoegdheden','','Automatisch gegenereerd met `node scripts/rights-doc.mjs` uit de standaardrechten die een nieuwe, lege D1-database krijgt. Een test controleert dat dit document actueel is.','','- **Hoofdbeheerder** (eigenaar) heeft altijd alle rechten. Dit valt buiten de rolmatrix en is niet in te trekken.','- De hoofdbeheerder kan in **Beheer & beveiliging → Rollen & rechten** iedere cel aan- of uitzetten. Wijzigingen gelden direct, ook voor actieve sessies.','- **Persoonlijke uitzonderingen** (toestaan of weigeren, eventueel met vervaldatum) gaan vóór de rol.','- De operationele planningsfunctie (supervisor, 2e man, operator in de planning) is gescheiden van accountrechten. Automatische vervanging van een supervisor geeft geen extra accountrechten.','- De tabel toont de standaard bij installatie. In een bestaande database kunnen eerder gemaakte keuzes afwijken.','',`Totaal: ${keys.length} rechten.`,''];
  let group='';
  for(const key of keys){
   const g=key.split('.')[0];
   if(g!==group){group=g;out.push('',`## ${GROUPS[g]||g}`,'','| Recht | Omschrijving | '+ROLES.map(r=>r[1]).join(' | ')+' |','|---|---|'+ROLES.map(()=>':-:').join('|')+'|');}
   out.push(`| \`${key}\` | ${(labels.get(key)||'').replace(/\|/g,'/')} | `+ROLES.map(([r])=>matrix.get(key)[r]?'ja':'—').join(' | ')+' |');
  }
  return out.join('\n')+'\n';
 }finally{await a.close?.()}
}
if(process.argv[1]===fileURLToPath(import.meta.url))process.stdout.write(await rightsDoc());
