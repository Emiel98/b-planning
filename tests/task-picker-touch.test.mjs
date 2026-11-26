import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {appHtml} from './app-html.mjs';
const html=appHtml(readFileSync(new URL('../worker.js',import.meta.url),'utf8'));
test('Gedeelde kiezer opent op click en beschermt tegen de openingstik',()=>{
 const pointer=html.match(/document\.addEventListener\('pointerdown',e=>\{const select=e\.target\.closest\?\.\('select'\);([\s\S]*?)\},true\)/)?.[1];
 assert.ok(pointer,'pointerhandler aanwezig');assert.ok(pointer.includes('preventDefault'));assert.ok(!pointer.includes('open(select)'));
 assert.ok(html.includes('if(performance.now()-opened<250)'));
 assert.ok(html.includes('if(select.selectedIndex!==index)'));
 assert.ok(html.includes("document.addEventListener('click',e=>{const select=e.target.closest?.('select');if(eligible(select)){e.preventDefault();e.stopPropagation();open(select);}}"));
});
