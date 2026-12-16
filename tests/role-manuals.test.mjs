import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roleMenus,fill} from '../scripts/role-menus.mjs';
// The role manuals show the menu that each role sees by default; keep them generated from the real navigation code.
test('role manuals list the default menu of each role exactly as the app shows it',async()=>{
 const menus=await roleMenus();
 const files={supervisor:'HANDLEIDING-SUPERVISOR.md',second:'HANDLEIDING-SUPERVISOR.md',operator:'HANDLEIDING-OPERATOR.md'};
 for(const [role,file] of Object.entries(files)){
  const text=readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
  assert.equal(text,fill(text,role,menus[role]),'Voer node scripts/role-menus.mjs uit: '+role);
 }
 assert.match(menus.operator,/Mijn planning/);
 assert.doesNotMatch(menus.operator,/Rollen & rechten|Systeemstatus|Intelligente planning/);
 assert.doesNotMatch(menus.second,/Operators beheren/);
});
test('manuals link to each other and to the rights overview',()=>{
 for(const file of ['HANDLEIDING-OPERATOR.md','HANDLEIDING-SUPERVISOR.md','HANDLEIDING-HOOFDBEHEERDER.md']){
  const text=readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
  assert.match(text,/ROLLEN-EN-RECHTEN\.md/,file);
 }
});
