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

function managementReportFor(lock = true) {
  const state = {
    people: [{ name: 'Robin' }],
    sessions: {
      '2026-12-01_0': {
        date: '2026-12-01',
        shift: 0,
        rows: [{ name: 'Robin', attendance: 8, task: 'Autoclaven', hours: 8 }]
      }
    },
    checklists: {},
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
    state, externalOvertime: [], monthFilter: '2026-12', pbCycleDate: '2026-12-01',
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
    parts: ['summary', 'calendar', 'tasks', 'staff', 'absence', 'daily', 'taskdetail', 'notes', 'checks', 'issues', 'names', 'reasons']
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
