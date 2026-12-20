// Full application archives. Backup catalogues are excluded to avoid recursive growth.
// The sync change log and its floor are runtime coordination data; restoring an old copy could make delta sync skip changes.
export const ARCHIVE_EXCLUSIONS = ['pb_backups', 'pb_backup_values', 'pb_sync_log', 'pb_sync_floor'];
const identifier = value => {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) throw Error('Ongeldige tabel of kolom');
  return '"' + value + '"';
};
const applicationTable = name => !name.startsWith('sqlite_') && !name.startsWith('_cf_') && name !== 'd1_migrations' && !ARCHIVE_EXCLUSIONS.includes(name);
export async function archiveHash(value) {
  const data = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), b => b.toString(16).padStart(2, '0')).join('');
}
export async function captureDatabase(db) {
  const schema = (await db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' ORDER BY name").all()).results.filter(t => applicationTable(t.name));
  const results = await db.batch(schema.flatMap(t => [db.prepare('PRAGMA table_info(' + identifier(t.name) + ')'), db.prepare('SELECT * FROM ' + identifier(t.name))]));
  const tables = schema.map((t, i) => ({name:t.name, sql:t.sql, columns:results[i * 2].results, rows:results[i * 2 + 1].results}));
  return {tables, excluded:ARCHIVE_EXCLUSIONS, infrastructure:['sqlite_*','_cf_*','d1_migrations']};
}
export async function copyDocuments(source, target, prefix) {
  if (!source || !target) throw Error('Documentopslag niet gekoppeld');
  const files = [], seen = new Set(); let cursor;
  do {
    const page = await source.list({cursor});
    for (const entry of page.objects) {
      if (seen.has(entry.key)) throw Error('Documentlijst bevat dubbelen');
      seen.add(entry.key);
      const object = await source.get(entry.key);
      if (!object) throw Error('Document ontbreekt');
      const bytes = await object.arrayBuffer(), sha256 = await archiveHash(bytes);
      const backupKey = prefix + '/documents/' + entry.key;
      const httpMetadata = object.httpMetadata || {}, customMetadata = object.customMetadata || {};
      await target.put(backupKey, bytes, {httpMetadata, customMetadata});
      const copy = await target.get(backupKey);
      if (!copy || await archiveHash(await copy.arrayBuffer()) !== sha256) throw Error('Documentkopie niet intact');
      files.push({key:entry.key, backupKey, size:bytes.byteLength, sha256, httpMetadata, customMetadata});
    }
    if (page.truncated && (!page.cursor || page.cursor === cursor)) throw Error('Documentlijst onvolledig');
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return files;
}
export function checkDocumentCoverage(database, documents) {
  const files = new Map(documents.map(d => [d.key, d]));
  if (files.size !== documents.length) throw Error('Dubbele documentverwijzing');
  for (const row of database.tables.find(t => t.name === 'pb_document_versions')?.rows || []) {
    const file = files.get(row.object_key);
    if (!file || Number(row.size) !== file.size) throw Error('Documentmetadata verwijst naar ontbrekend of afwijkend bestand');
  }
}
export async function verifyArchive(bucket, key, expectedDigest) {
  const object = await bucket?.get(key);
  if (!object) throw Error('Extern herstelpunt ontbreekt in R2');
  const archive = JSON.parse(await object.text());
  if (!Array.isArray(archive.items)) throw Error('Ongeldig back-upmanifest');
  const entry = archive.items.find(x => x.key === 'backup/manifest');
  const manifest = JSON.parse(entry?.value || 'null');
  const data = archive.items.filter(x => x.key !== 'backup/manifest');
  const digest = await archiveHash(JSON.stringify(data.map(x => [x.key,x.value,Number(x.version)]).sort((a,b) => a[0]<b[0]?-1:a[0]>b[0]?1:0)));
  if (!manifest || manifest.digest !== digest || (expectedDigest && digest !== expectedDigest) || manifest.entries !== data.length || new Set(archive.items.map(x => x.key)).size !== archive.items.length) throw Error('SHA-256 van R2 wijkt af van het manifest');
  if (![2,3].includes(manifest.schema)) throw Error('Onbekend back-upformaat');
  const full = manifest.schema === 3;
  // Only legacy archives may omit the file index. Their original item digest still matters.
  if (!full && archive.documents == null) return {archive, manifest, database:null, documents:[], status:'legacy-database-only'};
  const documents = full ? JSON.parse(data.find(x => x.key === 'backup/documents')?.value || 'null') : archive.documents;
  if (!Array.isArray(documents)) throw Error('Ouder herstelpunt zonder documentcontrole');
  const database = full ? JSON.parse(data.find(x => x.key === 'backup/database')?.value || 'null') : null;
  if (full && (!database?.tables?.length || !manifest.documentsComplete)) throw Error('Onvolledig herstelpunt');
  if (full) {
    const names = database.tables.map(t => t.name);
    if (!Array.isArray(manifest.databaseTables) || new Set(names).size !== names.length ||
        JSON.stringify(names) !== JSON.stringify(manifest.databaseTables) || !names.includes('planner_data') ||
        names.some(n => !applicationTable(n)) || (manifest.tables || []).some(n => !names.includes(n))) {
      throw Error('Databasedekking wijkt af van het manifest');
    }
    for (const table of database.tables) {
      const columns = table.columns?.map(c => c.name);
      if (!columns?.length || new Set(columns).size !== columns.length || !Array.isArray(table.rows) ||
          table.rows.some(row => !row || Object.keys(row).length !== columns.length || columns.some(c => !Object.hasOwn(row,c)))) {
        throw Error('Onvolledige tabel in back-up');
      }
    }
    checkDocumentCoverage(database, documents);
  }
  for (const file of documents) {
    if (typeof file.key !== 'string' || file.backupKey !== key + '/documents/' + file.key || !/^[a-f0-9]{64}$/.test(file.sha256)) throw Error('Ongeldige documentverwijzing');
    const stored = await bucket.get(file.backupKey);
    if (!stored) throw Error('Back-updocument ontbreekt');
    const bytes = await stored.arrayBuffer();
    if (bytes.byteLength !== file.size || await archiveHash(bytes) !== file.sha256) throw Error('Back-updocument beschadigd');
  }
  return {archive, manifest, database, documents, status:full?'verified':'legacy-partial'};
}
// Restores into an explicitly isolated, initialized database. No production restore tests.
// R2 files receive new keys; the atomic D1 commit switches all document references together.
export async function restoreIsolatedArchive({db, documents:target, backups, key, expectedDigest, isolated}) {
  if (isolated !== true || !expectedDigest) throw Error('Geïsoleerde herstelomgeving en verwacht manifest vereist');
  const verified = await verifyArchive(backups, key, expectedDigest);
  if (verified.status !== 'verified') throw Error('Oud formaat ondersteunt geen volledig herstel');
  const current = await captureDatabase(db), archived = verified.database;
  const schemas = new Map(current.tables.map(t => [t.name,t]));
  // The temporary-function migration is additive. Pre-migration archives have
  // no assignments: on isolated recovery, explicitly restore that table empty.
  // Never synthesize rows or allow any other missing/unknown application table.
  const source = {...archived,tables:[...archived.tables]};
  if (schemas.has('pb_temporary_functions') && !source.tables.some(t => t.name === 'pb_temporary_functions')) {
    source.tables.push({...schemas.get('pb_temporary_functions'),rows:[]});
  }
  if (source.tables.length !== schemas.size || new Set(source.tables.map(t => t.name)).size !== schemas.size) throw Error('Databasedekking wijkt af');
  for (const table of source.tables) {
    const existing = schemas.get(table.name);
    if (!existing || existing.sql !== table.sql || JSON.stringify(existing.columns) !== JSON.stringify(table.columns)) throw Error('Databaseschema wijkt af: ' + table.name);
    for (const row of table.rows) if (Object.keys(row).sort().join() !== table.columns.map(c => c.name).sort().join()) throw Error('Onvolledige databaserij');
  }
  const staged = [], replacements = new Map(), prefix = 'restored/' + crypto.randomUUID() + '/';
  try {
    for (const file of verified.documents) {
      const object = await backups.get(file.backupKey), bytes = await object?.arrayBuffer();
      if (!bytes || await archiveHash(bytes) !== file.sha256) throw Error('Back-updocument gewijzigd tijdens herstel');
      const newKey = prefix + file.key;
      staged.push(newKey);
      await target.put(newKey, bytes, {httpMetadata:file.httpMetadata || {}, customMetadata:file.customMetadata || {}});
      const copy = await target.get(newKey);
      if (!copy || await archiveHash(await copy.arrayBuffer()) !== file.sha256) throw Error('Hersteld document beschadigd');
      replacements.set(file.key,newKey);
    }
    const writes = [db.prepare('PRAGMA defer_foreign_keys = ON')];
    // The real shift/checklist triggers must remain installed. Clear locks first
    // and restore them last, all inside the same atomic batch as their data.
    const locks = source.tables.filter(table => table.name === 'pb_shift_locks');
    const data = source.tables.filter(table => table.name !== 'pb_shift_locks');
    for (const table of [...locks, ...data]) writes.push(db.prepare('DELETE FROM ' + identifier(table.name)));
    for (const table of [...data, ...locks]) {
      const columns = table.columns.map(c => c.name);
      for (const saved of table.rows) {
        const row = {...saved};
        if (table.name === 'pb_document_versions') row.object_key = replacements.get(row.object_key);
        writes.push(db.prepare('INSERT INTO ' + identifier(table.name) + '(' + columns.map(identifier).join(',') + ') VALUES(' + columns.map(() => '?').join(',') + ')').bind(...columns.map(c => Array.isArray(row[c]) ? new Uint8Array(row[c]) : row[c])));
      }
    }
    await db.batch(writes);
  } catch (error) {
    // Never delete pre-existing documents or backup objects on failure.
    for (const key of staged) { try { await target.delete(key); } catch {} }
    throw error;
  }
  return {ok:true, tables:source.tables.length, rows:source.tables.reduce((n,t) => n+t.rows.length,0), documents:staged.length};
}
// Keep at least 14 verified external snapshots. Delete only complete snapshots older
// than 90 days after verifying the newest one; unknown and failed archives survive.
export async function pruneArchives(bucket, newestKey, expectedDigest, now = Date.now()) {
  if (!expectedDigest || (await verifyArchive(bucket, newestKey, expectedDigest)).status !== 'verified') return 0;
  const snapshots = []; let cursor;
  do {
    const page = await bucket.list({prefix:'ploeg-b/',cursor});
    for (const object of page.objects) if (/^ploeg-b\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\.json$/.test(object.key)) snapshots.push(object);
    if (page.truncated && (!page.cursor || page.cursor === cursor)) throw Error('Back-uplijst onvolledig');
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  snapshots.sort((a,b) => b.key.localeCompare(a.key));
  if (snapshots.length <= 14) return 0;
  // Corrupt/legacy objects cannot count towards the protected recovery copies.
  let protectedCount = 0;
  for (const object of snapshots.slice(0,14)) {
    try { if ((await verifyArchive(bucket,object.key)).status === 'verified') protectedCount++; } catch {}
  }
  if (protectedCount < 14) return 0;
  let removed = 0;
  for (const object of snapshots.slice(14)) {
    if (object.key === newestKey || Date.parse(object.key.split('/')[1]+'T23:59:59Z') >= now-90*86400000) continue;
    let verified;
    try { verified = await verifyArchive(bucket,object.key); } catch { continue; }
    if (verified.status !== 'verified') continue;
    // Remove the index first: interruption cannot leave an apparently complete archive.
    await bucket.delete(object.key);
    for (const document of verified.documents) await bucket.delete(document.backupKey);
    removed++;
  }
  return removed;
}
