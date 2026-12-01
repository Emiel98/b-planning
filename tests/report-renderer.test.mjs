import test from 'node:test';
import assert from 'node:assert/strict';
import { reportPrintCss } from '../report-renderer.js';

test('A4 portrait includes page numbering and footer', () => {
  const css = reportPrintCss('portrait');
  assert.match(css, /@page\\{size:A4 portrait/);
  assert.match(css, /counter\\(page\\)/);
  assert.match(css, /counter\\(pages\\)/);
  assert.match(css, /PLOEG B PLANNING/);
});

test('A4 landscape includes page numbering and wide layout', () => {
  const css = reportPrintCss('landscape');
  assert.match(css, /@page\\{size:A4 landscape/);
  assert.match(css, /counter\\(page\\)/);
});

test('Unknown print orientation safely defaults to portrait', () => {
  assert.match(reportPrintCss('sideways'), /@page\\{size:A4 portrait/);
});
