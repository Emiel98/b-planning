// Bouwt de handboeken (P7.1): handboeken/<id>.md → handboeken/dist/<id>.json (online), <id>.pdf (afdruk) en
// manifest.json met controlesommen, hoofdstuk-hashes en automatische controles.
// Gebruik: node scripts/handboeken/build.mjs            (alles; PDF via Chromium, PB_CHROMIUM)
//          node scripts/handboeken/build.mjs --check    (alleen controleren, niets schrijven; gebruikt door de tests)
import {readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';

const root=new URL('../../',import.meta.url),HB=new URL('handboeken/',root),DIST=new URL('handboeken/dist/',root),IMG=new URL('handboeken/dist/img/',root);
const sha=b=>createHash('sha256').update(b).digest('hex');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/&/g,'en').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
const pkg=JSON.parse(readFileSync(new URL('package.json',root),'utf8'));

// Menuteksten uit de echte navigatie: voor de controle op gewijzigde menuonderdelen.
export function menuLabels(){
 const src=readFileSync(new URL('worker.js',root),'utf8');
 const page=JSON.parse(src.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice(22).replace(/;$/,''));
 const pick=start=>{const i=page.indexOf(start);return page.slice(i,page.indexOf('\n',i));};
 const gs=page.indexOf('const pbNavGroups=['),ge=page.indexOf('];',gs)+2;
 const {nav,pbNavGroups}=vm.runInNewContext([pick('const PB_MANAGEMENT_PATHS='),pick('const nav='),page.slice(gs,ge)].join('\n')+';({nav,pbNavGroups})',{icon:()=>''});
 const labels=new Set([...nav.map(n=>n[1]),...pbNavGroups.map(g=>g[1])]);
 const vs=page.indexOf('function pbViewerNavigation(');for(const m of page.slice(vs,page.indexOf('\n}',vs)).matchAll(/'([A-Z][A-Za-zë &-]{2,40})'/g))labels.add(m[1]);
 for(const extra of ['Instellingen','Mijn dienst','Supervisor-dashboard'])labels.add(extra);
 return labels;
}

function inline(t,ctx){
 // Menupaden eerst (vóór het escapen), zodat & en > in "Beheer & beveiliging > …" goed worden herkend.
 const menus=[];
 t=t.replace(/\[\[([^\]]+)\]\]/g,(_,p)=>{const parts=p.split('>').map(x=>x.trim());for(const x of parts)if(!ctx.labels.has(x))ctx.errors.push(`Onbekend menuonderdeel "${x}" in [[${p}]] (hoofdstuk ${ctx.chapter}).`);menus.push('<span class="menu">'+parts.map(esc).join(' › ')+'</span>');return '\u0000'+(menus.length-1)+'\u0000';});
 return esc(t)
  .replace(/\u0000(\d+)\u0000/g,(_,i)=>menus[Number(i)])
  .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/`([^`]+)`/g,'<code>$1</code>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,txt,href)=>{if(href.startsWith('#'))ctx.links.push([href.slice(1),ctx.chapter]);else if(!/^https:\/\//.test(href))ctx.errors.push('Ongeldige link '+href);return `<a href="${href.startsWith('#')?'#'+esc(href.slice(1)):esc(href)}">${txt}</a>`;});
}

// Eenvoudige, voorspelbare Markdown-variant (zie handboeken/README.md).
function render(md,ctx){
 const lines=md.split('\n'),out=[];let i=0;
 const para=[];const flush=()=>{if(para.length){out.push('<p>'+inline(para.join(' '),ctx)+'</p>');para.length=0;}};
 while(i<lines.length){const l=lines[i];
  if(!l.trim()||/^<!--.*-->$/.test(l.trim())){flush();i++;continue;}
  let m;
  if((m=l.match(/^### (.+)$/))){flush();out.push(`<h3 id="${ctx.chapter}-${slug(m[1])}">${inline(m[1],ctx)}</h3>`);i++;continue;}
  if((m=l.match(/^!\[\[([a-z0-9-]+)\|(.+)\]\]$/))){flush();const id=m[1],cap=m[2];const d=id+'-desktop.jpg',mo=id+'-mobiel.jpg';
   const has=f=>existsSync(new URL(f,IMG));if(!has(d)&&!has(mo))ctx.errors.push('Schermafdruk ontbreekt: '+id);
   for(const f of [d,mo])if(has(f))ctx.images.add(f);
   out.push(`<figure class="${has(d)&&has(mo)?'pb-hb-shots':''}">${has(d)?`<img src="img/${d}" alt="${esc(cap)} (computer)">`:''}${has(mo)?`<img src="img/${mo}" alt="${esc(cap)} (telefoon)" class="mobile">`:''}<figcaption>${inline(cap,ctx)}${has(d)&&has(mo)?' · links computer, rechts telefoon':''}</figcaption></figure>`);i++;continue;}
  if(l.startsWith('> ')){flush();const buf=[];while(i<lines.length&&lines[i].startsWith('> '))buf.push(lines[i++].slice(2));const t=buf.join(' ');out.push(`<div class="note${/^\*\*(Let op|Waarschuwing|Belangrijk)/.test(t)?' warn':''}">${inline(t,ctx)}</div>`);continue;}
  if(/^\d+\. /.test(l)){flush();const items=[];while(i<lines.length&&/^\d+\. /.test(lines[i]))items.push(lines[i++].replace(/^\d+\. /,''));out.push('<ol>'+items.map(x=>'<li>'+inline(x,ctx)+'</li>').join('')+'</ol>');continue;}
  if(l.startsWith('- ')){flush();const items=[];while(i<lines.length&&lines[i].startsWith('- '))items.push(lines[i++].slice(2));out.push('<ul>'+items.map(x=>'<li>'+inline(x,ctx)+'</li>').join('')+'</ul>');continue;}
  if(l.startsWith('|')){flush();const rows=[];while(i<lines.length&&lines[i].startsWith('|'))rows.push(lines[i++]);const cells=r=>r.slice(1,-1).split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'));
   const head=cells(rows[0]),body=rows.slice(2).map(cells);out.push('<table><thead><tr>'+head.map(c=>'<th>'+inline(c,ctx)+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(c=>'<td>'+inline(c,ctx)+'</td>').join('')+'</tr>').join('')+'</tbody></table>');continue;}
  para.push(l.trim());i++;
 }
 flush();return out.join('\n');
}

export function parse(id,text,labels){
 const fm=text.match(/^---\n([\s\S]*?)\n---\n/);if(!fm)throw new Error(id+': front matter ontbreekt');
 const meta=Object.fromEntries(fm[1].split('\n').map(l=>l.match(/^([a-z]+):\s*(.*)$/)).filter(Boolean).map(m=>[m[1],m[2].trim()]));
 for(const k of ['title','subtitle','version','published','updated','audience','order'])if(!meta[k]&&meta[k]!=='')throw new Error(id+': '+k+' ontbreekt');
 const body=text.slice(fm[0].length),parts=body.split(/^## /m).slice(1);
 const ctx={labels,errors:[],links:[],images:new Set(),chapter:''},chapters=[];
 for(const p of parts){const nl=p.indexOf('\n'),title=p.slice(0,nl).trim(),src=p.slice(nl+1),cid=slug(title);ctx.chapter=cid;
  chapters.push({id:cid,title,hash:sha(title+'\n'+src).slice(0,16),html:`<h2 id="${cid}">${esc(title)}</h2>\n`+render(src,ctx)});}
 const anchors=new Set(chapters.flatMap(c=>[c.id,...[...c.html.matchAll(/id="([^"]+)"/g)].map(m=>m[1])]));
 for(const [a,ch] of ctx.links)if(!anchors.has(a))ctx.errors.push(`Ongeldige verwijzing #${a} in hoofdstuk ${ch}.`);
 if(new Set(chapters.map(c=>c.id)).size!==chapters.length)ctx.errors.push('Twee hoofdstukken met dezelfde titel.');
 return {meta:{...meta,audience:meta.audience?meta.audience.split(',').map(s=>s.trim()).filter(Boolean):[],confidential:meta.confidential==='true',order:Number(meta.order)},chapters,images:[...ctx.images].sort(),errors:ctx.errors};
}

const CSS=`@page{size:A4;margin:18mm 16mm 20mm}*{box-sizing:border-box}body{font:10.5pt/1.55 'DM Sans','DejaVu Sans',sans-serif;color:#183b3e;margin:0}
h1,h2,h3{font-family:'DM Sans',sans-serif;color:#143d40;line-height:1.25}h2{font-size:19pt;margin:0 0 10px;padding-bottom:6px;border-bottom:3px solid #d6e9d2;break-before:page}h3{font-size:13pt;margin:18px 0 6px;break-after:avoid}
p{margin:6px 0 9px}ol,ul{margin:6px 0 10px;padding-left:22px}li{margin:3px 0}code{background:#eef4f1;padding:1px 4px;border-radius:4px;font-size:9.5pt}
a{color:#16756b;text-decoration:none}table{border-collapse:collapse;width:100%;margin:8px 0 12px;font-size:9.5pt;break-inside:avoid}th,td{border:1px solid #cfe0d7;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eaf4ee}
figure{margin:12px 0 16px;break-inside:avoid}figure img{width:100%;border:1px solid #cfe0d7;border-radius:6px}figcaption{font-size:8.5pt;color:#5d726c;margin-top:4px}
.pb-hb-shots{display:grid;grid-template-columns:3fr 1fr;gap:10px;align-items:start}
.note{border-left:4px solid #16756b;background:#eef6f2;padding:8px 12px;border-radius:6px;margin:10px 0;break-inside:avoid}.note.warn{border-left-color:#b45309;background:#fff5e6}
.menu{font-weight:700;background:#eaf4ee;border-radius:4px;padding:0 5px;white-space:nowrap}
.cover{height:252mm;display:flex;flex-direction:column;justify-content:space-between;background:#143d40;color:#eaf4ee;margin:0;padding:22mm 18mm;border-radius:5mm;break-after:page}
.cover .mono{width:64px;height:64px;border-radius:16px;background:#315d57;border:1px solid #49746c;color:#e0f1c9;font:800 40px/64px 'DM Sans',sans-serif;text-align:center}
.cover h1{color:#fff;font-size:34pt;margin:18mm 0 4mm}.cover .sub{font-size:15pt;color:#cfe3da}.cover dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:10.5pt;color:#cfe3da}.cover dt{font-weight:700;color:#fff}
.cycle{display:flex;gap:5px;margin-top:8mm}.cycle span{width:26px;height:6px;border-radius:2px;background:#668987}.cycle span:nth-child(-n+2){background:#acd5bf}.cycle span:nth-child(n+3):nth-child(-n+4){background:#e5c394}.cycle span:nth-child(n+5):nth-child(-n+6){background:#b9adcf}
.toc{break-after:page}.toc h2{break-before:avoid}.toc ol{padding-left:20px;font-size:11.5pt}.toc li{margin:5px 0}.colofon{font-size:9.5pt;color:#4b625c}`;

function printHtml(meta,chapters){
 const roles={owner:'Hoofdbeheerder',supervisor:'Supervisor',second:'2e man',operator:'Operator'};
 const aud=(meta.confidential?['owner']:['owner',...meta.audience]).map(r=>roles[r]).join(', ');
 return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>${esc(meta.title)} · Ploeg B Planning</title><style>${CSS}</style></head><body>
<section class="cover"><div><div class="mono">B</div><h1>${esc(meta.title)}</h1><div class="sub">${esc(meta.subtitle)}</div><div class="cycle"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div></div>
<dl><dt>Ploeg B Planning</dt><dd>Personeels- en productieplanning</dd><dt>Versie</dt><dd>${esc(meta.version)}</dd><dt>Publicatiedatum</dt><dd>${esc(meta.published)}</dd><dt>Laatst gewijzigd</dt><dd>${esc(meta.updated)}</dd><dt>Applicatieversie</dt><dd>${esc(pkg.version)}</dd><dt>Bestemd voor</dt><dd>${esc(aud)}${meta.confidential?' · vertrouwelijk':''}</dd></dl></section>
<section class="toc"><h2 id="inhoud">Inhoudsopgave</h2><ol>${chapters.map(c=>`<li><a href="#${c.id}">${esc(c.title)}</a></li>`).join('')}</ol>
<p class="colofon">Alle schermafdrukken zijn gemaakt in de afgeschermde testomgeving van Ploeg B Planning met uitsluitend fictieve medewerkers en gegevens (namen eindigen op “Fictief”). Pincodes, codes en persoonsgegevens zijn nooit zichtbaar. Oranje kaders met een nummer wijzen de knoppen of velden aan die in de tekst worden genoemd. Uw scherm kan afwijken als de hoofdbeheerder rechten, menuvolgorde of instellingen heeft aangepast.</p></section>
${chapters.map(c=>`<section>${c.html}</section>`).join('\n')}</body></html>`;
}

export function sourceHash(id,text,images){const h=createHash('sha256').update(text);for(const f of images){const p=new URL(f,IMG);h.update(f);if(existsSync(p))h.update(readFileSync(p));}h.update(readFileSync(new URL('scripts/handboeken/build.mjs',root)));return h.digest('hex').slice(0,24);}

export function collect(){
 const labels=menuLabels(),files=readdirSync(HB).filter(f=>/^[a-z0-9-]+\.md$/.test(f)&&f!=='README.md').sort();
 const capture=existsSync(new URL('capture.json',HB))?JSON.parse(readFileSync(new URL('capture.json',HB),'utf8')).files:{};
 const [maj,min]=pkg.version.split('.');
 return files.map(f=>{const id=f.slice(0,-3),text=readFileSync(new URL(f,HB),'utf8'),p=parse(id,text,labels);
  const warnings=[];const old=p.images.filter(i=>{const c=capture[i];return !c||c.appVersion.split('.').slice(0,2).join('.')!==maj+'.'+min;});
  if(old.length)warnings.push(old.length+' schermafdruk(ken) gemaakt met een oudere applicatieversie; controleer of de instructies nog kloppen.');
  return {id,text,...p,warnings,sourceHash:sourceHash(id,text,p.images)};});
}

if(import.meta.url===`file://${process.argv[1]}`){
 const check=process.argv.includes('--check'),force=process.argv.includes('--force'),books=collect();
 const previous=existsSync(new URL('manifest.json',DIST))?JSON.parse(readFileSync(new URL('manifest.json',DIST),'utf8')).handbooks||[]:[];
 const errs=books.flatMap(b=>b.errors.map(e=>b.id+': '+e));
 if(errs.length){console.error(errs.join('\n'));process.exit(1);}
 if(check){console.log('Handboeken in orde ('+books.length+').');process.exit(0);}
 mkdirSync(DIST,{recursive:true});const manifest={format:1,generated:new Date().toISOString().slice(0,10),appVersion:pkg.version,handbooks:[]};
 for(const b of books){
  const content={id:b.id,title:b.meta.title,version:b.meta.version,chapters:b.chapters.map(({id,title,html})=>({id,title,html}))};
  const cbytes=Buffer.from(JSON.stringify(content));writeFileSync(new URL(b.id+'.json',DIST),cbytes);
  // Chromium-PDF's zijn niet byte-identiek reproduceerbaar. Een ongewijzigd handboek houdt daarom zijn bestaande PDF
  // (zelfde afdruk-HTML en dezelfde afbeeldingen), zodat de repository niet bij iedere bouw groeit (TS-15)
  // en de hoofdbeheerder alleen echt gewijzigde handboeken opnieuw hoeft te publiceren. --force maakt alles opnieuw.
  const prev=previous.find(x=>x.id===b.id),pdfPath=new URL(b.id+'.pdf',DIST),printed=printHtml(b.meta,b.chapters),printHash=sha(printed);
  const images=b.images.map(f=>({file:f,sha256:sha(readFileSync(new URL(f,IMG)))})),sameImages=JSON.stringify(prev?.images)===JSON.stringify(images);
  const reuse=!force&&prev&&sameImages&&(prev.printHash?prev.printHash===printHash:prev.content?.sha256===sha(cbytes))&&existsSync(pdfPath)&&sha(readFileSync(pdfPath))===prev.pdf?.sha256;
  if(!reuse){
   const htmlPath=new URL(b.id+'.print.html',DIST);writeFileSync(htmlPath,printed);
   const r=spawnSync('python3',['scripts/handboeken/pdf.py',htmlPath.pathname,pdfPath.pathname,b.meta.title],{stdio:'inherit'});
   if(r.status!==0)process.exit(r.status||1);
   const {unlinkSync}=await import('node:fs');unlinkSync(htmlPath);
  }
  const pdf=readFileSync(new URL(b.id+'.pdf',DIST));
  manifest.handbooks.push({id:b.id,title:b.meta.title,subtitle:b.meta.subtitle,version:b.meta.version,published:b.meta.published,updated:b.meta.updated,audience:b.meta.audience,confidential:b.meta.confidential,order:b.meta.order,
   chapters:b.chapters.map(c=>({id:c.id,title:c.title,hash:c.hash})),pdf:{file:b.id+'.pdf',sha256:sha(pdf),size:pdf.length},content:{file:b.id+'.json',sha256:sha(cbytes)},
   images,sourceHash:b.sourceHash,printHash,checks:{errors:[],warnings:b.warnings}});
  console.log(b.id+': '+b.chapters.length+' hoofdstukken, '+b.images.length+' afbeeldingen, PDF '+Math.round(pdf.length/1024)+' kB'+(reuse?' (ongewijzigd)':''));
 }
 writeFileSync(new URL('manifest.json',DIST),JSON.stringify(manifest,null,1)+'\n');
 // Afbeeldingen die geen enkel handboek gebruikt, horen niet in het pakket.
 const used=new Set(books.flatMap(b=>b.images));for(const f of existsSync(IMG)?readdirSync(IMG):[])if(!used.has(f))console.warn('Ongebruikte afbeelding (verwijder of gebruik): '+f);
}
