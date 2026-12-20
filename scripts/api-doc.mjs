// Genereert docs/API.md: alle HTTP-routes van worker.js en staging-worker.js, automatisch afgeleid uit de code.
// Gebruik: node scripts/api-doc.mjs   (tests/api-doc.test.mjs controleert dat docs/API.md actueel is)
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);

// Korte omschrijving per routegroep (voorvoegsel). De langste passende sleutel wint.
export const GROUPS={
 '/':'Applicatie (UI-pagina, manifest, iconen, service worker)',
 '/api/':'JSON-API van de planner',
 '/api/health':'Publieke gezondheidscontrole (geen gegevens)',
 '/api/bootstrap':'Begintoestand na inloggen',
 '/api/state':'Plannergegevens lezen/opslaan met versiecontrole',
 '/api/sync':'Deltasynchronisatie',
 '/api/push':'Webpushmeldingen',
 '/api/native-push':'Android-pushkoppeling',
 '/api/documents':'Documentencentrum',
 '/api/process':'Procesbeheer (berekeningen, routes, configuratie)',
 '/api/production-plan':'Oude productieplanning (Rekenmodule)',
 '/api/vacations':'Vakanties en afwezigheid',
 '/api/external-overtime':'Extern overwerk',
 '/api/shift-draft':'Conceptregistraties per dienst',
 '/api/shift-draft-review':'Beoordeling conceptregistraties',
 '/api/personnel-forecast':'Personeelsprognose',
 '/api/personnel-planning':'Personeelsplanning',
 '/api/restore':'Herstelpunten terugzetten',
 '/api/business-restore':'Bedrijfsherstel (gecontroleerd terugzetten)',
 '/login':'Inloggen','/logout':'Uitloggen','/activate':'Account activeren','/passkey/':'Passkeys/biometrie',
 '/account':'Eigen account (pincode, tweestapsverificatie)',
 '/accounts':'Medewerkersaccounts beheren','/roles':'Rollen & rechten','/security':'Beveiliging en apparaten',
 '/backups':'Back-up & herstel','/system-status':'Systeemstatus, schema en migraties','/admin-dashboard':'Beheerdersdashboard',
 '/app-settings':'Applicatie-instellingen','/report-mail':'Automatische rapportages','/documents':'Documentencentrum',
 '/test-centre':'Testcentrum (alleen staging)',
};
const describe=p=>{let best='';for(const k of Object.keys(GROUPS))if(p.startsWith(k)&&k.length>best.length)best=k;return GROUPS[best]||'';};

export function scanRoutes(file){
 const src=readFileSync(new URL(file,root),'utf8').split('\n');
 const routes=new Map();
 src.forEach((line,i)=>{
  if(line.startsWith('const PAGE_TEMPLATE'))return;
  const found=[];
  for(const m of line.matchAll(/(?:path|pathname|url\.pathname)\s*===\s*'(\/[^']*)'/g))found.push([m[1],'exact',m.index]);
  for(const m of line.matchAll(/(?:path|pathname|url\.pathname)\.startsWith\('(\/[^']*)'\)/g))found.push([m[1]+'*','prefix',m.index]);
  for(const m of line.matchAll(/\[((?:'\/[^']*',?)+)\]\.includes\((?:path|pathname)\)/g))for(const p of m[1].match(/'\/[^']*'/g))found.push([p.slice(1,-1),'exact',m.index]);
  for(const [p,kind,at] of found){
   // Context: de rest van deze regel en de volgende regels tot de volgende routevergelijking (max. 25).
   let ctx=line.slice(at,at+1500);for(let j=i+1;j<Math.min(src.length,i+25)&&!/path\s*===\s*'\/|path\.startsWith\('\//.test(src[j]);j++)ctx+='\n'+src[j];
   const methods=new Set([...ctx.matchAll(/method\s*[!=]==\s*'(GET|POST|PUT|DELETE|PATCH|HEAD)'/g)].map(x=>x[1]));
   const rights=new Set([...ctx.matchAll(/permit\('([a-z_.]+)'\)/g)].map(x=>x[1]));
   const owner=/identity\.userId\s*!==\s*null|identity\.userId\s*===\s*null/.test(ctx);
   const csrf=/csrfOK\(/.test(ctx);
   const inputs=new Set([...ctx.matchAll(/(?:form|fd|data)\.get(?:All)?\('([a-zA-Z_][\w-]*)'\)/g),...ctx.matchAll(/(?:body|payload|input)\.([a-zA-Z_]\w*)/g),...ctx.matchAll(/searchParams\.get\('([\w-]+)'\)/g)].map(x=>x[1]).filter(x=>!['length','map','filter','get'].includes(x)));
   const errors=new Set([...ctx.matchAll(/respond\(\{error:'([^']{1,90})'\},(\d{3})\)/g)].map(x=>x[2]+' '+x[1]));
   const output=new Set([/respond\(/.test(ctx)?'JSON':'',/screen\(|text\/html|page\(/.test(ctx)?'HTML':'',/Response\.redirect\(/.test(ctx)?'303-doorverwijzing':'',/application\/pdf|pdf/i.test(ctx)?'PDF':''].filter(Boolean));
   const writes=/\.run\(\)|\.batch\(|pbLog\(|\.put\(|INSERT |UPDATE |DELETE /.test(ctx);
   const prev=routes.get(p);
   if(prev){prev.lines.push(i+1);methods.forEach(x=>prev.methods.add(x));rights.forEach(x=>prev.rights.add(x));prev.owner||=owner;prev.csrf||=csrf;prev.writes||=writes;inputs.forEach(x=>prev.inputs.add(x));errors.forEach(x=>prev.errors.add(x));output.forEach(x=>prev.output.add(x));}
   else routes.set(p,{path:p,kind,file,lines:[i+1],methods,rights,owner,csrf,inputs,errors,output,writes});
  }
 });
 return [...routes.values()].sort((a,b)=>a.path.localeCompare(b.path));
}

// Tests die een route letterlijk aanroepen.
function testIndex(){const dir=new URL('tests/',root),out=new Map();for(const f of readdirSync(dir).filter(f=>f.endsWith('.test.mjs')&&f!=='api-doc.test.mjs').sort())out.set(f,readFileSync(new URL(f,dir),'utf8'));return out;}
export function apiDoc(){
 const all=[...scanRoutes('worker.js'),...scanRoutes('staging-worker.js').map(r=>({...r,staging:true}))];
 const tests=testIndex();
 const testsFor=r=>{const base=r.path.replace(/\*$/,'');if(base==='/')return [];return [...tests].filter(([,t])=>t.includes("'"+base)||t.includes('"'+base)||t.includes('`'+base)).map(([f])=>f);};
 const esc=s=>String(s).replace(/\|/g,'\\|');
 let out='# API- en routedocumentatie\n\n> Automatisch gegenereerd door `node scripts/api-doc.mjs` uit `worker.js` en `staging-worker.js`. Niet handmatig wijzigen; `tests/api-doc.test.mjs` faalt als dit document achterloopt.\n\n';
 out+='## Algemene regels\n\n- **Authenticatie:** sessiecookie na inloggen met pincode (en apparaatkoppeling of passkey). Zonder geldige sessie geeft de API 401 en een pagina de inlogpagina.\n- **Schrijfacties** (POST) vereisen een `Origin`-header van dezelfde site (CSRF-controle, `csrfOK`).\n- **Rechten** komen uit de rechtencatalogus (zie [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md)). De hoofdbeheerder heeft alle rechten. Een kolom "Alleen hoofdbeheerder" betekent dat de code expliciet `identity.userId===null` eist.\n- **Versieconflicten:** opslaan van plannergegevens gebruikt versienummers; een verouderde versie geeft 409 met de actuele gegevens.\n- **Foutmeldingen** zijn JSON `{error:"…"}` in het Nederlands; technische details komen alleen als foutcode in het technische logboek (nooit stacktraces of geheimen).\n- **Testfuncties** (`/test-centre*`) bestaan alleen in `staging-worker.js` en zijn op productie onbereikbaar.\n\n';
 out+='Methoden en rechten zijn automatisch uit de omringende code afgeleid en dienen als wegwijzer: de code is leidend. Een leeg veld betekent dat er in de directe omgeving geen controle is gevonden (bijvoorbeeld omdat de controle centraal of in een module gebeurt).\n\n';
 out+=`Totaal: **${all.length} routes** (${all.filter(r=>r.staging).length} alleen op staging).\n\n| Route | Functie | Methoden | Rechten | Alleen hoofdbeheerder | CSRF | Bron |\n|---|---|---|---|---|---|---|\n`;
 for(const r of all)out+=`| \`${esc(r.path)}\` | ${esc(describe(r.path.replace(/\*$/,'')))}${r.staging?' (staging)':''} | ${[...r.methods].sort().join(', ')||'—'} | ${[...r.rights].sort().map(x=>'`'+x+'`').join(', ')||'—'} | ${r.owner?'ja':''} | ${r.csrf?'ja':''} | \`${r.file}\` |\n`;
 out+='\n## Details per route\n\nPer route: verwachte invoer (formulier-, JSON- en queryvelden die de code leest), uitvoer, foutmeldingen die direct in de route staan, of de route gegevens wijzigt, en de tests die de route aanroepen. Voorbeelden bevatten nooit echte personeelsgegevens, tokens of geheimen.\n';
 for(const r of all){const t=testsFor(r);out+=`\n### \`${r.path}\`${r.staging?' (alleen staging)':''}\n\n- Functie: ${describe(r.path.replace(/\*$/,''))||'—'}\n- Methoden: ${[...r.methods].sort().join(', ')||'niet expliciet beperkt'}\n- Bevoegdheid: ${[...r.rights].sort().map(x=>'`'+x+'`').join(', ')||'ingelogde gebruiker of publiek (zie code)'}${r.owner?'; alleen hoofdbeheerder':''}\n- Invoer: ${[...r.inputs].sort().map(x=>'`'+x+'`').join(', ')||'—'}\n- Uitvoer: ${[...r.output].join(', ')||'—'}\n- Wijzigt gegevens: ${r.writes?'ja':'nee (niet in de directe code gevonden)'}\n- Foutmeldingen: ${[...r.errors].sort().map(x=>'`'+x.replace(/`/g,"'")+'`').join('; ')||'—'}\n- Tests: ${t.map(x=>'`'+x+'`').join(', ')||'geen directe test gevonden'}\n`;}
 return out;
}
if(import.meta.url===`file://${process.argv[1]}`){const d=apiDoc();writeFileSync(new URL('docs/API.md',root),d);console.log((d.match(/^\| `/gm)||[]).length+' routes');}
