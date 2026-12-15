import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');

test('Twaalf aanvullende bevoegdheden zijn opgenomen in de rollenmatrix', () => {
 const rights = [
  'dienst.historisch_wijzigen','uren.corrigeren','ziekte.registreren',
  'vakantie.alle_bekijken','vakantie.eigen_bekijken','operators.toevoegen',
  'operators.wijzigen','operators.verwijderen','kwalificaties.bekijken',
  'werkzaamheden.bekijken','operators.minimum_bekijken','uren.eigen_bekijken'
 ];
 for (const right of rights) assert.ok(source.includes('"'+right+'"'), right);
});

test('Supervisor, 2e man en Operator krijgen de afgesproken standaardrechten', () => {
 assert.match(source, /dienst\.historisch_wijzigen[^\n]*\["supervisor"\]/);
 assert.match(source, /uren\.corrigeren[^\n]*\["supervisor"\]/);
 assert.match(source, /ziekte\.registreren[^\n]*\["supervisor","second"\]/);
 assert.match(source, /vakantie\.alle_bekijken[^\n]*\["supervisor","second"\]/);
 assert.match(source, /vakantie\.eigen_bekijken[^\n]*\["supervisor","second","operator"\]/);
 assert.match(source, /operators\.verwijderen[^\n]*\[\]/);
});

test('Rechtenwijzigingen, uitzonderingen en automatische vervaldatum worden geaudit', () => {
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_right_history'));
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_right_expiry_log'));
 assert.ok(source.includes("path==='/roles/history'"));
 assert.ok(source.includes('Tijdelijke bevoegdheid verlopen'));
 assert.ok(source.includes('pbRightHistory(env.DB,identity'));
 assert.ok(source.includes("Date.parse(date+'T23:59:59.999Z')"));
});

test('Historische diensten, uren en ziekmeldingen hebben aparte servercontroles', () => {
 assert.ok(source.includes("!permit('dienst.historisch_wijzigen')"));
 assert.ok(source.includes("!permit('ziekte.registreren')"));
 assert.ok(source.includes("!permit('uren.corrigeren')"));
});

test('Operatorbeheer is opgesplitst en verwijderen is expliciet instelbaar', () => {
 for (const right of ['operators.toevoegen','operators.wijzigen','operators.verwijderen']) assert.ok(source.includes("permit('"+right+"')"));
 const a=source.indexOf('function pbRoleForbidden('), b=source.indexOf('function pbStaffRoleLabel(',a);
 const allowed=vm.runInNewContext(source.slice(a,b)+';pbRoleForbidden;', {PB_STAFF_ROLES:['supervisor','second','operator'],PB_RIGHTS:[['operators.verwijderen','Verwijderen']]});
 for(const role of ['supervisor','second','operator']) assert.equal(allowed(role,'operators.verwijderen'),false);
 assert.equal(allowed('owner','operators.verwijderen'),true);
 assert.equal(allowed('operator','unknown'),true);
 assert.ok(source.includes("if(identity.userId!==null||!csrfOK(request,url))"));
 assert.ok(source.includes("if(!permit('operators.verwijderen'))"));
});

test('Eigen en alle vakanties, catalogi en eigen uren worden serverzijdig gefilterd', () => {
 assert.ok(source.includes("permit('vakantie.eigen_bekijken')"));
 assert.ok(source.includes("permit('vakantie.alle_bekijken')"));
 assert.ok(source.includes("permit('kwalificaties.bekijken')"));
 assert.ok(source.includes("permit('werkzaamheden.bekijken')"));
 assert.ok(source.includes("permit('operators.minimum_bekijken')"));
 assert.ok(source.includes("permit('uren.eigen_bekijken')"));
});

test('Effectieve rechten respecteren toekenning, intrekking en hoofdbeheerder', async()=> {
 const a=source.indexOf('async function pbCurrentRights('),b=source.indexOf('function pbRightForKey(',a);
 const permission='operators.verwijderen', rights=[[permission,'Verwijderen'],['dienst.bekijken','Dienst']];
 let grants=[],exceptions=[];
 const db={prepare(sql){return {bind(){return this},async all(){return {results:sql.includes('pb_right_exceptions')?exceptions:grants}}}}};
 const noop=async()=>{};
 const current=vm.runInNewContext(source.slice(a,b)+';pbCurrentRights;', {PB_RIGHTS:rights,pbTemporaryActive:async()=>null,pbInitRoleRights:noop,pbMigrateSplitRights:noop,pbInitExceptions:noop,pbLogExpiredRights:noop,pbNormalizeStaffRole:x=>x,Date});
 assert.equal((await current(db,{userId:null})).has(permission),true);
 const user={userId:'operator-1',staffRole:'operator'};
 assert.equal((await current(db,user)).has(permission),false);
 grants=[{permission}];assert.equal((await current(db,user)).has(permission),true);
 exceptions=[{permission,enabled:0}];assert.equal((await current(db,user)).has(permission),false);
 grants=[];exceptions=[{permission,enabled:1}];assert.equal((await current(db,user)).has(permission),true);
});

test('Nieuwe planningsrechten zijn afzonderlijk geregistreerd',()=>{
 for(const key of ['planning.intelligent','planning.prognose','planning.toepassen','planning.procesuren']) assert.ok(source.includes(key),key);
 assert.ok(source.includes("demand:'planning.procesuren'"));
});
test('Persoonlijke uitzonderingen blijven werken voor gewone rechten',async()=>{
 const a=source.indexOf('async function pbCurrentRights('),b=source.indexOf('function pbRightForKey(',a);
 const permission='planning.prognose';let grants=[],exceptions=[];
 const db={prepare(sql){return {bind(){return this},async all(){return {results:sql.includes('pb_right_exceptions')?exceptions:grants}}}}};
 const noop=async()=>{};
 const current=vm.runInNewContext(source.slice(a,b)+';pbCurrentRights;', {PB_RIGHTS:[[permission,'Prognose']],pbTemporaryActive:async()=>null,pbInitRoleRights:noop,pbMigrateSplitRights:noop,pbInitExceptions:noop,pbLogExpiredRights:noop,pbNormalizeStaffRole:x=>x,Date});
 for(const role of ['supervisor','second','operator']){const user={userId:role,staffRole:role};grants=[];exceptions=[];assert.equal((await current(db,user)).has(permission),false);exceptions=[{permission,enabled:1}];assert.equal((await current(db,user)).has(permission),true);grants=[{permission}];exceptions=[{permission,enabled:0}];assert.equal((await current(db,user)).has(permission),false);}
});
