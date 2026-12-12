// Restore business records only. Never reactivate an account, credential, session,
// old permission, outbound delivery or scheduled mail by restoring a snapshot.
import {archiveHash,captureDatabase,verifyArchive} from './backup-archive.js';

const required = [
  'planner_data','pb_shift_locks','pb_shift_drafts','pb_external_overtime',
  'pb_duty_rules','pb_duty_tasks','pb_duty_removed','pb_duty_config',
  'pb_documents','pb_document_versions','pb_document_reads'
];
const optional = ['pb_forecast_snapshot'];
const name = value => {
  if (!/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(value)) throw Error('schema');
  return '"'+value+'"';
};
export const restoreSchema = 'CREATE TABLE IF NOT EXISTS pb_restore_runs(id TEXT PRIMARY KEY, ts INTEGER NOT NULL, source_id TEXT NOT NULL, checkpoint_id TEXT NOT NULL, valid INTEGER NOT NULL CHECK(valid=1))';

export async function inspectRecovery(env,id,local) {
  if (local?.status!=='verified'||!local.meta.external||local.manifest.schema!==3||
      !env.DOCUMENTS||!env.BACKUPS||env.DOCUMENTS===env.BACKUPS) throw Error('archive');
  const key='ploeg-b/'+new Date(local.meta.ts).toISOString().slice(0,10)+'/'+id+'.json';
  const verified=await verifyArchive(env.BACKUPS,key,local.manifest.digest);
  if (verified.status!=='verified'||verified.manifest.created!==local.meta.ts) throw Error('archive');
  const source=new Map(verified.database.tables.map(t=>[t.name,t]));
  const live=new Map((await captureDatabase(env.DB)).tables.map(t=>[t.name,t]));
  const tables=[...required,...optional.filter(n=>live.has(n)||source.has(n))];
  for(const n of tables){
    const table=source.get(n),now=live.get(n);
    if(!table||!now||table.sql!==now.sql||JSON.stringify(table.columns)!==JSON.stringify(now.columns))throw Error('schema');
    for(const c of table.columns)name(c.name);
  }
  const docIds=new Set(source.get('pb_documents').rows.map(r=>r.id));
  const versions=source.get('pb_document_versions').rows;
  const versionIds=new Set(versions.map(r=>r.id));
  if(versions.some(v=>!docIds.has(v.document_id)||!/^[a-z0-9-]+$/i.test(v.document_id))||
     source.get('pb_document_reads').rows.some(r=>!versionIds.has(r.version_id)))throw Error('documents');
  if(!source.get('planner_data').rows.length)throw Error('empty');
  const revision=await archiveHash(JSON.stringify(tables.map(n=>live.get(n))));
  const rows=map=>tables.reduce((sum,n)=>sum+map.get(n).rows.length,0);
  return {source,tables,revision,files:new Map(verified.documents.map(f=>[f.key,f])),
    summary:{tables:tables.length,records:rows(source),currentRecords:rows(live),documents:docIds.size,versions:versions.length,
      currentVersions:live.get('pb_document_versions').rows.length}};
}

// Snapshot consistency is checked again inside the same atomic batch as the
// writes. The checkpoint lives in D1, so no complete table is sent as a bind.
function unchanged(db,table,runId,checkpoint) {
  const columns=table.columns.map(c=>name(c.name)).join(',');
  const values=table.columns.map(c=>"json_extract(r.value,'$."+c.name+"')").join(',');
  return db.prepare(`UPDATE pb_restore_runs SET valid=0 WHERE id=? AND (
    (SELECT count(*) FROM ${name(table.name)})<>? OR EXISTS (
      SELECT ${columns} FROM ${name(table.name)}
      EXCEPT SELECT ${values} FROM pb_backup_values b, json_each(b.value,'$.tables') t,
      json_each(t.value,'$.rows') r WHERE b.id=? AND b.key='backup/database' AND json_extract(t.value,'$.name')=?
    ))`).bind(runId,table.rows.length,checkpoint,table.name);
}

export async function applyRecovery({env,plan,sourceId,checkpoint,nonce,runId,expires,mfa}) {
  const db=env.DB;
  if(!checkpoint?.meta.external||checkpoint.status!=='verified'||checkpoint.manifest.schema!==3||
     checkpoint.meta.id===sourceId)throw Error('checkpoint');
  const before=JSON.parse(checkpoint.items.find(x=>x.key==='backup/database').value);
  const old=new Map(before.tables.map(t=>[t.name,t]));
  if(await archiveHash(JSON.stringify(plan.tables.map(n=>old.get(n))))!==plan.revision)throw Error('stale');
  const safetyId=checkpoint.meta.id,now=Date.now(),target=env.DOCUMENTS;
  const writes=[db.prepare('INSERT INTO pb_restore_runs(id,ts,source_id,checkpoint_id,valid) VALUES(?,?,?,?,1)').bind(runId,now,sourceId,safetyId)];
  const staged=[],keys=new Map();
  let submitted=false;
  try {
    for(const row of plan.source.get('pb_document_versions').rows){
      const f=plan.files.get(row.object_key);
      const obj=await env.BACKUPS.get(f.backupKey);
      if(!obj)throw Error('documents');
      const bytes=await obj.arrayBuffer();
      if(await archiveHash(bytes)!==f.sha256)throw Error('documents');
      const key='documents/'+row.document_id+'/'+crypto.randomUUID();
      const saved=await target.put(key,bytes,{httpMetadata:f.httpMetadata||{},customMetadata:f.customMetadata||{},onlyIf:{etagDoesNotMatch:'*'}});
      if(!saved)throw Error('documents');
      staged.push(key);
      const copy=await target.get(key);
      if(!copy||await archiveHash(await copy.arrayBuffer())!==f.sha256)throw Error('documents');
      keys.set(row.object_key,key);
    }
    const at=Date.now();
    if(at>=expires)throw Error('stale');
    writes.push(db.prepare(`UPDATE pb_restore_runs SET valid=0 WHERE id=? AND (
      NOT EXISTS(SELECT 1 FROM active_sessions WHERE nonce=? AND expires>?) OR
      NOT EXISTS(SELECT 1 FROM pb_backups WHERE id=? AND external=1) OR
      NOT EXISTS(SELECT 1 FROM pb_backups WHERE id=? AND external=1) OR
      EXISTS(SELECT 1 FROM pb_mfa WHERE subject='owner' AND enabled=1)<>?)`)
      .bind(runId,nonce,at,safetyId,sourceId,mfa?1:0));
    for(const n of plan.tables)writes.push(unchanged(db,old.get(n),runId,safetyId));
    // Keep active shift protection throughout normal use. Remove and reinstate
    // locks only inside the atomic transaction, after all guards have passed.
    const order=plan.tables.filter(n=>n!=='pb_shift_locks').concat('pb_shift_locks');
    for(const n of [...order].reverse())writes.push(db.prepare('DELETE FROM '+name(n)));
    const versions=new Map(old.get("planner_data").rows.map(r=>[r.key,r.version]));
    for(const n of order) {
      const table=plan.source.get(n),cols=table.columns.map(c=>c.name);
      const sql='INSERT INTO '+name(n)+'('+cols.map(name).join(',')+') VALUES('+cols.map(()=>'?').join(',')+')';
      for(const row of table.rows) {
        const record={...row};
        if(n==='pb_document_versions')record.object_key=keys.get(row.object_key);
        // Keep old browser revisions from overwriting the restored data.
        if(n==='planner_data')record.version=Math.max(now,Number(row.version)+1,Number(versions.get(row.key)||0)+1);
        if(n==='pb_external_overtime')record.updated_at=now;
        if(n==='pb_shift_drafts')record.updated=now;
        writes.push(db.prepare(sql).bind(...cols.map(c=>record[c])));
      }
    }
    writes.push(db.prepare("INSERT INTO pb_change_log(ts,actor,verb,target) VALUES(?,'Beheerder','Bedrijfsgegevens en documenten hersteld',?)").bind(at,sourceId+' / veiligheidskopie '+safetyId));
    writes.push(db.prepare("DELETE FROM auth_attempts WHERE ip='mfa-settings:owner'"));
    submitted=true;
    await db.batch(writes);
    return {ok:true,checkpoint:safetyId,versions:keys.size};
  }catch(error){
    // If the commit outcome is unknown, never remove potentially live files.
    if(!submitted){
      for(const key of staged)try{await target.delete(key)}catch{}
    }else{
      try{
        const run=await db.prepare('SELECT checkpoint_id FROM pb_restore_runs WHERE id=?').bind(runId).first();
        if(run?.checkpoint_id===safetyId)return {ok:true,checkpoint:safetyId,versions:keys.size};
        if(!run&&/CHECK constraint failed: valid\s*=\s*1/i.test(error.message)){
          for(const key of staged){
            if(!await db.prepare('SELECT 1 FROM pb_document_versions WHERE object_key=?').bind(key).first())await target.delete(key);
          }
          throw Error('stale');
        }
      }catch(cleanup){if(cleanup.message==='stale')throw cleanup}
    }
    throw error;
  }
}

// An immutable version whose live object is missing would otherwise prevent a
// safety snapshot. Only fill the exact matching empty key, never overwrite it.
export async function fillMissingVersions(env,plan) {
  const versions=new Map(plan.source.get('pb_document_versions').rows.map(v=>[v.id,v]));
  const live=(await env.DB.prepare('SELECT id,document_id,object_key,size FROM pb_document_versions').all()).results;
  for(const row of live) {
    if(await env.DOCUMENTS.head(row.object_key))continue;
    const saved=versions.get(row.id);
    if(!saved||saved.document_id!==row.document_id||saved.object_key!==row.object_key||saved.size!==row.size)throw Error('missing');
    const f=plan.files.get(row.object_key);
    const copy=await env.BACKUPS.get(f.backupKey);
    if(!copy)throw Error('missing');
    const bytes=await copy.arrayBuffer();
    if(await archiveHash(bytes)!==f.sha256)throw Error('missing');
    if(!await env.DOCUMENTS.put(row.object_key,bytes,{httpMetadata:f.httpMetadata||{},customMetadata:f.customMetadata||{},onlyIf:{etagDoesNotMatch:'*'}}))throw Error('stale');
  }
}
