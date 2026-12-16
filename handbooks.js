// Handboeken (P7.1/P7.2). Bron: Markdown in handboeken/ in GitHub; scripts/handboeken/build.mjs maakt per
// handboek een PDF, de online inhoud (JSON) en een manifest met controles. Dat pakket gaat met iedere
// Workers Build mee als beschermde statische asset (binding HANDBOOKS, run_worker_first): het is nooit
// rechtstreeks bereikbaar. Een nieuwe versie wordt pas zichtbaar voor medewerkers nadat de hoofdbeheerder
// haar in "Handboeken beheren" heeft gecontroleerd en gepubliceerd. Publiceren zet de PDF als nieuwe versie
// in het Documentencentrum (categorie Handboeken; bestaande versies en leesbevestigingen blijven) en kopieert
// de online inhoud naar R2. Toegang wordt bij iedere aanvraag op de server gecontroleerd per rol.
// Recht 'handboeken.beheren' staat in de rechtencatalogus in worker.js (standaard alleen de hoofdbeheerder).
export const HANDBOOK_CATEGORY='Handboeken';
const ROLES=['supervisor','second','operator'];
const ROLE_LABEL={owner:'Hoofdbeheerder',supervisor:'Supervisor',second:'2e man',operator:'Operator'};

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validId=s=>typeof s==='string'&&/^[a-z0-9-]{2,40}$/.test(s);
const validFile=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9._-]{0,80}\.(jpg|png|webp)$/.test(s);
async function sha256(bytes){const b=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export const normalizeRole=r=>r==='admin'?'supervisor':r==='viewer'?'operator':r;

export async function handbookSchema(db){
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS pb_handbooks(id TEXT PRIMARY KEY,document_id TEXT NOT NULL,version TEXT NOT NULL,published_at INTEGER NOT NULL,actor TEXT NOT NULL,manifest TEXT NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS pb_handbook_history(id INTEGER PRIMARY KEY AUTOINCREMENT,handbook TEXT NOT NULL,version TEXT NOT NULL,published_at INTEGER NOT NULL,actor TEXT NOT NULL,changed TEXT NOT NULL,checks TEXT NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS pb_handbook_history_book ON pb_handbook_history(handbook,published_at)')]);
}

// Wie mag een handboek zien? Hoofdbeheerder altijd; anderen alleen met documenten.bekijken en hun rol in de doelgroep.
export function handbookAccess(entry,identity,permit){
 if(!identity)return false;if(identity.userId===null)return true;
 if(entry.confidential)return false;
 return permit('documenten.bekijken')&&(entry.audience||[]).includes(normalizeRole(identity.staffRole));
}

// Het meegeleverde pakket (alleen-lezen). null als de binding ontbreekt (bijv. productie vóór integratie).
export async function readPackage(env){
 if(!env.HANDBOOKS?.fetch)return null;
 try{const r=await env.HANDBOOKS.fetch(new Request('https://handboeken.invalid/manifest.json'));if(!r.ok)return null;const m=await r.json();return m?.format===1&&Array.isArray(m.handbooks)?m:null;}catch{return null;}
}
async function packageFile(env,file){const r=await env.HANDBOOKS.fetch(new Request('https://handboeken.invalid/'+file));if(!r.ok)throw new Error('Bestand ontbreekt in het pakket: '+file);return new Uint8Array(await r.arrayBuffer());}

async function published(db){await handbookSchema(db);const rows=(await db.prepare('SELECT * FROM pb_handbooks').all()).results||[];return new Map(rows.map(r=>{let m={};try{m=JSON.parse(r.manifest);}catch{}return [r.id,{...r,entry:m}];}));}

export function changedChapters(previous,next){
 if(!previous)return [];
 const before=new Map((previous?.chapters||[]).map(c=>[c.id,c.hash]));
 return (next.chapters||[]).filter(c=>before.get(c.id)!==c.hash).map(c=>({id:c.id,title:c.title,status:before.has(c.id)?'gewijzigd':'nieuw'}))
  .concat((previous?.chapters||[]).filter(c=>!(next.chapters||[]).some(x=>x.id===c.id)).map(c=>({id:c.id,title:c.title,status:'verwijderd'})));
}

// Controle van een handboek in het pakket: bestanden aanwezig, controlesommen kloppen, PDF en inhoud geldig.
// deep=false (overzichtspagina): alleen PDF en inhoud; deep=true (publiceren): ook iedere afbeelding.
export async function verifyEntry(env,entry,{deep=true}={}){
 const errors=[...(entry.checks?.errors||[])],warnings=[...(entry.checks?.warnings||[])];
 const files=[[entry.pdf?.file,entry.pdf?.sha256,'pdf'],[entry.content?.file,entry.content?.sha256,'json'],...(deep?(entry.images||[]).map(i=>['img/'+i.file,i.sha256,'img']):[])];
 const loaded={};
 for(const [file,hash,kind] of files){
  if(!file){errors.push('Bestandsverwijzing ontbreekt ('+kind+').');continue;}
  try{const bytes=await packageFile(env,file);if(await sha256(bytes)!==hash)errors.push('Controlesom wijkt af: '+file+' (beschadigd of gewijzigd).');
   if(kind==='pdf'&&String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')errors.push('Geen geldig PDF-bestand: '+file+'.');
   if(kind==='json'){try{const c=JSON.parse(new TextDecoder().decode(bytes));if(!Array.isArray(c.chapters)||!c.chapters.length)errors.push('Inhoud zonder hoofdstukken.');}catch{errors.push('Ongeldige inhoud (JSON): '+file+'.');}}
   loaded[file]=bytes;}
  catch(e){errors.push(String(e.message||e));}
 }
 return {ok:!errors.length,errors,warnings,loaded};
}

export async function publishHandbook(env,id,actor,deps){
 const db=env.DB,bucket=env.DOCUMENTS;
 if(!bucket)return {error:'Documentopslag (R2) is niet gekoppeld; publiceren is niet mogelijk.'};
 const pkg=await readPackage(env);const entry=pkg?.handbooks.find(h=>h.id===id);if(!entry)return {error:'Dit handboek staat niet in het meegeleverde pakket.'};
 const check=await verifyEntry(env,entry);if(!check.ok)return {error:'Publicatie geblokkeerd: '+check.errors.join(' ')};
 const pub=await published(db),prev=pub.get(id);
 if(prev&&prev.version===entry.version&&prev.entry?.pdf?.sha256===entry.pdf.sha256)return {error:'Deze versie is al gepubliceerd.'};
 const now=Date.now(),docId=prev?.document_id||crypto.randomUUID(),vId=crypto.randomUUID(),key='documents/'+docId+'/'+vId,prefix='handboeken/'+id+'/'+entry.version+'/';
 // Eerst alle bestanden wegschrijven; pas daarna in één batch de registraties (geen halve publicatie zichtbaar).
 await bucket.put(key,check.loaded[entry.pdf.file],{httpMetadata:{contentType:'application/pdf'}});
 await bucket.put(prefix+'content.json',check.loaded[entry.content.file],{httpMetadata:{contentType:'application/json'}});
 for(const img of entry.images||[])await bucket.put(prefix+'img/'+img.file,check.loaded['img/'+img.file],{httpMetadata:{contentType:img.file.endsWith('.png')?'image/png':'image/jpeg'}});
 const changed=changedChapters(prev?.entry,entry),audience=JSON.stringify(entry.confidential?[]:(entry.audience||[]).filter(r=>ROLES.includes(r)));
 const title=/^handboek/i.test(entry.title)?entry.title:'Handboek '+entry.title,filename='Handboek-'+id+'-'+entry.version+'.pdf';
 await db.batch([
  prev?db.prepare('UPDATE pb_documents SET title=?,category=?,audience=?,archived=0,updated=? WHERE id=?').bind(title,HANDBOOK_CATEGORY,audience,now,docId)
      :db.prepare('INSERT INTO pb_documents(id,title,category,audience,required,created,updated) VALUES(?,?,?,?,0,?,?)').bind(docId,title,HANDBOOK_CATEGORY,audience,now,now),
  db.prepare('INSERT INTO pb_document_versions(id,document_id,version,object_key,filename,mime,size,created,actor,note) SELECT ?,?,COALESCE((SELECT MAX(version) FROM pb_document_versions WHERE document_id=?),0)+1,?,?,?,?,?,?,?').bind(vId,docId,docId,key,filename,'application/pdf',entry.pdf.size,now,String(actor).slice(0,100),('Handboekversie '+entry.version+(changed.length?' · gewijzigd: '+changed.map(c=>c.title).join(', '):'')).slice(0,500)),
  db.prepare('INSERT INTO pb_handbooks(id,document_id,version,published_at,actor,manifest) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET document_id=excluded.document_id,version=excluded.version,published_at=excluded.published_at,actor=excluded.actor,manifest=excluded.manifest').bind(id,docId,entry.version,now,String(actor).slice(0,100),JSON.stringify(entry)),
  db.prepare('INSERT INTO pb_handbook_history(handbook,version,published_at,actor,changed,checks) VALUES(?,?,?,?,?,?)').bind(id,entry.version,now,String(actor).slice(0,100),JSON.stringify(changed),JSON.stringify({warnings:check.warnings}))]);
 await deps.log(db,{name:actor},'Handboek gepubliceerd',entry.title+' '+entry.version);
 return {ok:true,changed};
}

// Controle van de gepubliceerde bestanden in R2 (beschadigd of ontbrekend).
async function verifyPublished(env,row){
 const bucket=env.DOCUMENTS,e=row.entry,prefix='handboeken/'+row.id+'/'+row.version+'/',problems=[];
 if(!bucket)return ['Documentopslag niet gekoppeld.'];
 const v=await env.DB.prepare('SELECT object_key FROM pb_document_versions WHERE document_id=? ORDER BY version DESC LIMIT 1').bind(row.document_id).first();
 const checks=[[v?.object_key,e.pdf?.sha256,'PDF'],[prefix+'content.json',e.content?.sha256,'online inhoud'],...(e.images||[]).map(i=>[prefix+'img/'+i.file,i.sha256,'afbeelding '+i.file])];
 for(const [key,hash,label] of checks){if(!key){problems.push(label+': geen versie gevonden.');continue;}const o=await bucket.get(key);if(!o){problems.push(label+' ontbreekt.');continue;}if(await sha256(await o.arrayBuffer())!==hash)problems.push(label+' is gewijzigd of beschadigd.');}
 return problems;
}

async function loadContent(env,row){const o=await env.DOCUMENTS?.get('handboeken/'+row.id+'/'+row.version+'/content.json');if(!o)return null;try{return JSON.parse(await o.text());}catch{return null;}}
const textOf=h=>String(h).replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/g,' ').replace(/\s+/g,' ').trim();
function snippet(text,q){const i=text.toLocaleLowerCase('nl').indexOf(q.toLocaleLowerCase('nl'));if(i<0)return '';const a=Math.max(0,i-70),b=Math.min(text.length,i+q.length+90);return (a?'…':'')+esc(text.slice(a,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length,b))+(b<text.length?'…':'');}

export const HANDBOOK_CSS=`<style>.pb-hb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px;margin:14px 0}.pb-hb-card{border:1px solid #dce7e2;border-radius:14px;padding:16px;background:#fff;display:flex;flex-direction:column;gap:6px}.pb-hb-card h3{margin:0;font-size:17px}.pb-hb-card small{color:#637a73}.pb-hb-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}.pb-hb-actions a,.pb-hb-actions button{margin:4px 0 0}.pb-hb-search{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:16px 0 8px}.pb-hb-search label{flex:1;min-width:200px;margin:0;display:grid;gap:6px}.pb-hb-search button{margin:0}.pb-hb-result{border-bottom:1px solid #edf1ec;padding:10px 0}.pb-hb-result p{margin:4px 0}.pb-hb-toc{border:1px solid #dce7e2;border-radius:12px;padding:10px 16px;margin:12px 0;background:#f8fbf9}.pb-hb-toc ol{margin:6px 0;padding-left:20px;columns:2 220px}.pb-hb-toc a{color:#16756b}.pb-hb-content{line-height:1.65}.pb-hb-content img{max-width:100%;height:auto;border:1px solid #dce7e2;border-radius:10px}.pb-hb-content figure{margin:16px 0}.pb-hb-content figcaption{font-size:13px;color:#637a73;margin-top:4px}.pb-hb-content .pb-hb-shots{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,1fr);gap:12px;align-items:start}.pb-hb-content table{border-collapse:collapse;width:100%;font-size:14px;margin:10px 0}.pb-hb-content th,.pb-hb-content td{border:1px solid #dce7e2;padding:7px 9px;text-align:left;vertical-align:top}.pb-hb-content .note{border-left:4px solid #16756b;background:#eef6f2;padding:10px 14px;border-radius:8px;margin:12px 0}.pb-hb-content .warn{border-left-color:#b45309;background:#fff5e6}.pb-hb-content .menu{font-weight:700;background:#eaf4ee;border-radius:6px;padding:1px 6px;white-space:nowrap}.pb-hb-chapnav{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid #dce7e2;margin-top:24px;padding-top:12px}.pb-hb-meta{font-size:13px;color:#637a73}mark{background:#fde68a}@media(max-width:640px){.pb-hb-content .pb-hb-shots{grid-template-columns:1fr}}</style>`;

export async function handbooksRoute(request,env,url,identity,permit,deps){
 const db=env.DB,path=url.pathname,owner=identity?.userId===null,manage=owner&&permit('handboeken.beheren');
 if(!identity||!(owner||permit('documenten.bekijken')))return deps.respond({error:'Geen toegang tot handboeken.'},403);
 const pub=await published(db),visible=[...pub.values()].filter(r=>handbookAccess(r.entry,identity,permit)).sort((a,b)=>(a.entry.order??99)-(b.entry.order??99));
 const deny=()=>deps.respond({error:'Handboek niet gevonden.'},404);
 const when=t=>new Date(Number(t)).toLocaleDateString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium'});

 if(request.method==='POST'){
  if(!manage||!deps.csrf(request,url))return deps.respond({error:'Alleen de hoofdbeheerder publiceert handboeken.'},403);
  const form=await deps.form(request),action=path.split('/').pop(),id=String(form.get('id')||'');
  if(action==='publish'){
   if(!validId(id)||form.get('confirm')!=='1')return deps.redirect('/handbooks?beheer=1&fout='+encodeURIComponent('Bevestig de controle voordat u publiceert.'));
   const r=await publishHandbook(env,id,identity.name||'Hoofdbeheerder',deps);
   return deps.redirect('/handbooks?beheer=1&'+(r.ok?'gepubliceerd='+encodeURIComponent(id):'fout='+encodeURIComponent(r.error)));
  }
  if(action==='verify'){const out=[];for(const r of pub.values()){const p=await verifyPublished(env,r);out.push(r.entry.title+': '+(p.length?p.join(' '):'in orde'));}
   return deps.redirect('/handbooks?beheer=1&controle='+encodeURIComponent(out.join(' | ')||'Nog niets gepubliceerd.'));}
  return deps.respond({error:'Onbekende handeling.'},404);
 }

 const m=path.match(/^\/handbooks\/([a-z0-9-]{2,40})(?:\/(pdf|img\/([a-z0-9][a-z0-9._-]{0,80}\.(?:jpg|png|webp))))?$/);
 if(m){
  const row=pub.get(m[1]);if(!row||!handbookAccess(row.entry,identity,permit))return deny();
  if(m[2]==='pdf'){
   const v=await db.prepare('SELECT object_key,filename FROM pb_document_versions WHERE document_id=? ORDER BY version DESC LIMIT 1').bind(row.document_id).first();
   const o=v&&await env.DOCUMENTS?.get(v.object_key);if(!o)return deps.respond({error:'PDF ontbreekt. Meld dit aan de hoofdbeheerder.'},404);
   const inline=url.searchParams.get('afdrukken')==='1';
   return new Response(o.body,{headers:{'Content-Type':'application/pdf','Content-Disposition':(inline?'inline':'attachment')+'; filename="'+v.filename.replace(/[^A-Za-z0-9._-]/g,'_')+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(m[3]){
   if(!validFile(m[3])||!(row.entry.images||[]).some(i=>i.file===m[3]))return deny();
   const o=await env.DOCUMENTS?.get('handboeken/'+row.id+'/'+row.version+'/img/'+m[3]);if(!o)return deny();
   return new Response(o.body,{headers:{'Content-Type':m[3].endsWith('.png')?'image/png':'image/jpeg','Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'}});
  }
  const content=await loadContent(env,row);if(!content)return deps.screen('Handboek',`<p>De online inhoud van dit handboek ontbreekt. Download de PDF of meld dit aan de hoofdbeheerder.</p><p><a class="btn" href="/handbooks/${esc(row.id)}/pdf">PDF downloaden</a></p>`);
  const q=String(url.searchParams.get('q')||'').trim().slice(0,80),chapters=content.chapters,ci=Math.max(0,chapters.findIndex(c=>c.id===url.searchParams.get('h')));
  const img=h=>String(h).replace(/src="img\/([a-z0-9][a-z0-9._-]{0,80}\.(?:jpg|png|webp))"/g,(_,f)=>'src="/handbooks/'+esc(row.id)+'/img/'+f+'" loading="lazy"');
  const link=(c,label)=>`<a href="/handbooks/${esc(row.id)}?h=${esc(c.id)}">${label}</a>`;
  let body=`${HANDBOOK_CSS}<p class="pb-hb-meta">Versie ${esc(row.version)} · gepubliceerd ${esc(when(row.published_at))} · laatst gewijzigd ${esc(row.entry.updated||'')} · voor ${esc((row.entry.confidential?['owner']:['owner',...(row.entry.audience||[])]).map(r=>ROLE_LABEL[r]).join(', '))}</p>
   <div class="pb-hb-actions"><a class="btn" href="/handbooks/${esc(row.id)}/pdf">PDF downloaden</a><a class="btn secondary" href="/handbooks/${esc(row.id)}/pdf?afdrukken=1" target="_blank" rel="noopener">Afdrukken</a><a class="btn secondary" href="/handbooks">Alle handboeken</a></div>
   <form class="pb-hb-search" method="GET" action="/handbooks/${esc(row.id)}"><label>Zoeken in dit handboek<input type="search" name="q" value="${esc(q)}" maxlength="80"></label><button type="submit">Zoeken</button></form>`;
  if(q){const hits=chapters.map(c=>({c,s:snippet(textOf(c.html),q)})).filter(x=>x.s);body+=`<h2>Zoekresultaten voor “${esc(q)}”</h2>`+(hits.length?hits.map(x=>`<div class="pb-hb-result"><strong>${link(x.c,esc(x.c.title))}</strong><p>${x.s}</p></div>`).join(''):'<p>Geen resultaten. Probeer een ander woord.</p>');}
  body+=`<nav class="pb-hb-toc" aria-label="Inhoudsopgave"><strong>Inhoudsopgave</strong><ol>${chapters.map((c,i)=>`<li>${i===ci?'<strong>'+esc(c.title)+'</strong>':link(c,esc(c.title))}</li>`).join('')}</ol></nav>
   <article class="pb-hb-content" id="hoofdstuk">${img(chapters[ci].html)}</article>
   <nav class="pb-hb-chapnav" aria-label="Hoofdstukken">${ci>0?link(chapters[ci-1],'← '+esc(chapters[ci-1].title)):'<span></span>'}${ci<chapters.length-1?link(chapters[ci+1],esc(chapters[ci+1].title)+' →'):'<span></span>'}</nav>`;
  return deps.screen(row.entry.title,body);
 }

 if(path!=='/handbooks')return deny();
 const q=String(url.searchParams.get('q')||'').trim().slice(0,80);
 let body=`${HANDBOOK_CSS}<p>Professionele handboeken voor ieder onderdeel van Ploeg B. U ziet alleen de handboeken die bij uw rol horen. Ieder handboek is online te lezen, te doorzoeken, als PDF te downloaden en af te drukken.</p>
  <form class="pb-hb-search" method="GET" action="/handbooks"><label>Zoeken in alle handboeken<input type="search" name="q" value="${esc(q)}" maxlength="80"></label><button type="submit">Zoeken</button></form>`;
 if(q){const hits=[];for(const r of visible){const c=await loadContent(env,r);for(const ch of c?.chapters||[]){const s=snippet(textOf(ch.html),q);if(s)hits.push(`<div class="pb-hb-result"><strong><a href="/handbooks/${esc(r.id)}?h=${esc(ch.id)}">${esc(r.entry.title)} · ${esc(ch.title)}</a></strong><p>${s}</p></div>`);}}
  body+=`<h2>Zoekresultaten voor “${esc(q)}”</h2>`+(hits.length?hits.slice(0,40).join(''):'<p>Geen resultaten.</p>');}
 body+=visible.length?`<div class="pb-hb-grid">${visible.map(r=>`<article class="pb-hb-card"><h3>${esc(r.entry.title)}</h3><small>${esc(r.entry.subtitle||'')}</small><small>Versie ${esc(r.version)} · gepubliceerd ${esc(when(r.published_at))}</small><div class="pb-hb-actions"><a class="btn small" href="/handbooks/${esc(r.id)}">Online lezen</a><a class="btn secondary small" href="/handbooks/${esc(r.id)}/pdf">PDF</a></div></article>`).join('')}</div>`:'<p>Er zijn nog geen handboeken gepubliceerd voor uw rol.</p>';
 if(manage)body+=await managementSection(env,pub,url);
 return deps.screen('Handboeken',body);
}

async function managementSection(env,pub,url){
 const pkg=await readPackage(env),msg=url.searchParams;
 const notice=msg.get('fout')?`<p role="alert" class="pb-hb-meta" style="color:#9c4943"><strong>${esc(msg.get('fout'))}</strong></p>`:msg.get('gepubliceerd')?`<p role="status"><strong>Gepubliceerd.</strong> De nieuwe versie staat in het Documentencentrum (categorie Handboeken).</p>`:msg.get('controle')?`<p role="status"><strong>Controle gepubliceerde bestanden:</strong> ${esc(msg.get('controle'))}</p>`:'';
 if(!pkg)return `<section id="beheer"><h2>Handboeken beheren</h2>${notice}<p>Het handboekpakket is in deze omgeving niet beschikbaar (binding HANDBOOKS ontbreekt). Gepubliceerde handboeken blijven leesbaar.</p></section>`;
 const history=(await env.DB.prepare('SELECT * FROM pb_handbook_history ORDER BY published_at DESC LIMIT 40').all()).results||[];
 const rows=[];
 for(const e of [...pkg.handbooks].sort((a,b)=>(a.order??99)-(b.order??99))){
  const prev=pub.get(e.id),check=await verifyEntry(env,e,{deep:false}),changed=changedChapters(prev?.entry,e),same=prev&&prev.entry?.pdf?.sha256===e.pdf?.sha256;
  const state=same?'<span class="pb-hb-meta">Gepubliceerd (actueel)</span>':prev?'<strong>Nieuwe versie beschikbaar</strong>':'<strong>Nog niet gepubliceerd</strong>';
  rows.push(`<article class="pb-hb-card"><h3>${esc(e.title)}</h3><small>Beschikbaar: versie ${esc(e.version)} (bijgewerkt ${esc(e.updated)}) · gepubliceerd: ${prev?esc(prev.version):'—'}</small><small>Doelgroep: ${esc((e.confidential?['owner']:['owner',...(e.audience||[])]).map(r=>ROLE_LABEL[r]).join(', '))}${e.confidential?' · vertrouwelijk':''}</small>${state}
   <small>Controles (bestanden, controlesommen; afbeeldingen bij publiceren): ${check.ok?'geslaagd':'<span style="color:#9c4943">'+esc(check.errors.join(' '))+'</span>'}${check.warnings.length?' · waarschuwingen: '+esc(check.warnings.join(' ')):''}</small>
   ${!same&&changed.length?`<details><summary>Gewijzigde hoofdstukken (${changed.length})</summary><ul>${changed.map(c=>`<li>${esc(c.title)} – ${esc(c.status)}</li>`).join('')}</ul></details>`:''}
   ${!same?`<form method="POST" action="/handbooks/publish"><input type="hidden" name="id" value="${esc(e.id)}"><label class="checkbox" style="font-weight:400"><input type="checkbox" name="confirm" value="1" required style="width:auto"> Ik heb deze versie gecontroleerd</label><button type="submit" ${check.ok?'':'disabled'}>Publiceren</button></form>`:''}</article>`);
 }
 return `<section id="beheer"><h2>Handboeken beheren</h2>${notice}<p class="pb-hb-meta">Pakket gegenereerd ${esc(pkg.generated)} uit appversie ${esc(pkg.appVersion)}. Een nieuwe versie komt automatisch mee met iedere publicatie vanuit GitHub, maar wordt pas zichtbaar na uw controle en publicatie.</p><div class="pb-hb-grid">${rows.join('')}</div>
  <form method="POST" action="/handbooks/verify"><button class="btn secondary" type="submit">Gepubliceerde bestanden controleren</button></form>
  <h3>Versiegeschiedenis</h3>${history.length?`<div class="tablewrap" tabindex="0" role="region" aria-label="Tabel"><table><thead><tr><th>Datum</th><th>Handboek</th><th>Versie</th><th>Door</th><th>Gewijzigd</th></tr></thead><tbody>${history.map(h=>{let c=[];try{c=JSON.parse(h.changed);}catch{}return `<tr><td>${esc(new Date(h.published_at).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'}))}</td><td>${esc(pub.get(h.handbook)?.entry?.title||h.handbook)}</td><td>${esc(h.version)}</td><td>${esc(h.actor)}</td><td>${esc(c.map(x=>x.title+' ('+x.status+')').join(', ')||'Eerste publicatie of geen hoofdstukwijziging')}</td></tr>`;}).join('')}</tbody></table></div>`:'<p>Nog geen publicaties.</p>'}</section>`;
}
