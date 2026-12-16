import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TECH_DEBT} from '../tech-debt.js';
import {techDebtDoc} from '../scripts/tech-debt-doc.mjs';
test('docs/TECHNISCHE-SCHULD.md is actueel en het register is volledig ingevuld',()=>{
 assert.equal(readFileSync(new URL('../docs/TECHNISCHE-SCHULD.md',import.meta.url),'utf8'),techDebtDoc(),'Voer node scripts/tech-debt-doc.mjs uit.');
 const ids=new Set();
 for(const x of TECH_DEBT){assert.ok(!ids.has(x.id),'dubbel '+x.id);ids.add(x.id);
  for(const k of ['onderwerp','onderdeel','oorzaak','risico','gevolgen','prioriteit','soort','oplossing','afhankelijk','status','toestemming'])assert.ok(String(x[k]||'').trim(),x.id+' mist '+k);
  assert.ok(['hoog','middel','laag'].includes(x.prioriteit));assert.ok(['direct','structureel','uitbreiding','keuze','extern'].includes(x.soort));assert.ok(['open','opgelost','geaccepteerd','geblokkeerd'].includes(x.status));}
 // Direct oplosbare punten mogen niet open blijven staan zonder reden (P7.23 L).
 for(const x of TECH_DEBT.filter(x=>x.soort==='direct'&&x.status==='open'))assert.ok(/PR|test/i.test(x.oplossing),x.id);
});
