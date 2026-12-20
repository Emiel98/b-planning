// Genereert theme-dark.generated.js uit alle stylesheets van de app (PAGE_TEMPLATE, beheerschermen en modules).
// Gebruik: node scripts/build-theme.mjs   (tests/theme.test.mjs controleert dat het resultaat actueel is)
import {readFileSync,writeFileSync} from 'node:fs';
import {collectCss,buildThemeBlock} from '../theme.js';
export function generate(){
 const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 const line=worker.split('\n').find(l=>l.startsWith('const PAGE_TEMPLATE = '));
 const template=JSON.parse(line.slice(line.indexOf('"'),line.lastIndexOf('"')+1));
 const modules=['worker.js','app-settings.js','admin-dashboard.js','system-status.js','document-centre.js','process-ui.js','production-ui.js','recovery.js','report-renderer.js','security.js','date-fields.js','mobile-navigation.js','ios-pwa.js','native-push.js','staging-worker.js','staging-fixtures.js','test-centre.js','account-detail.js','handbooks.js','background-jobs.js','backup-archive.js'].map(f=>{try{return readFileSync(new URL('../'+f,import.meta.url),'utf8');}catch{return '';}});
 const css=collectCss([template,...modules.map(m=>m.replace(line,''))])+'\n'+modules.map(m=>[...m.matchAll(/export const [A-Z_]*CSS\s*=\s*`([\s\S]*?)`;/g),...m.matchAll(/export const [A-Z_]*CSS\s*=\s*'((?:[^'\\\n]|\\.)*)';/g)].map(x=>x[1]).join('\n')).join('\n');
 return '// Automatisch gegenereerd door scripts/build-theme.mjs. Niet handmatig wijzigen.\nexport const DARK_THEME_CSS='+JSON.stringify(buildThemeBlock(css))+';\n';
}
if(import.meta.url===`file://${process.argv[1]}`){writeFileSync(new URL('../theme-dark.generated.js',import.meta.url),generate());console.log('theme-dark.generated.js bijgewerkt');}
