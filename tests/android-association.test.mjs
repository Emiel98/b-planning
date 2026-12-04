import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../worker.js';

const certificate = JSON.parse(await readFile(new URL('../android/release-certificate.json', import.meta.url), 'utf8'));

test('Android association is public and matches the release certificate', async () => {
  const response = await worker.fetch(new Request('https://ploeg-b-planning.planningb.workers.dev/.well-known/assetlinks.json'), {});
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Content-Type'), /^application\/json/);
  assert.equal(response.headers.get('Location'), null);
  const links = await response.json();
  const current = links.find(link => link.target.package_name === certificate.package_name);
  assert.ok(current, 'Published app identity is present');
  assert.deepEqual(current.target.sha256_cert_fingerprints, certificate.sha256_cert_fingerprints);
  assert.deepEqual(current.relation, ['delegate_permission/common.handle_all_urls']);
  const existing = links.find(link => link.target.package_name === 'nl.ploegb.planning');
  assert.deepEqual(existing.target.sha256_cert_fingerprints, ['E7:C7:A7:A2:C9:32:F5:87:DC:5D:45:75:25:18:B9:50:2E:6B:71:45:62:28:AB:E1:B5:72:5D:29:E9:CB:E9:15']);
  assert.ok(links.every(link => link.target.namespace === 'android_app'));
  assert.equal(response.headers.get('Set-Cookie'), null);
});

test('app launch and verification use the same production origin', async () => {
  const manifest = await readFile(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  const strings = await readFile(new URL('../android/app/src/main/res/values/strings.xml', import.meta.url), 'utf8');
  const origin = 'https://ploeg-b-planning.planningb.workers.dev';
  assert.ok(manifest.includes('android:value="' + origin + '/"'));
  assert.ok(manifest.includes('android:host="ploeg-b-planning.planningb.workers.dev"'));
  assert.ok(strings.includes(origin));
  assert.ok(!manifest.includes('emiel-lothar-verhagen.workers.dev'));
  assert.ok(!manifest.includes('ploeg-b-planning-test'));
});
