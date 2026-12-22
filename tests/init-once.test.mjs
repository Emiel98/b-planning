// Gedeelde opstartstap per isolate (pbOnce): een wachtende aanvraag mag niet mislukken omdat de
// opstartstap van een andere aanvraag faalde (productie 20-12-2026, UNEXPECTED bij initDb na publicatie).
import test from 'node:test';
import assert from 'node:assert/strict';
import {pbOnceForTest as once} from '../worker.js';

test('een kortstondige fout bij het opstarten wordt één keer herhaald, voor alle wachtende aanvragen',async()=>{
 const db={};let calls=0;
 const setup=()=>{calls++;return calls===1?Promise.reject(Object.assign(new Error('I/O van andere aanvraag afgebroken'))):Promise.resolve('klaar');};
 const first=once(db,'schema',setup),second=once(db,'schema',setup);
 assert.equal(await first,'klaar','de aanvraag die de stap startte, slaagt na één herhaling');
 assert.equal(await second,'klaar','de wachtende aanvraag ook');
 assert.equal(calls,2);
 assert.equal(await once(db,'schema',setup),'klaar','daarna gedeeld en niet opnieuw uitgevoerd');assert.equal(calls,2);
});

test('een blijvende fout wordt na één eigen poging doorgegeven',async()=>{
 const db={};let calls=0;const setup=()=>{calls++;return Promise.reject(new Error('blijvend'));};
 const a=once(db,'x',setup),b=once(db,'x',setup);
 await assert.rejects(a,/blijvend/);await assert.rejects(b,/blijvend/);
 assert.ok(calls<=4,'geen eindeloze herhaling: '+calls);
 await assert.rejects(once(db,'x',setup),/blijvend/,'volgende aanvraag probeert opnieuw');
});

test('geslaagde stap wordt per database één keer uitgevoerd, ook bij veel gelijktijdige aanvragen',async()=>{
 const db={};let calls=0;const setup=async()=>{calls++;await new Promise(r=>setTimeout(r,5));return calls;};
 const results=await Promise.all(Array.from({length:20},()=>once(db,'s',setup)));
 assert.equal(calls,1);assert.ok(results.every(r=>r===1));
});

test('foutlogboek noemt de databasefoutsoort, niet de melding',async()=>{
 const {errorLocation}=await import('../system-status.js');
 const r=errorLocation(new Error('D1_ERROR: Network connection lost. SQLITE_BUSY bij persoon Jan'));
 assert.deepEqual(r.db,['D1_ERROR','SQLITE_BUSY']);assert.ok(!JSON.stringify(r).includes('Jan'));
 assert.equal(errorLocation(new Error('gewone fout')).db,undefined);
});
