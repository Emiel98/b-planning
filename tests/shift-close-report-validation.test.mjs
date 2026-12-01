import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');

test('Een dienst kan niet definitief worden afgesloten zonder registratie', () => {
  const helper = source.slice(source.indexOf('function pbShiftCloseCheck('), source.indexOf('function pbValidateReport(', source.indexOf('function pbShiftCloseCheck(')));
  const check = vm.runInNewContext(helper + ';pbShiftCloseCheck;', {
    pbReportEnd: () => 0,
    pbReportCore: { pbControlCheck: () => ({ issues: [] }) }
  });
  assert.equal(check({ sessions: {} }, '2026-12-01', 0, 100).ok, false);
});

test('Een dienst kan niet vóór de geplande eindtijd worden afgesloten', () => {
  const helper = source.slice(source.indexOf('function pbShiftCloseCheck('), source.indexOf('function pbValidateReport(', source.indexOf('function pbShiftCloseCheck(')));
  const check = vm.runInNewContext(helper + ';pbShiftCloseCheck;', {
    pbReportEnd: () => 200,
    pbReportCore: { pbControlCheck: () => ({ issues: [] }) }
  });
  const state = { sessions: { '2026-12-01_0': { rows: [{ name: 'Robin' }] } } };
  const result = check(state, '2026-12-01', 0, 100);
  assert.equal(result.ok, false);
  assert.equal(result.issues[0], 'De dienst is nog niet afgelopen. Definitief afsluiten kan pas na de eindtijd.');
});

test('Een dienst met controlepunten blijft open en een complete dienst kan sluiten', () => {
  const helper = source.slice(source.indexOf('function pbShiftCloseCheck('), source.indexOf('function pbValidateReport(', source.indexOf('function pbShiftCloseCheck(')));
  const state = { sessions: { '2026-12-01_0': { rows: [{ name: 'Robin' }] } } };
  const incomplete = vm.runInNewContext(helper + ';pbShiftCloseCheck;', {
    pbReportEnd: () => 50,
    pbReportCore: { pbControlCheck: () => ({ issues: ['Robin: aanwezigheidsuren ontbreken'] }) }
  });
  assert.equal(incomplete(state, '2026-12-01', 0, 100).ok, false);
  const complete = vm.runInNewContext(helper + ';pbShiftCloseCheck;', {
    pbReportEnd: () => 50,
    pbReportCore: { pbControlCheck: () => ({ issues: [] }) }
  });
  assert.equal(complete(state, '2026-12-01', 0, 100).ok, true);
});

test('Server-side afsluiten gebruikt controle en versiecontrole', () => {
  const route = source.slice(source.indexOf("if(path==='/shift-lock')"), source.indexOf("if(path==='/account'"));
  assert.match(route, /pbShiftCloseCheck\(snapshot\.state,date,shift,Date\.now\(\)\)/);
  assert.ok(route.includes('Number(current.version)!==Number(before.version)'));
  assert.ok(route.includes('AND version=?)\').bind(key,Date.now(),identity.name||\'Supervisor\',key,Number(current.version)).run()'));
  assert.match(route, /inserted\.meta\?\.changes/);
});

test('PDF-validatie leest afgesloten diensten uit D1', () => {
  const route = source.slice(source.indexOf("if(path==='/api/report-validation'"), source.indexOf("if(path==='/report-mail'"));
  assert.match(route, /SELECT key FROM pb_shift_locks/);
  assert.match(route, /pbValidateReport\(state,\[\.\.\.new Set\(b\.dates\)\]\.sort\(\),Date\.now\(\),closedKeys\)/);
});

test('Pushmeldingen en automatische e-mailrapportages blijven gekoppeld aan hun bestaande veilige routes', () => {
  assert.match(source, /path==='\/api\/push\/test'/);
  assert.match(source, /self\.addEventListener\('push'/);
  assert.match(source, /async function pbMailTick\(env\)/);
  assert.match(source, /pbValidateReport\(state,dates,now,closedKeys\)/);
  assert.match(source, /status='Verzonden'/);
});

test('Heropenen vereist een betekenisvolle reden en Supervisor-recht', () => {
  const route = source.slice(source.indexOf("if(path==='/shift-lock')"), source.indexOf("if(path==='/account'"));
  assert.match(route, /permit\('dienst\.heropenen'\)/);
  assert.match(route, /reason\.length<3\|\|reason\.length>500/);
  assert.match(route, /Dienst heropend: '\+reason/);
});

test('Afgesloten diensten worden door D1-triggers tegen wijzigingen beschermd', () => {
  const locks = source.slice(source.indexOf('async function pbShiftLocks('), source.indexOf('async function seedDb('));
  assert.match(locks, /CREATE TRIGGER IF NOT EXISTS pb_shift_lock_/);
  assert.ok(locks.includes(' BEFORE "+op+" ON planner_data WHEN EXISTS'));
  assert.match(locks, /RAISE\(ABORT,'PB_SHIFT_LOCKED'\)/);
});

test('Push-test meldt provideracceptatie niet als bewezen aflevering', () => {
  assert.match(source, /pushprovider, niet dat de browser de melding al heeft getoond/);
  assert.match(source, /Mag deze browser meldingen tonen/);
});
