import test from 'node:test';
import assert from 'node:assert/strict';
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

test('Operatorbeheer is opgesplitst en verwijderen blijft uitsluitend beheerder', () => {
 for (const right of ['operators.toevoegen','operators.wijzigen','operators.verwijderen']) assert.ok(source.includes("permit('"+right+"')"));
 assert.ok(source.includes("x.endsWith(':operators.verwijderen')"));
 assert.ok(source.includes("permission==='operators.verwijderen'"));
});

test('Eigen en alle vakanties, catalogi en eigen uren worden serverzijdig gefilterd', () => {
 assert.ok(source.includes("permit('vakantie.eigen_bekijken')"));
 assert.ok(source.includes("permit('vakantie.alle_bekijken')"));
 assert.ok(source.includes("permit('kwalificaties.bekijken')"));
 assert.ok(source.includes("permit('werkzaamheden.bekijken')"));
 assert.ok(source.includes("permit('operators.minimum_bekijken')"));
 assert.ok(source.includes("permit('uren.eigen_bekijken')"));
});
