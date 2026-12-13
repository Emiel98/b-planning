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
  assert.match(route, /pbShiftCloseCheck\(snapshot\.state,date,shift,Date\.now\(\),permit\('dienst\.voortijdig_afsluiten'\),f\.get\('early_confirm'\)==='1'\)/);
  assert.ok(route.includes('Number(current.version)!==Number(before.version)'));
  assert.ok(route.includes('AND version=?) AND NOT EXISTS (SELECT 1 FROM pb_shift_drafts WHERE key=?) AND NOT EXISTS (SELECT 1 FROM pb_duty_tasks WHERE shift_key=? AND done=0)'));
  assert.match(route, /Number\(pending\.n\)/);
  assert.match(route, /json_each\(p\.value, \?\)/);
  assert.match(route, /inserted\.meta\?\.changes/);
});

test('PDF-validatie leest afgesloten diensten uit D1', () => {
  const start = source.indexOf("if(path==='/api/report-validation'");
  const end = source.indexOf("if(path==='/report-mail'", start);
  assert.ok(start >= 0 && end > start, 'PDF-validatieroute moet aanwezig zijn');
  const route = source.slice(start, end);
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


test('Extra registratie moet de volledige dienstduur verantwoorden', () => {
  const start = source.indexOf('function pbReportEnd(');
  const end = source.indexOf('async function pbMailSettings', start);
  const helper = source.slice(start, end);
  const validate = vm.runInNewContext(helper + ';pbValidateReport;', {
    scheduledServer: () => 0,
    pbEmploymentToday: () => '2026-12-02',
    pbReportEnd: () => 0,
    pbReportCore: {
      pbAmsterdamInstant: () => 0,
      has: value => typeof value === 'number' && Number.isFinite(value),
      hours: value => String(value),
      groupEmployees: rows => rows.map(row => ({ ...row, tasks: [] })),
      employeeTotals: entry => ({ remaining: entry.attendance - (entry.regular || 0) }),
      pbControlCheck: () => ({ issues: [] })
    }
  });
  const base = {
    settings: { morning: '06:00', afternoon: '14:00', night: '22:00' },
    sessions: {
      '2026-12-01_0': { date: '2026-12-01', shift: 0, rows: [{ name: 'Robin' }] },
      '2026-12-01_1': { date: '2026-12-01', shift: 1, rows: [{ name: 'Sam', attendance: 6, regular: 6, absenceType: 'ziek', absenceHours: 1 }] }
    }
  };
  const issues = validate(base, ['2026-12-01'], Date.now(), new Set(['session/2026-12-01_0']));
  assert.ok(issues.some(issue => issue.includes('extra registratie Sam verantwoordt 7 van 8 diensturen')));
});

test('Complete extra registratie wordt niet onterecht geblokkeerd', () => {
  const start = source.indexOf('function pbReportEnd(');
  const end = source.indexOf('async function pbMailSettings', start);
  const helper = source.slice(start, end);
  const validate = vm.runInNewContext(helper + ';pbValidateReport;', {
    scheduledServer: () => 0,
    pbEmploymentToday: () => '2026-12-02',
    pbReportEnd: () => 0,
    pbReportCore: {
      pbAmsterdamInstant: () => 0,
      has: value => typeof value === 'number' && Number.isFinite(value),
      hours: value => String(value),
      groupEmployees: rows => rows.map(row => ({ ...row, tasks: [] })),
      employeeTotals: entry => ({ remaining: entry.attendance - (entry.regular || 0) }),
      pbControlCheck: () => ({ issues: [] })
    }
  });
  const state = {
    settings: { morning: '06:00', afternoon: '14:00', night: '22:00' },
    sessions: {
      '2026-12-01_0': { date: '2026-12-01', shift: 0, rows: [{ name: 'Robin' }] },
      '2026-12-01_1': { date: '2026-12-01', shift: 1, rows: [{ name: 'Sam', attendance: 7, regular: 7, absenceType: 'ziek', absenceHours: 1 }] }
    }
  };
  const issues = validate(state, ['2026-12-01'], Date.now(), new Set(['session/2026-12-01_0']));
  assert.deepEqual([...issues], []);
});

test('Ongeldige diensttijden blokkeren rapportage met een duidelijke fout', () => {
  const start = source.indexOf('function pbReportEnd(');
  const end = source.indexOf('async function pbMailSettings', start);
  const helper = source.slice(start, end);
  const validate = vm.runInNewContext(helper + ';pbValidateReport;', {
    scheduledServer: () => 0,
    pbEmploymentToday: () => '2026-12-02',
    pbReportEnd: () => 0,
    pbReportCore: {
      pbAmsterdamInstant: () => 0,
      has: value => typeof value === 'number' && Number.isFinite(value),
      hours: value => String(value),
      groupEmployees: rows => rows.map(row => ({ ...row, tasks: [] })),
      employeeTotals: entry => ({ remaining: entry.attendance - (entry.regular || 0) }),
      pbControlCheck: () => ({ issues: [] })
    }
  });
  const state = {
    settings: { morning: '26:00', afternoon: '14:00', night: '22:00' },
    sessions: { '2026-12-01_0': { date: '2026-12-01', shift: 0, rows: [{ name: 'Robin' }] } }
  };
  const issues = validate(state, ['2026-12-01'], Date.now(), new Set(['session/2026-12-01_0']));
  assert.ok(issues.some(issue => issue.includes('diensttijden ontbreken of zijn ongeldig')));
});


test('Toekomstige diensten blokkeren een rapportage niet vóór hun eindtijd', () => {
  const start = source.indexOf('function pbReportEnd(');
  const end = source.indexOf('async function pbMailSettings', start);
  const helper = source.slice(start, end);
  const now = 1000;
  const validate = vm.runInNewContext(helper + ';pbValidateReport;', {
    scheduledServer: () => 0,
    pbEmploymentToday: () => '2026-12-01',
    pbMailAdd: date => date,
    pbReportCore: {
      pbAmsterdamInstant: () => now + 60000,
      has: value => typeof value === 'number' && Number.isFinite(value),
      hours: value => String(value),
      groupEmployees: rows => rows.map(row => ({ ...row, tasks: [] })),
      employeeTotals: entry => ({ remaining: entry.attendance - (entry.regular || 0) }),
      pbControlCheck: () => ({ issues: [] })
    }
  });
  const state = {
    settings: { morning: '06:00', afternoon: '14:00', night: '22:00' },
    sessions: {}
  };
  assert.deepEqual([...validate(state, ['2026-12-01'], now, new Set())], []);
});

test('Verstreken dienst zonder definitieve afsluiting blokkeert de rapportage', () => {
  const start = source.indexOf('function pbReportEnd(');
  const end = source.indexOf('async function pbMailSettings', start);
  const helper = source.slice(start, end);
  const now = 1000;
  const validate = vm.runInNewContext(helper + ';pbValidateReport;', {
    scheduledServer: () => 0,
    pbEmploymentToday: () => '2026-12-01',
    pbMailAdd: date => date,
    pbReportCore: {
      pbAmsterdamInstant: () => now - 60000,
      has: value => typeof value === 'number' && Number.isFinite(value),
      hours: value => String(value),
      groupEmployees: rows => rows.map(row => ({ ...row, tasks: [] })),
      employeeTotals: entry => ({ remaining: entry.attendance - (entry.regular || 0) }),
      pbControlCheck: () => ({ issues: [] })
    }
  });
  const state = {
    settings: { morning: '06:00', afternoon: '14:00', night: '22:00' },
    sessions: {}
  };
  const issues = validate(state, ['2026-12-01'], now, new Set());
  assert.ok(issues.some(issue => issue.includes('dienst is nog niet definitief afgesloten')));
});

test('Voortijdig afsluiten vereist recht en bevestiging en blokkeert onvolledige of toekomstige diensten', () => {
  const helper = source.slice(source.indexOf('function pbShiftCloseCheck('), source.indexOf('function pbValidateReport(', source.indexOf('function pbShiftCloseCheck(')));
  const state = { sessions: { '2026-12-01_0': { rows: [{ name: 'Robin' }] } } };
  const make = (start, issues = []) => vm.runInNewContext(helper + ';pbShiftCloseCheck;', {
    pbReportEnd: () => 200,
    pbDutyStart: () => start,
    pbReportCore: { pbControlCheck: () => ({ issues }) }
  });
  const check = make(50);
  assert.equal(check(state, '2026-12-01', 0, 100, false, true).ok, false);
  assert.equal(check(state, '2026-12-01', 0, 100, true, false).ok, false);
  assert.equal(check(state, '2026-12-01', 0, 100, true, true).ok, true);
  assert.equal(check(state, '2026-12-01', 0, 100, true, true).early, true);
  assert.equal(make(150)(state, '2026-12-01', 0, 100, true, true).ok, false);
  assert.equal(make(50, ['Procesuren ontbreken'])(state, '2026-12-01', 0, 100, true, true).ok, false);
  assert.equal(check(state, '2026-12-01', 0, 200, false, false).ok, true);
  assert.equal(check({ sessions: {} }, '2026-12-01', 0, 100, true, true).ok, false);
});
test('Voortijdige afsluiting blijft controleerbaar en automatische mail wacht op de eindtijd', () => {
  assert.ok(source.includes("'dienst.voortijdig_afsluiten','Dienst voortijdig definitief afsluiten',['supervisor']"));
  assert.ok(source.includes("check.early?'Voortijdig afgesloten; expliciet bevestigd':''"));
  assert.ok(source.includes("early_confirm:early?'1':'0'"));
  assert.ok(source.includes('end+c.delay*60000>now'));
});
