import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
const start = source.indexOf('const PAGE = ') + 'const PAGE = '.length;
const stop = source.indexOf(';\nconst SEED = ', start);
const html = JSON.parse(source.slice(start, stop));
const embedded = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

test('Worker en ingesloten webapp bevatten geldige JavaScript-syntaxis', () => {
 assert.ok(embedded, 'Webapp-script aanwezig');
 new vm.Script(source.replace(/^import .*;\n/gm, '').replace('export default {', 'const worker = {'), { filename: 'worker.js' });
 new vm.Script(embedded, { filename: 'webapp.js' });
});
test('Bestaande D1-binding en dagelijkse cron blijven intact', () => {
 assert.equal(config.d1_databases[0].binding, 'DB');
 assert.equal(config.d1_databases[0].database_id, 'e1eca765-a74e-4e3e-927e-587880cae2a7');
 assert.deepEqual(config.triggers.crons, ['0 2 * * *']);
});
test('Toegangscontrole voor beheerfuncties en persoonlijke gegevens aanwezig', () => {
 for (const route of ['/changes', '/backups', '/my-year', '/notifications']) assert.ok(source.includes("path==='"+route+"'"));
 assert.ok(source.includes("role!=='admin'"));
 assert.ok(source.includes('identity.userId'));
 assert.ok(source.includes('person_id'));
});
test('Nieuwe databasetabellen, roosterjaren en vakantie-intrekking aanwezig', () => {
 for (const table of ['pb_change_log', 'pb_messages', 'pb_backups', 'pb_backup_values']) assert.ok(source.includes('CREATE TABLE IF NOT EXISTS '+table));
 assert.ok(source.includes("['GET','POST','PUT','DELETE']"));
 assert.ok(embedded.includes('Array.from({length:9}'));
});

test('Web Push gebruikt persoonlijke accountrechten en een bestaande serviceworker', () => {
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_push_subscriptions'));
 assert.ok(source.includes("path==='/api/push/subscribe'"));
 assert.ok(source.includes("path==='/api/push/unsubscribe'"));
 assert.ok(source.includes("if(!identity.userId||!csrfOK(request,url))"));
 assert.ok(source.includes("user_id=?"));
 assert.ok(source.includes("self.addEventListener('push'"));
 const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url),'utf8'));
 assert.equal(packageJson.dependencies['@mmmike/web-push'], '1.5.0');
});

test('Een apparaat blijft aan exact een persoonlijk account gekoppeld',()=>{
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_devices'));
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_session_devices'));
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_device_codes'));
 assert.ok(source.includes('account.id!==device.user_id'), 'PIN van ander account wordt geweigerd');
 assert.ok(source.includes('if(!device||device.user_id!==row.user_id||device.id!==paired.device_id)return null'), 'sessie gebonden aan apparaat');
 assert.ok(source.includes("path==='/device/unlink'"), 'volledig afmelden vanaf PIN-scherm');
 assert.ok(source.includes("path==='/device/activate'"), 'nieuw apparaat vereist eigen code');
 assert.ok(source.includes("path==='/accounts/device-code'"), 'beheerder kan extra apparaatcode maken');
 assert.ok(source.includes("if(path==='/logout')"), 'bestaande vergrendeling blijft bestaan');
 assert.ok(source.includes("DELETE FROM pb_push_subscriptions WHERE device_id=?"), 'push op afgemeld apparaat wordt ingetrokken');
});

test('Oorspronkelijke beheerders-PIN mag op gekoppelde apparaten zonder her-koppeling',()=>{
 assert.ok(source.includes('if(!legacyAdmin){'), 'beheerder is uitgezonderd van de apparaatcheck');
 assert.ok(source.includes("return issueSession(env.DB,env,account?account.role:'admin',account?account.id:null,url.origin,account?device.id:null)"));
 assert.ok(source.includes("if(!account||account.id!==device.user_id)return loginPage"));
});

test('Elke extra apparaatcode kan onafhankelijk en slechts eenmaal worden gebruikt',()=>{
 assert.ok(source.includes('DELETE FROM pb_device_codes WHERE expires_at<=?'));
 assert.ok(source.includes('INSERT INTO pb_device_codes(lookup,user_id,salt,hash,expires_at)'));
 assert.ok(source.includes('DELETE FROM pb_device_codes WHERE lookup=? AND expires_at>?'));
 const section=source.slice(source.indexOf('async function pbDeviceActivationCode'),source.indexOf('async function pbIssuePairedSession'));
 assert.ok(!section.includes('DELETE FROM pb_device_codes WHERE user_id=?'), 'een nieuwe code wist eerdere geldige codes niet');
});
