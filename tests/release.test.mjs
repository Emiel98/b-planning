import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RELEASES,CURRENT,versionInfo} from '../release.js';
import {MIGRATIONS} from '../migrations.js';
import {releaseNotes} from '../scripts/release-notes.mjs';
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const wrangler=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
test('versie is consistent tussen package.json, release.js en wrangler.jsonc',()=>{
 assert.equal(CURRENT.version,pkg.version);
 const staging=wrangler.name==='ploeg-b-planning-test';
 assert.equal(wrangler.vars.APP_VERSION,staging?pkg.version+'-staging':pkg.version);
 assert.equal(wrangler.version_metadata?.binding,'CF_VERSION_METADATA');
});
test('release-historie: oplopend, volledig, migraties bestaan en notes zijn actueel',()=>{
 const num=v=>v.split('.').map(Number).reduce((a,x)=>a*1000+x,0);
 for(let i=1;i<RELEASES.length;i++)assert.ok(num(RELEASES[i-1].version)>num(RELEASES[i].version),'nieuwste bovenaan');
 for(const r of RELEASES){for(const k of ['version','date','channel','soort'])assert.ok(r[k]);assert.ok(r.medewerkers.length&&r.technisch.length&&r.beperkingen.length);for(const m of r.migrations)assert.ok(MIGRATIONS.some(x=>x.id===m),'onbekende migratie '+m);}
 assert.equal(readFileSync(new URL('../docs/RELEASENOTES.md',import.meta.url),'utf8'),releaseNotes(),'Voer node scripts/release-notes.mjs uit.');
});
test('versionInfo toont Worker-versie alleen als die bekend is',()=>{
 assert.equal(versionInfo({}).worker,null);assert.match(versionInfo({}).app,/ontwikkeling/);
 assert.equal(versionInfo({APP_VERSION:'1-staging',CF_VERSION_METADATA:{id:'abcd1234-ef',tag:'',timestamp:'2026-12-16T10:00:00Z'}}).worker.id,'abcd1234-ef');
});
