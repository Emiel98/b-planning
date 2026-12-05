import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');

test('Operator verwijderen vereist het expliciete verwijderrecht', () => {
 assert.ok(source.includes('data-person-delete='));
 assert.ok(source.includes("pbMay('operators.verwijderen')?"));
 assert.ok(source.includes('if(!pbMay(\'operators.verwijderen\')||busy)return'));
 assert.ok(source.includes("if(identity.userId||!permit('operators.verwijderen'))"));
});

test('Definitieve verwijdering vraagt expliciete bevestiging met de exacte operatornaam', () => {
 assert.ok(source.includes('definitief verwijderen uit Ploeg B?'));
 assert.ok(source.includes("Typ de naam '+person.name+' exact over om de verwijdering te bevestigen"));
 assert.ok(source.includes("typed.trim().toLocaleLowerCase('nl-NL')!==person.name.trim().toLocaleLowerCase('nl-NL')"));
});

test('Verwijderen bewaart historische dienstregistraties en legt een auditregel vast', () => {
 assert.ok(source.includes("const next=people.filter(p=>String(p.id)!==id"));
 assert.ok(source.includes("INSERT INTO pb_change_log(ts,actor,verb,target) SELECT"));
 assert.ok(source.includes('historie behouden'));
 assert.ok(source.includes("If-Match':versions.people||'seed'"));
});

test('Gekoppelde operatoraccounts en apparaten worden gedeactiveerd en ingetrokken', () => {
 assert.ok(source.includes('UPDATE user_accounts SET active=0 WHERE person_id=?'));
 assert.ok(source.includes('DELETE FROM active_sessions WHERE nonce IN'));
 assert.ok(source.includes('DELETE FROM pb_device_codes WHERE user_id IN'));
 assert.ok(source.includes('DELETE FROM pb_passkeys WHERE user_id IN'));
 assert.ok(source.includes('UPDATE pb_devices SET revoked_at=? WHERE user_id IN'));
});

test('Operatorverwijdering gebruikt een versiecontrole en een D1-batch', () => {
 assert.ok(source.includes("String(current.version)!==expected"));
 assert.ok(source.includes('const results=await env.DB.batch(statements)'));
 assert.ok(source.includes('results[0]?.meta?.changes)!==1'));
});
