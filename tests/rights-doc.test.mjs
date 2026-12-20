import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rightsDoc} from '../scripts/rights-doc.mjs';
test('docs/ROLLEN-EN-RECHTEN.md matches the generated default rights matrix',async()=>{
 const expected=await rightsDoc(),actual=readFileSync(new URL('../docs/ROLLEN-EN-RECHTEN.md',import.meta.url),'utf8');
 assert.equal(actual,expected,'Voer node scripts/rights-doc.mjs > docs/ROLLEN-EN-RECHTEN.md uit na een rechtenwijziging.');
 assert.doesNotMatch(expected,/\| `[^`]+` \|  \|/,'Elk recht heeft een omschrijving');
});
test('new sensitive planning settings stay with the main administrator by default',async()=>{
 const doc=await rightsDoc();
 for(const key of ['planning.leidinggevende_instellingen','planning.combineerbaarheid','planning.functiebeperkingen','planning.bezettingsbeleid','operators.verwijderen'])
  assert.match(doc,new RegExp('\\| `'+key.replace('.','\\.')+'` \\| [^|]+ \\| — \\| — \\| — \\|'),key);
});
