// Native Android FCM transport. Enabled only with explicit server-side configuration.
export function nativePushConfigured(env){
 return Boolean(env.PB_FCM_PROJECT_ID&&env.PB_FCM_CLIENT_EMAIL&&env.PB_FCM_PRIVATE_KEY);
}
const encoder=new TextEncoder();
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=()=>b64url(crypto.getRandomValues(new Uint8Array(32)));
const validSecret=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const validToken=s=>typeof s==='string'&&s.length>=20&&s.length<=4096&&/^[A-Za-z0-9:_-]+$/.test(s);
const hash=async s=>b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))));
export async function nativePushSchema(db){
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS pb_native_push (device_id TEXT PRIMARY KEY,user_id TEXT NOT NULL,token TEXT UNIQUE,credential_hash TEXT UNIQUE,pair_hash TEXT UNIQUE,pair_until INTEGER,updated_at INTEGER NOT NULL)'),
 db.prepare('CREATE INDEX IF NOT EXISTS pb_native_push_user ON pb_native_push(user_id)')]);
}
const active='EXISTS(SELECT 1 FROM pb_devices d JOIN user_accounts a ON a.id=d.user_id AND a.active=1 WHERE d.id=pb_native_push.device_id AND d.user_id=pb_native_push.user_id AND d.revoked_at IS NULL)';
export async function nativePushPair(db,identity){
 const code=random(),now=Date.now();
 await db.prepare('INSERT INTO pb_native_push(device_id,user_id,pair_hash,pair_until,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(device_id) DO UPDATE SET pair_hash=excluded.pair_hash,pair_until=excluded.pair_until WHERE user_id=excluded.user_id').bind(identity.deviceId,identity.userId,await hash(code),now+300000,now).run();
 return {code,expiresIn:300};
}
export async function nativePushClaim(db,body){
 if(!validSecret(body?.code)||!validSecret(body?.credential)||!validToken(body?.token))return {status:400,error:'Ongeldige Android-registratie.'};
 const now=Date.now();
 try{
 const result=await db.prepare('UPDATE pb_native_push SET token=?,credential_hash=?,pair_hash=NULL,pair_until=NULL,updated_at=? WHERE pair_hash=? AND pair_until>? AND '+active).bind(body.token,await hash(body.credential),now,await hash(body.code),now).run();
 return result.meta.changes?{status:200,ok:true}:{status:403,error:'Koppelcode verlopen of ongeldig.'};
 }catch{return {status:409,error:'Android-registratie niet beschikbaar; maak een nieuwe koppelcode.'};}
}
export async function nativePushRefresh(db,body){
 if(!validSecret(body?.credential)||!validToken(body?.token))return {status:400,error:'Ongeldige Android-registratie.'};
 try{
 const result=await db.prepare('UPDATE pb_native_push SET token=?,updated_at=? WHERE credential_hash=? AND '+active).bind(body.token,Date.now(),await hash(body.credential)).run();
 return result.meta.changes?{status:200,ok:true}:{status:403,error:'Apparaat niet gekoppeld of ingetrokken.'};
 }catch{return {status:409,error:'Android-registratie niet beschikbaar.'};}
}
export async function nativePushStatus(db,identity){
 const row=await db.prepare('SELECT token FROM pb_native_push WHERE device_id=? AND user_id=? AND '+active).bind(identity.deviceId,identity.userId).first();
 return Boolean(row?.token);
}
export async function nativePushRemove(db,identity){
 await db.prepare('DELETE FROM pb_native_push WHERE device_id=? AND user_id=?').bind(identity.deviceId,identity.userId).run();
}
let cached=null;
async function accessToken(env){
 const project=String(env.PB_FCM_PROJECT_ID),email=String(env.PB_FCM_CLIENT_EMAIL),now=Math.floor(Date.now()/1000);
 if(cached?.project===project&&cached?.email===email&&cached.until>now+60)return cached.token;
 const pem=String(env.PB_FCM_PRIVATE_KEY).replace(/\\n/g,'\n').replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
 const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const part=o=>b64url(encoder.encode(JSON.stringify(o)));
 const assertion=part({alg:'RS256',typ:'JWT'})+'.'+part({iss:email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const jwt=assertion+'.'+b64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,encoder.encode(assertion))));
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('FCM OAuth failed');
 const data=await response.json();if(!data.access_token)throw Error('FCM token missing');
 cached={project,email,token:data.access_token,until:now+Math.min(Number(data.expires_in)||300,3600)};
 return cached.token;
}
export async function nativePushSend(db,env,userId,deviceId,title,body,receiptHash){
 const result={registered:0,sent:0,expired:0,failed:0,deliveryIds:[]};
 if(!nativePushConfigured(env))return result;
 const sql='SELECT device_id,token FROM pb_native_push WHERE user_id=? AND token IS NOT NULL AND '+active+(deviceId?' AND device_id=?':'')+' LIMIT 15';
 const query=db.prepare(sql);const rows=(await (deviceId?query.bind(userId,deviceId):query.bind(userId)).all()).results;
 result.registered=rows.length;
 for(const row of rows){
 const id=crypto.randomUUID(),receipt=random();
 try{
 await db.prepare('INSERT INTO pb_push_deliveries(id,user_id,device_id,token_hash,created_at,status) VALUES(?,?,?,?,?,?)').bind(id,userId,row.device_id,await receiptHash(receipt),Date.now(),'created').run();result.deliveryIds.push(id);
 // Send a generic notification: no confidential staff information on lock screens.
 const response=await fetch('https://fcm.googleapis.com/v1/projects/'+encodeURIComponent(env.PB_FCM_PROJECT_ID)+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+await accessToken(env),'Content-Type':'application/json'},body:JSON.stringify({message:{token:row.token,data:{id,receipt,title:'Ploeg B Planning',body:'Je hebt een nieuwe melding.',url:'/notifications'},android:{priority:'HIGH',ttl:'3600s'}}}),signal:AbortSignal.timeout(15000)});
 if(response.ok){result.sent++;await db.prepare("UPDATE pb_push_deliveries SET status='accepted',provider_accepted_at=? WHERE id=?").bind(Date.now(),id).run();}
 else {const error=await response.json().catch(()=>({}));const expired=error.error?.details?.some(d=>d.errorCode==='UNREGISTERED');if(expired){result.expired++;await db.prepare('UPDATE pb_native_push SET token=NULL WHERE device_id=? AND token=?').bind(row.device_id,row.token).run();}else result.failed++;await db.prepare('UPDATE pb_push_deliveries SET status=? WHERE id=?').bind(expired?'expired':'failed',id).run();}
 }catch{result.failed++;await db.prepare("UPDATE pb_push_deliveries SET status='failed' WHERE id=? AND provider_accepted_at IS NULL").bind(id).run().catch(()=>{});}
 }
 return result;
}
