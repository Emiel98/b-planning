import test from 'node:test';
import assert from 'node:assert/strict';
import {isolatedEnv,testEnvironmentAllowed} from '../staging-worker.js';
const testURL='https://ploeg-b-planning-test.planningb.workers.dev/';
const base={STAGING_MODE:'isolated',TEST_DATABASE_ID:'e7c1ea96-dd27-496d-998b-49c35bb603b4',DB:{}};
test('Testentry weigert onjuiste databaseverklaring, host of modus',()=>{
 assert.equal(testEnvironmentAllowed(new Request(testURL),base),true);
 for(const patch of [{STAGING_MODE:'production'},{TEST_DATABASE_ID:'e1eca765-a74e-4e3e-927e-587880cae2a7'},{DB:null}])assert.equal(testEnvironmentAllowed(new Request(testURL),{...base,...patch}),false);
 assert.equal(testEnvironmentAllowed(new Request('https://ploeg-b-planning.emiel-lothar-verhagen.workers.dev/'),base),false);
});
test('Werkelijke push- en mailsecrets en backupbindings worden niet doorgegeven',()=>{
 const secret='must-not-survive';const safe=isolatedEnv({...base,LOGIN_PIN:'unused',SESSION_SECRET:'unused',GOOGLE_MAIL_URL:'https://real.invalid',GOOGLE_MAIL_SECRET:secret,VAPID_PRIVATE_KEY:secret,VAPID_PUBLIC_KEY:secret,BACKUPS:{},EXTRA_SERVICE:{}});
 assert.equal(safe.PB_TEST_MODE,true);assert.equal(safe.VAPID_PRIVATE_KEY,undefined);assert.equal(safe.VAPID_PUBLIC_KEY,undefined);assert.equal(safe.BACKUPS,undefined);assert.equal(safe.EXTRA_SERVICE,undefined);assert.notEqual(safe.GOOGLE_MAIL_SECRET,secret);assert.equal(safe.GOOGLE_MAIL_URL,'https://simulation.invalid/blocked');
});

test('Oude staging-hostnaam wordt niet meer geaccepteerd',()=>{assert.equal(testEnvironmentAllowed(new Request('https://ploeg-b-planning-test.emiel-lothar-verhagen.workers.dev/'),base),false);});

test('Alleen-lezen statustokens (P7.22) worden doorgegeven; de allowlist is exact vastgelegd',()=>{
 const env={...base,LOGIN_PIN:'unused',SESSION_SECRET:'unused',GITHUB_STATUS_TOKEN:'gh-fictief',CF_STATUS_TOKEN:'cf-fictief',CF_ACCOUNT_ID:'acc-fictief',VAPID_PRIVATE_KEY:'x',BACKUPS:{},DOCUMENTS:{},VIEWER_PIN:'x',ADMIN_PASSWORD:'x',EXTRA_SERVICE:{}};
 const safe=isolatedEnv(env);
 assert.equal(safe.GITHUB_STATUS_TOKEN,'gh-fictief');assert.equal(safe.CF_STATUS_TOKEN,'cf-fictief');assert.equal(safe.CF_ACCOUNT_ID,'acc-fictief');
 // Een nieuwe doorgifte moet bewust hier worden toegevoegd.
 assert.deepEqual(Object.keys(safe).sort(),['APP_VERSION','BACKUPS','BROWSER','CF_ACCOUNT_ID','CF_STATUS_TOKEN','CF_VERSION_METADATA','DB','DOCUMENTS','GITHUB_STATUS_TOKEN','GOOGLE_MAIL_SECRET','GOOGLE_MAIL_URL','HANDBOOKS','LOGIN_PIN','PB_TEST_MODE','SESSION_SECRET','TEST_OUTBOX'].sort());
 assert.equal(safe.BACKUPS,undefined,'productiebackup niet; STAGING_BACKUPS ontbreekt hier');assert.equal(safe.DOCUMENTS,undefined);
 assert.equal(safe.VAPID_PRIVATE_KEY,undefined);assert.equal(safe.ADMIN_PASSWORD,undefined);assert.equal(safe.EXTRA_SERVICE,undefined);
});
test('Zonder statustokens blijft de staging-app "niet gekoppeld"',()=>{
 const safe=isolatedEnv({...base,LOGIN_PIN:'u',SESSION_SECRET:'u'});
 assert.equal(safe.GITHUB_STATUS_TOKEN,undefined);assert.equal(safe.CF_STATUS_TOKEN,undefined);
});
