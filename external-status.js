// Alleen-lezen status van GitHub en Cloudflare voor het beheerdersdashboard (P7.22 D/E).
// Tokens staan uitsluitend als Worker-secret aan de serverzijde (GITHUB_STATUS_TOKEN, CF_STATUS_TOKEN)
// en verlaten de server nooit. Resultaten worden 10 minuten bewaard in D1 (pb_external_status), zodat
// het dashboard geen herhaalde externe aanvragen veroorzaakt. Er is geen schrijfbewerking op GitHub of
// Cloudflare in deze module; alleen GET-aanvragen en een GraphQL-leesquery.

export const EXTERNAL_TTL=10*60000;
export const REPO='emiellotharverhagen-cpu/b-planning';
export const CF_TARGETS={scripts:{staging:'ploeg-b-planning-test',production:'ploeg-b-planning'},databases:{staging:'e7c1ea96-dd27-496d-998b-49c35bb603b4',production:'e1eca765-a74e-4e3e-927e-587880cae2a7'},buckets:{staging:['ploeg-b-backups-test','ploeg-b-documents-test'],production:['ploeg-b-backups','ploeg-b-documents']}};

export async function externalSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS pb_external_status(source TEXT PRIMARY KEY,fetched INTEGER NOT NULL,data TEXT,error TEXT)').run();
}

const timeout=(ms)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);return {signal:c.signal,done:()=>clearTimeout(t)};};
async function getJson(fetcher,url,init){
 const t=timeout(8000);
 try{const r=await fetcher(url,{...init,signal:t.signal});if(!r.ok)return {status:r.status,error:'HTTP '+r.status};return {status:r.status,body:await r.json()};}
 catch(e){return {status:0,error:e?.name==='AbortError'?'Tijdslimiet':'Niet bereikbaar'};}
 finally{t.done();}
}

export async function githubStatus(env,fetcher){
 const token=env.GITHUB_STATUS_TOKEN;if(!token)return {configured:false};
 const h={headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','User-Agent':'ploeg-b-planning-dashboard','X-GitHub-Api-Version':'2022-11-28'}};
 const api=p=>getJson(fetcher,'https://api.github.com/repos/'+REPO+p,h);
 const [staging,main,compare,runs,pulls,alerts]=await Promise.all([api('/branches/staging'),api('/branches/main'),api('/compare/main...staging'),api('/actions/runs?per_page=20'),api('/pulls?state=open&per_page=50'),api('/dependabot/alerts?state=open&per_page=100')]);
 const checks=async sha=>{if(!sha)return null;const r=await getJson(fetcher,'https://api.github.com/repos/'+REPO+'/commits/'+sha+'/check-runs?per_page=50',h);if(!r.body)return {error:r.error};const runs=r.body.check_runs||[];const build=runs.find(x=>/Workers Builds/i.test(x.name));return {build:build?{name:build.name,status:build.status,conclusion:build.conclusion,completed:build.completed_at,url:build.html_url}:null,failed:runs.filter(x=>x.conclusion==='failure').map(x=>x.name)};};
 const [stagingChecks,mainChecks]=await Promise.all([checks(staging.body?.commit?.sha),checks(main.body?.commit?.sha)]);
 const branch=b=>b.body?{sha:b.body.commit?.sha?.slice(0,7)||null,date:b.body.commit?.commit?.committer?.date||null,message:String(b.body.commit?.commit?.message||'').split('\n')[0].slice(0,120)}:{error:b.error};
 const runList=runs.body?.workflow_runs||[];
 const lastOk=runList.find(r=>r.conclusion==='success');
 const failed=runList.filter(r=>r.conclusion==='failure'&&Date.parse(r.updated_at)>Date.now()-7*86400000);
 return {configured:true,staging:branch(staging),main:branch(main),
  diff:compare.body?{stagingAhead:compare.body.ahead_by,stagingBehind:compare.body.behind_by}:{error:compare.error},
  lastSuccessfulRun:lastOk?{name:lastOk.name,branch:lastOk.head_branch,date:lastOk.updated_at,url:lastOk.html_url}:null,
  failedRuns:runs.body?failed.slice(0,5).map(r=>({name:r.name,branch:r.head_branch,date:r.updated_at,url:r.html_url})):null,
  runsError:runs.error||null,
  openPulls:pulls.body?pulls.body.map(p=>({number:p.number,title:String(p.title).slice(0,100),draft:p.draft,dependabot:p.user?.login==='dependabot[bot]',url:p.html_url})):null,pullsError:pulls.error||null,
  stagingChecks,mainChecks,
  dependabotAlerts:alerts.body?{open:alerts.body.length,critical:alerts.body.filter(a=>a.security_advisory?.severity==='critical').length,high:alerts.body.filter(a=>a.security_advisory?.severity==='high').length}:null,alertsError:alerts.error||null};
}

export async function cloudflareStatus(env,fetcher){
 const token=env.CF_STATUS_TOKEN,account=env.CF_ACCOUNT_ID;if(!token||!account)return {configured:false};
 const h={headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}};
 const api=p=>getJson(fetcher,'https://api.cloudflare.com/client/v4/accounts/'+account+p,h);
 const dep=async name=>{const r=await api('/workers/scripts/'+name+'/deployments');const d=r.body?.result?.deployments?.[0];return d?{date:d.created_on,version:d.versions?.[0]?.version_id||null,author:d.author_email?'(verborgen)':null}:{error:r.error||'Geen deployment'};};
 const dbInfo=async id=>{const r=await api('/d1/database/'+id);return r.body?.result?{sizeBytes:r.body.result.file_size??null,tables:r.body.result.num_tables??null}:{error:r.error};};
 const since=new Date(Date.now()-86400000).toISOString().slice(0,13)+':00:00Z',until=new Date().toISOString();
 const since7=new Date(Date.now()-7*86400000).toISOString().slice(0,10),today=new Date().toISOString().slice(0,10);
 const query=`query($a:String!,$s:Time!,$e:Time!,$dbs:[String!],$scripts:[String!],$d7:Date!,$d0:Date!,$buckets:[String!]){viewer{accounts(filter:{accountTag:$a}){daily:d1AnalyticsAdaptiveGroups(limit:40,filter:{date_geq:$d7,date_leq:$d0,databaseId_in:$dbs}){sum{rowsRead rowsWritten} dimensions{date databaseId}} r2:r2StorageAdaptiveGroups(limit:20,filter:{datetime_geq:$s,datetime_leq:$e,bucketName_in:$buckets}){max{payloadSize objectCount} dimensions{bucketName}} d1:d1AnalyticsAdaptiveGroups(limit:20,filter:{datetimeHour_geq:$s,datetimeHour_leq:$e,databaseId_in:$dbs}){sum{rowsRead rowsWritten readQueries writeQueries} dimensions{databaseId}} workers:workersInvocationsAdaptive(limit:20,filter:{datetime_geq:$s,datetime_leq:$e,scriptName_in:$scripts}){sum{requests errors subrequests} dimensions{scriptName}}}}}`;
 const t=timeout(8000);let gql;
 try{const r=await fetcher('https://api.cloudflare.com/client/v4/graphql',{method:'POST',...h,signal:t.signal,body:JSON.stringify({query,variables:{a:account,s:since,e:until,dbs:Object.values(CF_TARGETS.databases),scripts:Object.values(CF_TARGETS.scripts),d7:since7,d0:today,buckets:Object.values(CF_TARGETS.buckets).flat()}})});gql=r.ok?await r.json():{error:'HTTP '+r.status};}catch{gql={error:'Niet bereikbaar'};}finally{t.done();}
 const acc=gql?.data?.viewer?.accounts?.[0];
 const daily=env=>acc?.daily?acc.daily.filter(x=>x.dimensions.databaseId===CF_TARGETS.databases[env]).map(x=>({date:x.dimensions.date,rowsRead:x.sum.rowsRead,rowsWritten:x.sum.rowsWritten})).sort((a,b)=>a.date.localeCompare(b.date)):null;
 const r2=env=>acc?.r2?{bytes:acc.r2.filter(x=>CF_TARGETS.buckets[env].includes(x.dimensions.bucketName)).reduce((s,x)=>s+(x.max.payloadSize||0),0),objects:acc.r2.filter(x=>CF_TARGETS.buckets[env].includes(x.dimensions.bucketName)).reduce((s,x)=>s+(x.max.objectCount||0),0)}:null;
 const usage=env=>{const db=acc?.d1?.find(x=>x.dimensions.databaseId===CF_TARGETS.databases[env]);const w=acc?.workers?.find(x=>x.dimensions.scriptName===CF_TARGETS.scripts[env]);return acc?{rowsRead:db?.sum.rowsRead??0,rowsWritten:db?.sum.rowsWritten??0,requests:w?.sum.requests??0,errors:w?.sum.errors??0}:null;};
 const [ds,dp,bs,bp]=await Promise.all([dep(CF_TARGETS.scripts.staging),dep(CF_TARGETS.scripts.production),dbInfo(CF_TARGETS.databases.staging),dbInfo(CF_TARGETS.databases.production)]);
 return {configured:true,period:{from:since,to:until},staging:{deployment:ds,database:bs,usage:usage('staging'),daily:daily('staging'),r2:r2('staging')},production:{deployment:dp,database:bp,usage:usage('production'),daily:daily('production'),r2:r2('production')},usageError:acc?null:(gql?.errors?.[0]?.message?.slice(0,120)||gql?.error||'Onbekend')};
}

// Leest uit de cache; vernieuwt alleen als de gegevens ouder zijn dan EXTERNAL_TTL of bij force.
export async function externalStatus(env,{fetcher=(...a)=>globalThis.fetch(...a),force=false,now=Date.now()}={}){
 const db=env.DB;await externalSchema(db);
 const rows=(await db.prepare("SELECT source,fetched,data,error FROM pb_external_status WHERE source IN ('github','cloudflare')").all()).results||[];
 const out={};
 for(const source of ['github','cloudflare']){
  const row=rows.find(r=>r.source===source);
  const configured=source==='github'?Boolean(env.GITHUB_STATUS_TOKEN):Boolean(env.CF_STATUS_TOKEN&&env.CF_ACCOUNT_ID);
  if(!configured){out[source]={configured:false};continue;}
  if(row&&!force&&now-row.fetched<EXTERNAL_TTL){out[source]={...JSON.parse(row.data||'{}'),fetched:row.fetched,cached:true,error:row.error||null};continue;}
  let data,error=null;
  try{data=source==='github'?await githubStatus(env,fetcher):await cloudflareStatus(env,fetcher);}catch(e){error='Ophalen mislukt';data={configured:true};}
  await db.prepare('INSERT INTO pb_external_status(source,fetched,data,error) VALUES(?,?,?,?) ON CONFLICT(source) DO UPDATE SET fetched=excluded.fetched,data=excluded.data,error=excluded.error').bind(source,now,JSON.stringify(data),error).run();
  out[source]={...data,fetched:now,cached:false,error};
 }
 return out;
}
