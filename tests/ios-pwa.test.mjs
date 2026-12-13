import test from 'node:test';
import assert from 'node:assert/strict';
import {addIosSupport,IOS_CSS,iosClient} from '../ios-pwa.js';
import {readFileSync} from 'node:fs';

const html='<!doctype html><html lang="nl"><head><title>Ploeg B</title></head><body><main>Planning</main></body></html>';
test('iOS metadata and shared layout are injected once',()=>{
 const first=addIosSupport(html);
 assert.match(first,/rel="manifest" href="\/manifest.webmanifest"/);
 assert.match(first,/rel="apple-touch-icon"/);
 assert.match(first,/name="apple-mobile-web-app-capable" content="yes"/);
 assert.equal(addIosSupport(first),first);
 assert.equal((first.match(/id="pb-ios-client"/g)||[]).length,1);
});
test('existing install metadata and report-only pages are preserved',()=>{
 const existing=html.replace('</head>','<link rel="manifest" href="/manifest.webmanifest"></head>');
 assert.equal((addIosSupport(existing).match(/rel="manifest"/g)||[]).length,1);
 const report=html.replace('<body>','<body class="printing-report">');
 assert.equal(addIosSupport(report),report);
 assert.equal(addIosSupport('<h2>Fout</h2>'),'<h2>Fout</h2>');
});
test('safe areas, keyboard and readable form fields',()=>{
 for(const term of ['safe-area-inset-top','safe-area-inset-bottom','safe-area-inset-left','safe-area-inset-right','100dvh','font-size:16px','pb-ios-keyboard'])assert.ok(IOS_CSS.includes(term),term);
});
test('browser code is self-contained and syntactically valid',()=>{
 assert.doesNotThrow(()=>new Function('('+iosClient.toString()+')();'));
});
test('badge integration uses account-scoped reads and CSRF-protected mutation',()=>{
 const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.match(worker,/html=addIosSupport\(html\)/);
 assert.match(worker,/SELECT COUNT\(\*\) AS amount FROM pb_messages WHERE user_id=\? AND read_at IS NULL/);
 assert.match(worker,/UPDATE pb_messages SET read_at=\? WHERE user_id=\? AND id<=\? AND read_at IS NULL/);
 assert.match(worker,/path==='\/api\/notifications\/read'&&request.method==='POST'[\s\S]{0,150}csrfOK\(request,url\)/);
 assert.match(worker,/navigator\.setAppBadge\(payload\.unread\)/);
 assert.match(worker,/Pushmeldingen op iPhone of iPad/);
});
