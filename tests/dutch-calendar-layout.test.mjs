import test from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { DUTCH_DATE_FIELDS, installDutchDateFields } from '../date-fields.js';

test('shared calendar browser script is valid and opens a Dutch dialog',()=>{
  const script=DUTCH_DATE_FIELDS.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.doesNotThrow(()=>new Script(script));
  const source=installDutchDateFields.toString();
  assert.match(source,/createElement\('dialog'\)/);
  assert.match(source,/\['ma','di','wo','do','vr','za','zo'\]/);
  assert.match(source,/Intl\.DateTimeFormat\('nl-NL'/);
  assert.match(source,/\(first\.getUTCDay\(\)\+6\)%7/);
  assert.match(source,/allowed\(iso\)&&publish\(iso\)/);
  assert.match(source,/iso>=source\.min/);
  assert.match(source,/iso<=source\.max/);
});
test('temporary function dates are compact and calendar icon overrides generic buttons',()=>{
  assert.match(DUTCH_DATE_FIELDS,/\.pb-date-calendar svg\{display:block!important/);
  assert.match(DUTCH_DATE_FIELDS,/\.pb-temp-dates \.pb-date-field>\.pb-date-nav,\.pb-temp-dates \.pb-date-field>\.pb-date-today\{display:none!important/);
  assert.match(DUTCH_DATE_FIELDS,/@media\(max-width:600px\)\{\.pb-temp-dates\{grid-template-columns:minmax\(0,1fr\)!important/);
});
