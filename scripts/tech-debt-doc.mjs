// Genereert docs/TECHNISCHE-SCHULD.md uit tech-debt.js. Gebruik: node scripts/tech-debt-doc.mjs
import {writeFileSync} from 'node:fs';
import {TECH_DEBT,DEPRECATIONS,debtSummary} from '../tech-debt.js';
const SOORT={direct:'Direct oplosbaar',structureel:'Structurele verbetering',uitbreiding:'Toekomstige uitbreiding',keuze:'Bewuste technische keuze',extern:'Afhankelijk van externe dienst of eigenaar'};
export function techDebtDoc(){
 const s=debtSummary(),esc=x=>String(x).replace(/\|/g,'\\|');
 let out='# Technische schuld en onderhoudspunten\n\n> Automatisch gegenereerd uit `tech-debt.js` door `node scripts/tech-debt-doc.mjs`. Wijzig het register in `tech-debt.js`; `tests/tech-debt.test.mjs` faalt als dit document achterloopt. Het beheerdersdashboard (sectie Onderhoud) toont dezelfde aantallen.\n\n';
 out+=`Totaal ${s.total} punten: ${Object.entries(s.status).map(([k,v])=>v+' '+k).join(', ')}. Hoge prioriteit en niet opgelost: ${s.high}. Wacht op toestemming of handeling van de eigenaar: ${s.needsOwner}.\n\nDirect oplosbare punten worden binnen de lopende opdracht opgelost en blijven hier als *opgelost* staan, zodat de geschiedenis zichtbaar blijft.\n`;
 for(const [k,label] of Object.entries(SOORT)){const items=TECH_DEBT.filter(x=>x.soort===k);if(!items.length)continue;
  out+=`\n## ${label}\n\n| ID | Onderwerp | Onderdeel | Oorzaak | Risico | Gevolgen voor gebruikers | Prioriteit | Voorgestelde oplossing | Afhankelijkheden | Status | Toestemming nodig |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
  for(const x of items)out+=`| ${x.id} | ${esc(x.onderwerp)} | ${esc(x.onderdeel)} | ${esc(x.oorzaak)} | ${esc(x.risico)} | ${esc(x.gevolgen)} | ${x.prioriteit} | ${esc(x.oplossing)} | ${esc(x.afhankelijk)} | ${x.status} | ${esc(x.toestemming)} |\n`;}
 out+='\n## Uitfaseringen en runtimeversies\n\n| Onderwerp | Controle |\n|---|---|\n'+DEPRECATIONS.map(d=>`| ${esc(d.onderwerp)} | ${esc(d.controle)} |`).join('\n')+'\n';
 return out;
}
if(import.meta.url===`file://${process.argv[1]}`){writeFileSync(new URL('../docs/TECHNISCHE-SCHULD.md',import.meta.url),techDebtDoc());console.log('docs/TECHNISCHE-SCHULD.md bijgewerkt');}
