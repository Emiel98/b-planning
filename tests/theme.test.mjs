import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {darkColor,darkThemeCss,injectTheme,THEME_HEAD_SCRIPT} from '../theme.js';
import {generate} from '../scripts/build-theme.mjs';
import {DARK_THEME_CSS} from '../theme-dark.generated.js';

test('donkere stijl is actueel gegenereerd uit alle stylesheets',()=>{
 assert.equal(readFileSync(new URL('../theme-dark.generated.js',import.meta.url),'utf8'),generate(),'voer node scripts/build-theme.mjs uit');
});
test('kleurafleiding: lichte vlakken worden donker, donkere tekst licht, accenten blijven',()=>{
 const l=hex=>{const n=parseInt(hex.slice(1),16);return ((n>>16)*0.299+((n>>8)&255)*0.587+(n&255)*0.114)/255;};
 assert.ok(l(darkColor('#ffffff','bg'))<0.15);assert.ok(l(darkColor('#f4f7f6','bg'))<0.15);
 assert.ok(l(darkColor('#183b3e','fg'))>0.7);
 assert.equal(darkColor('#16756b','bg'),null,'verzadigde knopkleur blijft');
 assert.equal(darkColor('#ffffff','fg'),null,'witte tekst op knoppen blijft');
 assert.match(darkColor('rgba(255,255,255,.5)','bg'),/^rgba\(/);
});
test('CSS-omzetting behoudt @media en richt zich alleen op de donkere stijl',()=>{
 const css=darkThemeCss('.a{background:#fff;color:#183b3e;padding:4px}@media(max-width:600px){.b{border:1px solid #e1e9e5}}.c{background:url(x.png)}');
 assert.match(css,/html\[data-theme=dark\] \.a\{background:#[0-9a-f]{6};color:#[0-9a-f]{6}\}/);
 assert.match(css,/@media\(max-width:600px\)\{html\[data-theme=dark\] \.b\{border:1px solid #[0-9a-f]{6}\}\}/);
 assert.doesNotMatch(css,/padding|url\(/);
});
test('ieder HTML-antwoord krijgt het thema vroeg in <head>, één keer',()=>{
 const html=injectTheme('<html><head><title>x</title></head><body></body></html>',DARK_THEME_CSS);
 assert.ok(html.indexOf(THEME_HEAD_SCRIPT)<html.indexOf('</head>'));assert.equal(injectTheme(html,DARK_THEME_CSS),html);
 assert.match(THEME_HEAD_SCRIPT,/pb_theme/);assert.match(THEME_HEAD_SCRIPT,/prefers-color-scheme/);
});
test('app heeft themakeuze per apparaat en een menuzoekveld',()=>{
 const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 for(const v of ['data-theme-choice=\\"light\\"','data-theme-choice=\\"dark\\"','data-theme-choice=\\"system\\"','id=\\"pbMenuSearch\\"','Geen menuonderdeel gevonden.'])assert.ok(s.includes(v),v);
 assert.ok(s.includes('html=injectTheme(html,DARK_THEME_CSS)'));
});
test('praktijktestenlijst in Testcentrum, dashboard en documentatie komt overeen',async()=>{
 const {ACCEPTANCE}=await import('../test-centre.js');const doc=readFileSync(new URL('../docs/PRAKTIJKTESTEN.md',import.meta.url),'utf8');
 for(const t of ACCEPTANCE.filter(t=>!t.id.startsWith('N')))assert.match(doc,new RegExp('\\| '+t.id+' \\|'),t.id);
 assert.match(readFileSync(new URL('../admin-dashboard.js',import.meta.url),'utf8'),new RegExp('num\\('+ACCEPTANCE.length+'-d\\.testing\\.recorded\\)'));
});
test('CSP-hash van het themascript in het testcentrum is actueel',async()=>{
 const {createHash}=await import('node:crypto');const inner=THEME_HEAD_SCRIPT.replace(/^<script>|<\/script>$/g,'');
 const h=createHash('sha256').update(inner).digest('base64');
 assert.ok(readFileSync(new URL('../staging-worker.js',import.meta.url),'utf8').includes("'sha256-"+h+"'"),'werk THEME_SCRIPT_HASH bij in staging-worker.js');
});

test('gegenereerde donkere stijl bevat geen JavaScript-resten die de CSS-parser zouden breken',async()=>{
 const {DARK_THEME_CSS}=await import('../theme-dark.generated.js');
 const outsideAttr=DARK_THEME_CSS.replace(/\[[^\]]*\]/g,'').replace(/url\([^)]*\)/g,'').replace(/content:"[^"]*"/g,'');
 assert.doesNotMatch(outsideAttr,/'\s*\+|\+\s*'|\$\{|`/,'JavaScript-concatenatie in CSS');
 assert.equal((outsideAttr.match(/'/g)||[]).length%2,0,'Onevenwichtige aanhalingstekens');
 let depth=0;for(const ch of DARK_THEME_CSS){if(ch==='{')depth++;if(ch==='}')depth--;assert.ok(depth>=0,'Accolades kloppen niet');}
 assert.equal(depth,0);
});
