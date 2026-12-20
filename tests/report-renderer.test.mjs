import test from 'node:test';
import assert from 'node:assert/strict';
import { reportPrintCss, createReportRenderer } from '../report-renderer.js';
import { readFileSync } from 'node:fs';
const rendererSource = readFileSync(new URL('../report-renderer.js', import.meta.url), 'utf8');

test('A4 portrait includes page numbering and footer', () => {
  const css = reportPrintCss('portrait');
  assert.match(css, /@page\{size:A4 portrait/);
  assert.match(css, /counter\(page\)/);
  assert.match(css, /counter\(pages\)/);
  assert.match(css, /PLOEG B PLANNING/);
});

test('A4 landscape includes page numbering and wide layout', () => {
  const css = reportPrintCss('landscape');
  assert.match(css, /@page\{size:A4 landscape/);
  assert.match(css, /counter\(page\)/);
});

test('Unknown print orientation safely defaults to portrait', () => {
  assert.match(reportPrintCss('sideways'), /@page\{size:A4 portrait/);
});

test('Server-side PDF leaves page numbering to the PDF header and footer template', () => {
  const css = reportPrintCss('portrait', false, false);
  assert.match(css, /@page\{size:A4 portrait/);
  assert.doesNotMatch(css, /counter\(page\)/);
  assert.doesNotMatch(css, /PLOEG B PLANNING/);
});

test('Managementrapport toont of een dienst definitief is afgesloten en door wie', () => {
  assert.ok(rendererSource.includes("state.shiftLocks?.[date+'_'+shift]"));
  assert.match(rendererSource, /Definitief afgesloten door/);
  assert.match(rendererSource, /Niet definitief afgesloten/);
});

function managementReportFor(lock = true, flags = ['names', 'reasons'], selection = null) {
  const state = {
    people: [{ name: 'Robin' }],
    sessions: {
      '2026-12-01_0': {
        date: '2026-12-01',
        shift: 0,
        note: 'Robin ziek, zie overdracht',
        rows: [{ name: 'Robin', attendance: 8, task: 'Autoclaven', hours: 8 }]
      }
    },
    checklists: { '2026-12-01_0': [{title:'Robin ziek, vervanging',done:true}] },
    shiftLocks: lock ? { '2026-12-01_0': 1796083200000 } : {},
    shiftLockActors: lock ? { '2026-12-01_0': 'Supervisor' } : {}
  };
  const groupEmployees = rows => rows.map(row => ({
    name: row.name,
    attendance: row.attendance,
    absenceType: row.absenceType || 'geen',
    absenceHours: row.absenceHours ?? '',
    originShift: row.originShift || '',
    tasks: [{ task: row.task || '', hours: row.hours ?? '' }]
  }));
  const employeeTotals = employee => {
    const regular = employee.tasks.reduce((sum, item) => sum + (item.task && item.task !== 'Overwerk' ? Number(item.hours) || 0 : 0), 0);
    return { regular, overtime: 0, absence: 0, remaining: Number(employee.attendance) - regular };
  };
  const renderer = createReportRenderer({
    state, externalOvertime: [{work_date:'2026-12-01',employee_name:'Robin',other_team:'D',start_time:'06:00',end_time:'08:00',break_minutes:0,net_minutes:120,notes:'Robin ziek, toelichting'}], monthFilter: '2026-12', pbCycleDate: '2026-12-01',
    pbReportDate: '2026-12-01', year: 2026, vacationReportPeriod: 'alle',
    REPORT_OPTIONS: [], printReportSection: () => '', pbCyclePeriod: () => 'Cyclus',
    pbCycleStart: date => date, scheduled: () => 0, pbEmployedOn: () => true,
    groupEmployees, pbControlCheck: () => ({ issues: [] }), employeeTotals,
    num: value => Number(value) || 0, has: value => typeof value === 'number' && Number.isFinite(value),
    hours: value => String(value), isAbsence: () => false, isOvertime: value => value === 'Overwerk',
    addDays: date => date, pDate: date => date.split('-').reverse().join('-'),
    fmt: () => 'maandag', today: () => '2026-12-02',
    esc: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
    names: ['Ochtend', 'Middag', 'Nacht', 'Vrij']
  });
  return renderer.pbManagementReport(false, {
    dates: ['2026-12-01'],
    parts: selection ?? ['summary', 'calendar', 'tasks', 'staff', 'absence', 'daily', 'taskdetail', 'notes', 'checks', 'issues', 'externalOvertime', ...flags]
  });
}

test('Managementrapport vermeldt de definitieve afsluiter bij een afgesloten dienst', () => {
  const html = managementReportFor(true);
  assert.match(html, /Definitief afgesloten/);
  assert.match(html, /Supervisor/);
});

test('Managementrapport signaleert een dienst die nog niet definitief is afgesloten', () => {
  const html = managementReportFor(false);
  assert.match(html, /Niet definitief afgesloten/);
  assert.match(html, /Dienst is nog niet definitief afgesloten/);
});


test('Anonymous reports omit identifying notes, checklist titles and overtime comments', () => {
  const anonymous = managementReportFor(true, ['reasons']);
  assert.doesNotMatch(anonymous, /Robin|Supervisor|vervanging|toelichting/);
  assert.match(anonymous, /Operator [0-9]/);
  assert.match(anonymous, /Afgevinkt/);
  assert.match(anonymous, /Ploeg D/);
});
test('Reason masking also protects free text while keeping operator names and hours', () => {
  const hidden = managementReportFor(true, ['names']);
  assert.doesNotMatch(hidden, /ziek|vervanging|toelichting/);
  assert.match(hidden, /Robin/);
  assert.match(hidden, /Afgevinkt/);
  const original = managementReportFor();
  for (const word of ['overdracht','vervanging','toelichting']) assert.ok(original.includes(word));
});

test('Bundel geeft het rooster geen volgnummer als maandoptie mee', () => {
  const calls = [];
  const renderer = createReportRenderer({
    REPORT_OPTIONS: [['alles', 'Alle rapporten'], ['dag','Dag'], ['uren','Uren'], ['rooster','Rooster']],
    monthFilter: '2026-12', year: 2026, esc: String,
    printReportSection(type, options = null) {
      calls.push([type, options]);
      return '<section>'+type+'</section>';
    }
  });
  const result = renderer.printDocument('alles');
  assert.deepEqual(calls, [['uren',null],['rooster',null]]);
  assert.match(result, /<section>uren<\/section><section>rooster<\/section>/);
});

test('Werkzaamheden per operator toont apart alleen dienst, operator en taken', () => {
  const output = managementReportFor(true, [], ['taskdetail']);
  assert.match(output, /Werkzaamheden en uren/);
  assert.match(output, /Autoclaven: 8 u/);
  assert.match(output, /Operator [0-9]/);
  assert.doesNotMatch(output, /Robin|Supervisor|>Status<|>Aanwezig</);
  const combined = managementReportFor(true, [], ['daily','taskdetail','names']);
  assert.equal(combined.split('Autoclaven: 8 u').length,2);
  assert.match(combined, /Robin/);
  assert.match(combined, /<th[^>]*>Status<\/th>/);assert.match(combined, /<th[^>]*>Aanwezig<\/th>/);
});

test('Managementrapport is compact: lege urenkolommen vallen weg, één dag heeft geen kalender en geen vaste pagina-einden', () => {
  const html = managementReportFor(true);
  assert.doesNotMatch(html, /Kalenderoverzicht/, 'één dag: status staat in de samenvatting');
  assert.match(html, /van 1 verwacht aanwezig/);
  assert.doesNotMatch(html, /<th[^>]*>Opleiding<\/th>/, 'kolom zonder uren is weggelaten');
  assert.match(html, /Weggelaten \(overal 0\)/);
  assert.match(html, /Autoclaven: 8 u/);
  assert.doesNotMatch(html, / \| /, 'werkzaamheden met middenpunt gescheiden');
  const css = reportPrintCss('portrait', false, false);
  assert.match(css, /pb-management-report \.report-section\{break-before:auto!important/);
  assert.match(css, /overflow-wrap:break-word!important/);
  assert.doesNotMatch(css, /report-table td\{[^}]*overflow-wrap:anywhere/, 'tabelcellen breken niet midden in woorden');
});
