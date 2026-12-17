// Alleen-lezen status van GitHub en Cloudflare voor het beheerdersdashboard (P7.22 D/E).
// Tokens staan uitsluitend als Worker-secret aan de serverzijde (GITHUB_STATUS_TOKEN, CF_STATUS_TOKEN)
// en verlaten de server nooit. Resultaten worden 10 minuten bewaard in D1 (pb_external_status), zodat
// het dashboard geen herhaalde externe aanvragen veroorzaakt; een volledig mislukte ronde 1 minuut.
// Er is geen schrijfbewerking op GitHub of Cloudflare in deze module; alleen GET-aanvragen en een
// GraphQL-leesquery.
//
// Eerlijkheid van de weergave: elk onderdeel dat niet (volledig) gelezen is, staat in `problems` en blijft
// null (Onbekend). Nul betekent uitsluitend "gelezen en leeg". `state` is ok | partial | failed.

export const EXTERNAL_TTL=10*60000;
export const EXTERNAL_FAIL_TTL=60000;
export const REPO='emiellotharverhagen-cpu/b-planning';
export const CF_TARGETS={scripts:{staging:'ploeg-b-planning-test',production:'ploeg-b-planning'},databases:{staging:'e7c1ea96-dd27-496d-998b-49c35bb603b4',production:'e1eca765-a74e-4e3e-927e-587880cae2a7'},buckets:{staging:['ploeg-b-backups-test','ploeg-b-documents-test'],production:['ploeg-b-backups','ploeg-b-documents']}};
const SOURCES=['github','cloudflare'];
const DEPENDABOT_MAX_PAGES=5;
const GQL_DATASETS=['daily','r2','d1','workers'];
// Verplichte velden per GraphQL-rij; een rij zonder deze velden maakt het hele dataset onleesbaar (nooit stil 0).
const GQL_FIELDS={daily:[['dimensions','date','s'],['dimensions','databaseId','s'],['sum','rowsRead','n'],['sum','rowsWritten','n']],r2:[['dimensions','bucketName','s'],['max','payloadSize','n'],['max','objectCount','n']],d1:[['dimensions','databaseId','s'],['sum','rowsRead','n'],['sum','rowsWritten','n']],workers:[['dimensions','scriptName','s'],['sum','requests','n'],['sum','errors','n']]};
const validRows=(k,rows)=>rows.every(r=>GQL_FIELDS[k].every(([g,f,t])=>t==='n'?Number.isFinite(r?.[g]?.[f]):typeof r?.[g]?.[f]==='string'));

// Vaste labels: nooit externe fouttekst, responsbody's of tokens in resultaat, UI of logboek.
const LABELS={0:'Niet bereikbaar of tijdslimiet',401:'Token ongeldig of verlopen',403:'Geen leesrecht',404:'Niet gevonden of geen toegang',429:'Aanvraaglimiet bereikt'};
export const problemLabel=status=>LABELS[status]||'HTTP-fout';

export async function externalSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS pb_external_status(source TEXT PRIMARY KEY,fetched INTEGER NOT NULL,data TEXT,error TEXT)').run();
}

const configuredFor=(env,source)=>source==='github'?Boolean(env.GITHUB_STATUS_TOKEN):Boolean(env.CF_STATUS_TOKEN&&env.CF_ACCOUNT_ID);

const timeout=(ms)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);return {signal:c.signal,done:()=>clearTimeout(t)};};
async function getJson(fetcher,url,init){
 const t=timeout(8000);
 try{const r=await fetcher(url,{...init,signal:t.signal});if(!r.ok)return {ok:false,status:r.status,error:problemLabel(r.status)};return {ok:true,status:r.status,body:await r.json(),link:r.headers?.get?.('link')||''};}
 catch{return {ok:false,status:0,error:problemLabel(0)};}
 finally{t.done();}
}
// Volgende pagina uit de Link-header; alleen naar dezelfde API-host, zodat het token nooit elders heen gaat.
function nextLink(link,host){
 const m=String(link||'').split(',').map(s=>s.match(/<([^>]+)>\s*;\s*rel="next"/)).find(Boolean);
 if(!m)return null;
 try{const u=new URL(m[1]);return u.protocol==='https:'&&u.hostname===host?u.href:null;}catch{return null;}
}
// failed = geen enkel onderdeel gelezen; partial = iets niet (volledig) gelezen; ok = alles gelezen en volledig.
const stateOf=(read,problems,incomplete)=>read===0?'failed':problems.length||incomplete?'partial':'ok';

export async function githubStatus(env,fetcher){
 const token=env.GITHUB_STATUS_TOKEN;if(!token)return {configured:false};
 const h={headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','User-Agent':'ploeg-b-planning-dashboard','X-GitHub-Api-Version':'2022-11-28'}};
 const base='https://api.github.com/repos/'+REPO;
 const api=p=>getJson(fetcher,base+p,h);
 const problems=[];let read=0,incomplete=false;
 const note=(part,r)=>{if(r.ok)read++;else problems.push({part,status:r.status,label:r.error||problemLabel(r.status)});return r.ok;};
 // Exact 7 x 24 uur terug (niet afgerond op een kalenderdag), zodat de telling '7 d' klopt.
 const since=new Date(Date.now()-7*86400000).toISOString().replace(/\.\d{3}Z$/,'Z');
 const dependabot=async()=>{
  let url=base+'/dependabot/alerts?state=open&per_page=100',pages=0;const alerts=[];
  while(url&&pages<DEPENDABOT_MAX_PAGES){
   const r=await getJson(fetcher,url,h),bad=!r.ok?r:!Array.isArray(r.body)?{ok:false,status:200,error:'Onverwacht antwoord'}:null;
   // Eerste pagina mislukt: niets gelezen. Latere pagina mislukt: gelezen meldingen blijven tellen (onvolledig).
   if(bad){if(!pages)return bad;problems.push({part:'dependabot:pagina '+(pages+1),status:bad.status,label:bad.error});return {ok:true,status:200,body:alerts,complete:false};}
   alerts.push(...r.body);pages++;url=nextLink(r.link,'api.github.com');
  }
  return {ok:true,status:200,body:alerts,complete:!url};
 };
 const [staging,main,compare,okRuns,failRuns,pulls,alerts]=await Promise.all([api('/branches/staging'),api('/branches/main'),api('/compare/main...staging'),api('/actions/runs?status=success&per_page=1'),api('/actions/runs?status=failure&created='+encodeURIComponent('>='+since)+'&per_page=5'),api('/pulls?state=open&per_page=100'),dependabot()]);
 // Per omgeving de verwachte Workers Build (staging: ploeg-b-planning-test, main: ploeg-b-planning).
 const expected={staging:CF_TARGETS.scripts.staging,main:CF_TARGETS.scripts.production};
 const checks=async(label,sha)=>{
  if(!sha){problems.push({part:'checks:'+label,status:0,label:'Niet gelezen (commit onbekend)'});return {error:'Niet gelezen',complete:false};}
  const r=await getJson(fetcher,base+'/commits/'+sha+'/check-runs?per_page=100',h);
  if(!note('checks:'+label,r))return {error:r.error,complete:false};
  const runs=Array.isArray(r.body?.check_runs)?r.body.check_runs:[];const complete=!(Number(r.body?.total_count)>runs.length);if(!complete)incomplete=true;
  const builds=runs.filter(x=>/Workers Builds/i.test(x.name)),name=expected[label];
  const build=builds.find(x=>new RegExp('(^|[^a-z0-9-])'+name+'($|[^a-z0-9-])','i').test(x.name))||(builds.length===1&&!/ploeg-b-planning/i.test(builds[0].name)?builds[0]:null);
  return {build:build?{name:build.name,status:build.status,conclusion:build.conclusion,completed:build.completed_at,url:build.html_url}:null,failed:runs.filter(x=>x.conclusion==='failure').map(x=>x.name),complete};
 };
 note('branch:staging',staging);note('branch:main',main);note('compare',compare);note('runs:success',okRuns);note('runs:failure',failRuns);note('pulls',pulls);note('dependabot',alerts);
 const [stagingChecks,mainChecks]=await Promise.all([checks('staging',staging.body?.commit?.sha),checks('main',main.body?.commit?.sha)]);
 const branch=b=>b.ok?{sha:b.body.commit?.sha?.slice(0,7)||null,date:b.body.commit?.commit?.committer?.date||null,message:String(b.body.commit?.commit?.message||'').split('\n')[0].slice(0,120)}:{error:b.error};
 const lastOk=okRuns.ok?okRuns.body?.workflow_runs?.[0]:null;
 const failedList=failRuns.ok&&Array.isArray(failRuns.body?.workflow_runs)?failRuns.body.workflow_runs:null;
 const pullsComplete=pulls.ok?Array.isArray(pulls.body)&&pulls.body.length<100:null;if(pullsComplete===false)incomplete=true;
 if(alerts.ok&&!alerts.complete)incomplete=true;
 return {configured:true,state:stateOf(read,problems,incomplete),problems,staging:branch(staging),main:branch(main),
  diff:compare.ok?{stagingAhead:compare.body.ahead_by??null,stagingBehind:compare.body.behind_by??null}:{error:compare.error},
  lastSuccessfulRun:lastOk?{name:lastOk.name,branch:lastOk.head_branch,date:lastOk.updated_at,url:lastOk.html_url}:null,
  failedRuns:failedList?failedList.slice(0,5).map(r=>({name:r.name,branch:r.head_branch,date:r.updated_at,url:r.html_url})):null,
  failedRunsCount:failedList?Number(failRuns.body.total_count??failedList.length):null,
  runsError:okRuns.ok&&failRuns.ok?null:(failRuns.error||okRuns.error),
  openPulls:pulls.ok&&Array.isArray(pulls.body)?pulls.body.map(p=>({number:p.number,title:String(p.title).slice(0,100),draft:p.draft,dependabot:p.user?.login==='dependabot[bot]',url:p.html_url})):null,pullsComplete,pullsError:pulls.error||null,
  stagingChecks,mainChecks,
  dependabotAlerts:alerts.ok?{open:alerts.body.length,critical:alerts.body.filter(a=>a.security_advisory?.severity==='critical').length,high:alerts.body.filter(a=>a.security_advisory?.severity==='high').length,complete:alerts.complete}:null,alertsError:alerts.error||null};
}

export async function cloudflareStatus(env,fetcher){
 const token=env.CF_STATUS_TOKEN,account=env.CF_ACCOUNT_ID;if(!token||!account)return {configured:false};
 const h={headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}};
 const api=p=>getJson(fetcher,'https://api.cloudflare.com/client/v4/accounts/'+account+p,h);
 const problems=[];let read=0;
 const dep=async(label,name)=>{const r=await api('/workers/scripts/'+name+'/deployments');if(!r.ok){problems.push({part:'deployment:'+label,status:r.status,label:r.error});return {error:r.error};}const d=r.body?.result?.deployments?.[0];if(!d){problems.push({part:'deployment:'+label,status:r.status,label:'Geen deployment gevonden'});return {error:'Geen deployment gevonden'};}read++;return {date:d.created_on,version:d.versions?.[0]?.version_id||null,author:d.author_email?'(verborgen)':null};};
 const dbInfo=async(label,id)=>{const r=await api('/d1/database/'+id);if(!r.ok||!r.body?.result){const l=r.error||'Niet gelezen';problems.push({part:'database:'+label,status:r.status,label:l});return {error:l};}read++;return {sizeBytes:r.body.result.file_size??null,tables:r.body.result.num_tables??null};};
 const since=new Date(Date.now()-86400000).toISOString().slice(0,13)+':00:00Z',until=new Date().toISOString();
 const since7=new Date(Date.now()-7*86400000).toISOString().slice(0,10),today=new Date().toISOString().slice(0,10);
 const query=`query($a:String!,$s:Time!,$e:Time!,$dbs:[String!],$scripts:[String!],$d7:Date!,$d0:Date!,$buckets:[String!]){viewer{accounts(filter:{accountTag:$a}){daily:d1AnalyticsAdaptiveGroups(limit:40,filter:{date_geq:$d7,date_leq:$d0,databaseId_in:$dbs}){sum{rowsRead rowsWritten} dimensions{date databaseId}} r2:r2StorageAdaptiveGroups(limit:20,filter:{datetime_geq:$s,datetime_leq:$e,bucketName_in:$buckets}){max{payloadSize objectCount} dimensions{bucketName}} d1:d1AnalyticsAdaptiveGroups(limit:20,filter:{datetimeHour_geq:$s,datetimeHour_leq:$e,databaseId_in:$dbs}){sum{rowsRead rowsWritten readQueries writeQueries} dimensions{databaseId}} workers:workersInvocationsAdaptive(limit:20,filter:{datetime_geq:$s,datetime_leq:$e,scriptName_in:$scripts}){sum{requests errors subrequests} dimensions{scriptName}}}}}`;
 const t=timeout(8000);let gql=null,gqlStatus=0;
 try{const r=await fetcher('https://api.cloudflare.com/client/v4/graphql',{method:'POST',...h,signal:t.signal,body:JSON.stringify({query,variables:{a:account,s:since,e:until,dbs:Object.values(CF_TARGETS.databases),scripts:Object.values(CF_TARGETS.scripts),d7:since7,d0:today,buckets:Object.values(CF_TARGETS.buckets).flat()}})});gqlStatus=r.status;gql=r.ok?await r.json():null;}catch{gql=null;}finally{t.done();}
 // Per dataset beoordelen: een fout met pad naar een dataset maakt alleen dat dataset onleesbaar;
 // een fout zonder datasetpad maakt alles onleesbaar (geen geruststellende nullen bij twijfel).
 const errors=Array.isArray(gql?.errors)?gql.errors:[];
 const errPaths=new Set(errors.map(e=>Array.isArray(e?.path)?e.path.find(p=>GQL_DATASETS.includes(p)):null).filter(Boolean));
 const generalError=errors.some(e=>!(Array.isArray(e?.path)&&e.path.some(p=>GQL_DATASETS.includes(p))));
 const acc=generalError?null:gql?.data?.viewer?.accounts?.[0];
 const ds={};
 for(const k of GQL_DATASETS){const raw=acc&&Array.isArray(acc[k])&&!errPaths.has(k)?acc[k]:null;ds[k]=raw&&validRows(k,raw)?raw:null;if(ds[k])read++;else problems.push({part:'analytics:'+k,status:gqlStatus,label:raw?'Onvolledig antwoord':gql?'Niet gelezen':problemLabel(gqlStatus===200?0:gqlStatus)});}
 const daily=env=>ds.daily?ds.daily.filter(x=>x.dimensions?.databaseId===CF_TARGETS.databases[env]).map(x=>({date:x.dimensions.date,rowsRead:x.sum.rowsRead,rowsWritten:x.sum.rowsWritten})).sort((a,b)=>a.date.localeCompare(b.date)):null;
 const r2=env=>{if(!ds.r2)return null;const rows=ds.r2.filter(x=>CF_TARGETS.buckets[env].includes(x.dimensions?.bucketName));return {bytes:rows.reduce((s,x)=>s+(x.max?.payloadSize||0),0),objects:rows.reduce((s,x)=>s+(x.max?.objectCount||0),0)};};
 const usage=env=>{const db=ds.d1?ds.d1.find(x=>x.dimensions?.databaseId===CF_TARGETS.databases[env]):undefined;const w=ds.workers?ds.workers.find(x=>x.dimensions?.scriptName===CF_TARGETS.scripts[env]):undefined;
  return {rowsRead:ds.d1?db?.sum?.rowsRead??0:null,rowsWritten:ds.d1?db?.sum?.rowsWritten??0:null,requests:ds.workers?w?.sum?.requests??0:null,errors:ds.workers?w?.sum?.errors??0:null};};
 const [ds_,dp,bs,bp]=await Promise.all([dep('staging',CF_TARGETS.scripts.staging),dep('production',CF_TARGETS.scripts.production),dbInfo('staging',CF_TARGETS.databases.staging),dbInfo('production',CF_TARGETS.databases.production)]);
 const unread=GQL_DATASETS.filter(k=>!ds[k]);
 return {configured:true,state:stateOf(read,problems,false),problems,period:{from:since,to:until},
  staging:{deployment:ds_,database:bs,usage:usage('staging'),daily:daily('staging'),r2:r2('staging')},
  production:{deployment:dp,database:bp,usage:usage('production'),daily:daily('production'),r2:r2('production')},
  usageError:unread.length?(unread.length===GQL_DATASETS.length?'Verbruik niet gelezen':'Deels niet gelezen: '+unread.join(', ')):null};
}

// Foutresultaat zonder exceptie: een bestaande koppeling is nooit "niet gekoppeld".
export function externalFailure(env,label='Status kon niet worden bepaald'){
 const out={};
 for(const source of SOURCES)out[source]=configuredFor(env,source)?{configured:true,state:'failed',problems:[],error:label}:{configured:false};
 return out;
}

const parseCached=row=>{if(!row)return null;try{const v=JSON.parse(row.data||'');return v&&typeof v==='object'&&!Array.isArray(v)?v:null;}catch{return null;}};
const statusSummary=data=>(data.problems||[]).map(p=>p.part+':'+p.status).join(',');

// Leest uit de cache; vernieuwt als de gegevens ouder zijn dan EXTERNAL_TTL (mislukte ronde: EXTERNAL_FAIL_TTL)
// of bij force. Gooit nooit: cache- of databasefouten leiden tot live ophalen of een foutresultaat.
export async function externalStatus(env,{fetcher=(...a)=>globalThis.fetch(...a),force=false,now=Date.now()}={}){
 const db=env.DB;let rows=[],cacheReadable=true;
 try{await externalSchema(db);rows=(await db.prepare("SELECT source,fetched,data,error FROM pb_external_status WHERE source IN ('github','cloudflare')").all()).results||[];}
 catch(e){cacheReadable=false;console.warn('external-status cache-read',e?.name||'Error');}
 const out={};
 for(const source of SOURCES){
  if(!configuredFor(env,source)){out[source]={configured:false};continue;}
  const row=rows.find(r=>r.source===source),cached=parseCached(row);
  const failed=row&&(row.error||cached?.state==='failed');
  const ttl=failed?EXTERNAL_FAIL_TTL:EXTERNAL_TTL;
  if(cached&&cached.configured&&!force&&now>=row.fetched&&now-row.fetched<ttl){out[source]={...cached,fetched:row.fetched,cached:true,error:row.error||null};continue;}
  let data,error=null;
  try{data=source==='github'?await githubStatus(env,fetcher):await cloudflareStatus(env,fetcher);}
  catch(e){error='Ophalen mislukt';data={configured:true,state:'failed',problems:[]};console.warn('external-status',source,'exception',e?.name||'Error');}
  if(data.state&&data.state!=='ok')console.warn('external-status',source,data.state,statusSummary(data));
  let cacheError=cacheReadable?null:'Cache niet beschikbaar';
  try{await db.prepare('INSERT INTO pb_external_status(source,fetched,data,error) VALUES(?,?,?,?) ON CONFLICT(source) DO UPDATE SET fetched=excluded.fetched,data=excluded.data,error=excluded.error').bind(source,now,JSON.stringify(data),error).run();}
  catch(e){cacheError='Cache niet opgeslagen';console.warn('external-status cache-write',e?.name||'Error');}
  out[source]={...data,fetched:now,cached:false,error,cacheError};
 }
 return out;
}
