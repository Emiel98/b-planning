import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {apiDoc,scanRoutes} from '../scripts/api-doc.mjs';

test('docs/API.md is actueel',()=>{
 assert.equal(readFileSync(new URL('../docs/API.md',import.meta.url),'utf8'),apiDoc(),'Voer node scripts/api-doc.mjs uit.');
});
test('routescan vindt kernroutes en testroutes alleen in staging-worker',()=>{
 const prod=scanRoutes('worker.js').map(r=>r.path),stag=scanRoutes('staging-worker.js').map(r=>r.path);
 for(const p of ['/login','/api/health','/system-status/migrate','/app-settings/save','/admin-dashboard'])assert.ok(prod.includes(p),p);
 assert.ok(!prod.some(p=>p.startsWith('/test-centre')),'Testcentrum hoort niet in worker.js');
 assert.ok(stag.some(p=>p.startsWith('/test-centre')));
});
