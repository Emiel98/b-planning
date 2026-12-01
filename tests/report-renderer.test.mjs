import test from 'node:test';
import assert from 'node:assert/strict';
import { reportPrintCss } from '../report-renderer.js';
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
  assert.match(rendererSource, /state\.shiftLocks\?\.\[date\+'_\'+shift\]/);
  assert.match(rendererSource, /Definitief afgesloten door/);
  assert.match(rendererSource, /Niet definitief afgesloten/);
});
