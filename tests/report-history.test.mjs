import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');

test('Handmatige PDF-geschiedenis gebruikt bestaande rapportagetabel en rechtencontrole', () => {
  const start = source.indexOf("if(path==='/api/report-history'&&request.method==='GET')");
  const end = source.indexOf("if(path==='/api/report-validation'", start);
  const routes = source.slice(start, end);
  assert.match(routes, /permit\('rapportages\.genereren'\)/);
  assert.match(routes, /SELECT id,kind,period,status,detail,updated FROM pb_report_jobs/);
  assert.match(routes, /INSERT INTO pb_report_jobs/);
  assert.match(routes, /SELECT key,version FROM planner_data/);
  assert.match(routes, /pb_external_overtime/);
  assert.match(routes, /gegevensversie/);
  assert.match(routes, /Venster gesloten · opslag onbekend/);
  assert.doesNotMatch(routes, /CREATE TABLE|ALTER TABLE|DROP TABLE/);
});

test('Rapportagepagina toont verzendhistorie en maakt geen onjuiste claim dat browser-PDF is opgeslagen', () => {
  const start = source.indexOf('async function pbReportHistoryStart(');
  const end = source.indexOf('function renderReports()', start);
  const ui = source.slice(start, end);
  assert.match(ui, /Rapportagegeschiedenis/);
  assert.match(ui, /Verzonden/);
  assert.match(ui, /Geblokkeerd/);
  assert.match(ui, /browser niet bevestigen of het bestand daadwerkelijk is opgeslagen/);
  assert.match(ui, /pbReportHistoryStart/);
  assert.match(ui, /pbReportHistoryClose/);
});

test('Rapportagedashboard voert maandcontrole uit via servervalidatie', () => {
  const start = source.indexOf('async function loadReportReadiness()');
  const end = source.indexOf('async function loadReportHistory()', start);
  const ui = source.slice(start, end);
  assert.match(ui, /\/api\/report-validation/);
  assert.match(ui, /Rapportagecontrole akkoord/);
  assert.match(ui, /Toekomstige diensten worden pas gecontroleerd/);
  assert.match(source, /pb-report-readiness-check/);
});

test('Automatische rapportage logt ongeldige diensttijden en herstelt de status na correctie', () => {
  const start = source.indexOf('async function pbMailTick(');
  const end = source.indexOf('function pbMailTestLabel(', start);
  const tick = source.slice(start, end);
  assert.match(tick, /Diensttijden:/);
  assert.match(tick, /status='Geblokkeerd'/);
  assert.match(tick, /status='Opgelost'/);
});
