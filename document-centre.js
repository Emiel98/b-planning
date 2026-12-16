import {RELEASES} from './release.js';
// Private R2 documents, scoped by account and current effective permissions.
export const DOCUMENT_RIGHTS=[
 ['documenten.bekijken','Documenten bekijken',['supervisor','second','operator']],
 ['documenten.beheren','Documenten uploaden, versiebeheer en archiveren',['supervisor']],
 ['documenten.leesstatus','Leesbevestigingen van medewerkers bekijken',['supervisor']],
 ['supervisor.dashboard','Supervisor-dashboard bekijken',['supervisor']]
];
export const DOC_LIMIT=10*1024*1024;
const roles=['supervisor','second','operator'];
// 'Handboeken' wordt uitsluitend gevuld door publicatie in Handboeken beheren (handbooks.js), niet door uploaden.
const uploadCategories=['Werkinstructies',"SOP's",'Ploegdocumenten','Formulieren','Overig'],categories=[...uploadCategories,'Handboeken'];
const extensions={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const validId=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/.test(s);
export function documentAccess(row,identity,permit){
 const role=identity.staffRole==='admin'?'supervisor':identity.staffRole==='viewer'?'operator':identity.staffRole;
 // Handboeken: ook documentbeheerders zien alleen de handboeken van hun eigen rol; vertrouwelijke handboeken alleen de hoofdbeheerder.
 if(row.category==='Handboeken')return identity.userId===null||(permit('documenten.bekijken')&&!row.archived&&JSON.parse(row.audience).includes(role));
 return permit('documenten.bekijken')&&(permit('documenten.beheren')||(!row.archived&&JSON.parse(row.audience).includes(role)));
}
export function documentType(name,bytes){const ext=String(name).toLowerCase().split('.').pop();if(!extensions[ext])return null;if(ext==='pdf'&&!(bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&bytes[4]===45))return null;if(ext!=='pdf'&&!(bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4))return null;return extensions[ext];}
export async function documentSchema(db){
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS pb_documents(id TEXT PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,audience TEXT NOT NULL,required INTEGER NOT NULL,archived INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,updated INTEGER NOT NULL)'),
 db.prepare('CREATE TABLE IF NOT EXISTS pb_document_versions(id TEXT PRIMARY KEY,document_id TEXT NOT NULL,version INTEGER NOT NULL,object_key TEXT NOT NULL UNIQUE,filename TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL,actor TEXT NOT NULL,note TEXT NOT NULL,UNIQUE(document_id,version))'),
 db.prepare('CREATE TABLE IF NOT EXISTS pb_document_reads(version_id TEXT NOT NULL,user_id TEXT NOT NULL,confirmed INTEGER NOT NULL,PRIMARY KEY(version_id,user_id))'),
 db.prepare('CREATE INDEX IF NOT EXISTS pb_document_versions_doc ON pb_document_versions(document_id,version)')]);
}
export const releaseManifest=[
 {id:'2026-12-04-centre',title:'Documentencentrum en supervisor-dashboard',date:'2026-12-04',changes:['Documentencentrum met privéopslag en versiegebonden leesbevestigingen','Supervisor-dashboard met bezetting, taken en systeemstatus','Updateoverzicht met release-informatie']},
 {id:'880974b8',title:'Personeelsplanning en prognose',date:'2026-12-04',commit:'880974b8f995ad6b8e2303c81bd72cb3a47e1cc0',changes:['Intelligente personeelsplanning','Persoonlijk medewerkeroverzicht','Personeelsprognose met grafiek en dienstkaarten']},
 {id:'3ae55a70',title:'Android-app 1.2',date:'2026-12-04',commit:'3ae55a70426ff87735f3717937ae8602eac5ae5a',changes:['Android-app en ondertekeningscertificaat']},
 {id:'d0b5838b',title:'Persoonlijke vakantie-PDF',date:'2026-12-03',commit:'d0b5838b48a860d5fc81940622ebdc0a0eb09e5c',changes:['Afdrukbaar vakantieoverzicht per medewerker']}
];
// Versiegeschiedenis voor medewerkers: release.js is de bron (alleen de medewerkersnotities, geen technische details),
// gevolgd door de historische releases van vóór release.js. Productie toont alleen productiereleases.
const SOORT={functie:'Nieuwe functies',bugfix:'Verbeteringen',beveiliging:'Beveiligingsupdate',onderhoud:'Onderhoud'};
export function releaseData(env){
 const staging=Boolean(env.PB_TEST_MODE),current=RELEASES.filter(r=>staging||r.channel==='productie').map(r=>({id:r.version,title:'Versie '+r.version+' · '+(SOORT[r.soort]||r.soort),date:r.date,changes:r.medewerkers}));
 const entries=[...current,...releaseManifest];
 return {environment:staging?'staging':'production',current:entries[0].id,entries};
}
async function documents(db){return (await db.prepare('SELECT d.*,v.id AS version_id,v.version,v.filename,v.mime,v.size,v.created AS version_date,v.note FROM pb_documents d JOIN pb_document_versions v ON v.document_id=d.id AND v.version=(SELECT MAX(x.version) FROM pb_document_versions x WHERE x.document_id=d.id) ORDER BY d.updated DESC').all()).results;}
async function recipients(db,row,deps){const accounts=(await db.prepare('SELECT id,name,role,person_id FROM user_accounts WHERE active=1').all()).results;const people=await deps.people(db);const out=[];for(const a of accounts){if(a.person_id&&!people.some(p=>p.id===a.person_id&&deps.employed(p)))continue;const rights=await deps.rights(db,{userId:a.id,staffRole:a.role});if(documentAccess(row,{staffRole:deps.normalizeRole(a.role)},k=>rights.has(k))&&JSON.parse(row.audience).includes(deps.normalizeRole(a.role)))out.push(a);}return out;}
export async function documentStats(env,identity,permit,deps){if(!permit('documenten.leesstatus'))return null;const rows=(await documents(env.DB)).filter(r=>!r.archived&&r.required);let pending=0;for(const row of rows){const users=await recipients(env.DB,row,deps),reads=new Set((await env.DB.prepare('SELECT user_id FROM pb_document_reads WHERE version_id=?').bind(row.version_id).all()).results.map(r=>r.user_id));pending+=users.filter(u=>!reads.has(u.id)).length;}return pending;}
export async function documentsRoute(request,env,url,identity,permit,deps){
 if(!identity||!permit('documenten.bekijken'))return json({error:'Geen toegang tot documenten.'},403);
 const db=env.DB,bucket=env.DOCUMENTS,manage=permit('documenten.beheren'),canDelete=identity.staffRole==='owner'&&identity.userId===null,method=request.method,path=url.pathname;
 if(method!=='GET'&&!deps.csrf(request,url))return json({error:'Ongeldige herkomst.'},403);
 if(path==='/api/documents'&&method==='GET'){
  const rows=(await documents(db)).filter(r=>documentAccess(r,identity,permit));
  const reads=identity.userId?new Set((await db.prepare('SELECT version_id FROM pb_document_reads WHERE user_id=?').bind(identity.userId).all()).results.map(r=>r.version_id)):new Set();
  const result=[];for(const row of rows){const versions=manage?(await db.prepare('SELECT id,version,filename,size,created,note,actor FROM pb_document_versions WHERE document_id=? ORDER BY version DESC').bind(row.id).all()).results:[];let confirmations=null;if(permit('documenten.leesstatus')&&row.required){const users=await recipients(db,row,deps),seen=new Map((await db.prepare('SELECT user_id,confirmed FROM pb_document_reads WHERE version_id=?').bind(row.version_id).all()).results.map(x=>[x.user_id,x.confirmed]));confirmations=users.map(u=>({name:u.name,confirmed:seen.get(u.id)||null}));}const {audience,...safe}=row;result.push({...safe,audience:JSON.parse(audience),confirmed:reads.has(row.version_id),versions,confirmations});}
  let handbooks=new Map();try{handbooks=new Map(((await db.prepare('SELECT id,document_id FROM pb_handbooks').all()).results||[]).map(h=>[h.document_id,h.id]));}catch{}
  for(const d of result)if(handbooks.has(d.id))d.handbook=handbooks.get(d.id);
  return json({documents:result,storage:!!bucket,manage,canDelete,canConfirm:!!identity.userId,categories,uploadCategories,roles,handbookManage:identity.userId===null});
 }
 const id=url.searchParams.get('id')||'',versionId=url.searchParams.get('version')||'';
 if(path==='/api/documents/download'&&method==='GET'){
  if(!validId(id)||!validId(versionId))return json({error:'Ongeldige aanvraag.'},400);
  const row=await db.prepare('SELECT * FROM pb_documents WHERE id=?').bind(id).first();if(!row||!documentAccess(row,identity,permit))return json({error:'Document niet gevonden.'},404);
  const v=await db.prepare('SELECT * FROM pb_document_versions WHERE id=? AND document_id=?').bind(versionId,id).first();if(!v)return json({error:'Versie niet gevonden.'},404);
  if(!manage){const latest=await db.prepare('SELECT id FROM pb_document_versions WHERE document_id=? ORDER BY version DESC LIMIT 1').bind(id).first();if(latest?.id!==versionId)return json({error:'Versie vervangen.'},404);}
  if(!bucket)return json({error:'Documentopslag niet gekoppeld.'},503);const object=await bucket.get(v.object_key);if(!object)return json({error:'Bestand ontbreekt.'},404);
  const ascii=v.filename.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)||'document';
  return new Response(object.body,{headers:{'Content-Type':v.mime,'Content-Disposition':'attachment; filename="'+ascii+'"; filename*=UTF-8\'\''+encodeURIComponent(v.filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'X-Frame-Options':'DENY'}});
 }
 if(path==='/api/documents/confirm'&&method==='POST'){
  if(!identity.userId||!validId(id)||!validId(versionId))return json({error:'Persoonlijk account en geldige versie vereist.'},400);
  const row=await db.prepare('SELECT * FROM pb_documents WHERE id=?').bind(id).first();if(!row||row.archived||!row.required||!documentAccess(row,identity,permit)||!JSON.parse(row.audience).includes(deps.normalizeRole(identity.staffRole)))return json({error:'Geen toegang.'},403);
  const result=await db.prepare('INSERT OR IGNORE INTO pb_document_reads(version_id,user_id,confirmed) SELECT v.id,?,? FROM pb_document_versions v JOIN pb_documents d ON d.id=v.document_id WHERE v.id=? AND d.id=? AND d.archived=0 AND d.required=1 AND v.version=(SELECT MAX(x.version) FROM pb_document_versions x WHERE x.document_id=d.id)').bind(identity.userId,Date.now(),versionId,id).run();
  if(!result.meta?.changes){const old=await db.prepare('SELECT confirmed FROM pb_document_reads WHERE version_id=? AND user_id=?').bind(versionId,identity.userId).first();if(!old)return json({error:'Versie gewijzigd. Vernieuw het overzicht.'},409);}
  return json({ok:true});
 }
 if(path==='/api/documents/delete'&&method==='POST'){
  if(!canDelete)return json({error:'Alleen de beheerder mag documenten definitief verwijderen.'},403);
  if(!validId(id))return json({error:'Ongeldig document.'},400);
  let body;try{body=await request.json();}catch{return json({error:'Bevestiging vereist.'},400);}
  if(body?.confirm!=='DELETE')return json({error:'Bevestiging vereist.'},400);
  if(!bucket)return json({error:'Documentopslag niet gekoppeld; niets verwijderd.'},503);
  const row=await db.prepare('SELECT title,category FROM pb_documents WHERE id=?').bind(id).first();if(!row)return json({error:'Document niet gevonden.'},404);
  if(row.category==='Handboeken')return json({error:'Handboeken worden beheerd via Handboeken beheren en kunnen hier niet worden verwijderd.'},409);
  // Eerst archiveren: blokkeert nieuwe versies en leesbevestigingen tijdens het opruimen.
  await db.prepare('UPDATE pb_documents SET archived=1,updated=? WHERE id=?').bind(Date.now(),id).run();
  const versions=(await db.prepare('SELECT object_key FROM pb_document_versions WHERE document_id=?').bind(id).all()).results;
  try{for(const v of versions){if(!v.object_key.startsWith('documents/'+id+'/'))throw Error('Ongeldige opslagsleutel');await bucket.delete(v.object_key);}}
  catch{return json({error:'Niet alle bestanden konden worden verwijderd. Het document staat in het archief; probeer definitief verwijderen opnieuw.'},503);}
  await db.batch([
   db.prepare('DELETE FROM pb_document_reads WHERE version_id IN (SELECT id FROM pb_document_versions WHERE document_id=?)').bind(id),
   db.prepare('DELETE FROM pb_document_versions WHERE document_id=?').bind(id),
   db.prepare('INSERT INTO pb_change_log(ts,actor,verb,target) SELECT ?,?,?,title FROM pb_documents WHERE id=?').bind(Date.now(),String(identity.name||'Beheerder').slice(0,100),'Document definitief verwijderd',id),
   db.prepare('DELETE FROM pb_documents WHERE id=?').bind(id)
  ]);
  return json({ok:true});
 }
 if(!manage)return json({error:'Geen beheerrechten.'},403);
 if(path==='/api/documents/archive'&&method==='POST'){
  if(!validId(id))return json({error:'Ongeldig document.'},400);const row=await db.prepare('SELECT title,category FROM pb_documents WHERE id=?').bind(id).first();if(!row)return json({error:'Niet gevonden.'},404);
  if(row.category==='Handboeken')return json({error:'Handboeken worden beheerd via Handboeken beheren.'},409);
  await db.prepare('UPDATE pb_documents SET archived=1,updated=? WHERE id=?').bind(Date.now(),id).run();await deps.log(db,identity,'Document gearchiveerd',row.title);return json({ok:true});
 }
 if(path==='/api/documents/upload'&&method==='POST'){
  if(!bucket)return json({error:'Documentopslag niet gekoppeld.'},503);
  const limit=DOC_LIMIT+65536,length=Number(request.headers.get('Content-Length'));if(!Number.isFinite(length)||length>limit)return json({error:'Bestand maximaal 10 MB.'},413);
  let form;try{const reader=request.body?.getReader();if(!reader)return json({error:'Geen upload.'},400);const chunks=[];let total=0;for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();return json({error:'Bestand maximaal 10 MB.'},413);}chunks.push(value);}const body=new Uint8Array(total);let offset=0;for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength;}form=await new Request(request.url,{method:'POST',headers:{'Content-Type':request.headers.get('Content-Type')||''},body}).formData();}catch{return json({error:'Ongeldige upload.'},400);}
  const file=form.get('file'),title=String(form.get('title')||'').trim(),category=String(form.get('category')||''),audience=[...new Set(form.getAll('audience').map(String))],required=form.get('required')==='1'?1:0,note=String(form.get('note')||'').trim().slice(0,500),docId=String(form.get('document')||''),notify=form.get('notify')==='1';
  if(!file||typeof file.arrayBuffer!=='function'||file.size<5||file.size>DOC_LIMIT||!title||title.length>120||!uploadCategories.includes(category)||!audience.length||audience.some(r=>!roles.includes(r))||docId&&!validId(docId))return json({error:'Controleer titel, categorie, doelgroep en bestand (max. 10 MB).'},400);
  const bytes=new Uint8Array(await file.arrayBuffer()),filename=String(file.name).replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,150),mime=documentType(filename,bytes);if(!mime)return json({error:'Alleen PDF, DOCX en XLSX met geldig bestandsformaat.'},400);
  const existing=docId?await db.prepare('SELECT * FROM pb_documents WHERE id=?').bind(docId).first():null;if(docId&&(!existing||existing.archived))return json({error:'Document niet beschikbaar.'},404);if(existing?.category==='Handboeken')return json({error:'Een nieuwe handboekversie wordt gepubliceerd via Handboeken beheren.'},409);
  const now=Date.now(),id=docId||crypto.randomUUID(),vId=crypto.randomUUID(),key='documents/'+id+'/'+vId;
  await bucket.put(key,bytes,{httpMetadata:{contentType:mime}});
  try{const changes=[existing?db.prepare('UPDATE pb_documents SET title=?,category=?,audience=?,required=?,updated=? WHERE id=? AND archived=0').bind(title,category,JSON.stringify(audience),required,now,id):db.prepare('INSERT INTO pb_documents(id,title,category,audience,required,created,updated) VALUES(?,?,?,?,?,?,?)').bind(id,title,category,JSON.stringify(audience),required,now,now),db.prepare('INSERT INTO pb_document_versions(id,document_id,version,object_key,filename,mime,size,created,actor,note) SELECT ?,d.id,COALESCE((SELECT MAX(version) FROM pb_document_versions WHERE document_id=d.id),0)+1,?,?,?,?,?,?,? FROM pb_documents d WHERE d.id=? AND d.archived=0').bind(vId,key,filename,mime,file.size,now,String(identity.name||'Beheerder').slice(0,100),note,id)];const result=await db.batch(changes);if(!result[1].meta?.changes)throw Error('Document gewijzigd');}catch(e){try{await bucket.delete(key);}catch{}return json({error:'Opslaan mislukt; probeer opnieuw.'},409);}
  await deps.log(db,identity,existing?'Documentversie toegevoegd':'Document toegevoegd',title);
  let notified=0;if(notify&&permit('meldingen.versturen')){const users=await recipients(db,{audience:JSON.stringify(audience),archived:0},deps);for(const u of users){try{await db.prepare('INSERT INTO pb_messages(user_id,ts,title,message) VALUES(?,?,?,?)').bind(u.id,now,'Nieuw ploegdocument',title+' staat in het documentencentrum.').run();notified++;await deps.push(db,env,u.id,'Er is een nieuw document in het documentencentrum.',null,'Ploeg B · Documentencentrum');}catch{}}}
  return json({ok:true,id,versionId:vId,notified});
 }
 return json({error:'Onbekende aanvraag.'},404);
}
