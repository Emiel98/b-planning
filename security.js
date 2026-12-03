// Optional TOTP second factor. Secrets are encrypted; recovery codes are one-use hashes.
const encoder=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(bytes){let bits=0,value=0,out='';for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5;}}if(bits)out+=alphabet[(value<<(5-bits))&31];return out;}
export function decode32(text){let bits=0,value=0,out=[];for(const c of text.replace(/=+$/,'').toUpperCase()){const n=alphabet.indexOf(c);if(n<0)throw Error('Ongeldige sleutel');value=(value<<5)|n;bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}return new Uint8Array(out);}
export async function totp(secret,time=Date.now(),digits=6){
 const counter=BigInt(Math.floor(time/30000)),message=new Uint8Array(8);new DataView(message.buffer).setBigUint64(0,counter);
 const key=await crypto.subtle.importKey('raw',decode32(secret),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,message)),offset=bytes[bytes.length-1]&15;
 const value=new DataView(bytes.buffer).getUint32(offset)&0x7fffffff;return String(value%10**digits).padStart(digits,'0');
}
export async function totpStep(secret,code,time=Date.now(),after=-1){
 if(!/^\d{6}$/.test(code))return null;
 const step=Math.floor(time/30000);for(const n of [step,step-1,step+1])if(n>after&&await totp(secret,n*30000)===code)return n;return null;
}
async function encryptionKey(env){const digest=await crypto.subtle.digest('SHA-256',encoder.encode('PloegB MFA v1:'+env.SESSION_SECRET));return crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);}
export async function encryptSecret(env,subject,secret){const iv=crypto.getRandomValues(new Uint8Array(12));const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(subject)},await encryptionKey(env),encoder.encode(secret));return b64(iv)+'.'+b64(new Uint8Array(bytes));}
export async function decryptSecret(env,subject,value){const [iv,data]=value.split('.');const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:encoder.encode(subject)},await encryptionKey(env),unb64(data));return new TextDecoder().decode(bytes);}
export async function recoveryHash(env,subject,code){const key=await crypto.subtle.importKey('raw',encoder.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('mfa-recovery:'+subject+':'+code))));}
export function newRecoveryCodes(){return Array.from({length:10},()=>b64(crypto.getRandomValues(new Uint8Array(15))));}
export const mfaSubject=userId=>userId||'owner';
export const newTotpSecret=()=>base32(crypto.getRandomValues(new Uint8Array(20)));
export async function reserveAttempt(db,key,limit=8,now=Date.now()){
 const result=await db.prepare('INSERT INTO auth_attempts(ip,count,since) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET count=CASE WHEN since<=? THEN 1 ELSE count+1 END,since=CASE WHEN since<=? THEN excluded.since ELSE since END WHERE since<=? OR count<?').bind(key,now,now-900000,now-900000,now-900000,limit).run();return !!result.meta?.changes;
}
export async function verifyMfa(db,env,subject,code,now=Date.now()){
 const row=await db.prepare('SELECT * FROM pb_mfa WHERE subject=? AND enabled=1').bind(subject).first();if(!row)return false;
 const secret=await decryptSecret(env,subject,row.secret),step=await totpStep(secret,String(code),now,Number(row.last_step));
 if(step!==null){const result=await db.prepare('UPDATE pb_mfa SET last_step=? WHERE subject=? AND enabled=1 AND secret=? AND last_step<?').bind(step,subject,row.secret,step).run();return !!result.meta?.changes;}
 if(!/^[A-Za-z0-9_-]{20}$/.test(String(code)))return false;
 const hash=await recoveryHash(env,subject,code);const result=await db.prepare('DELETE FROM pb_mfa_recovery WHERE subject=? AND hash=?').bind(subject,hash).run();return !!result.meta?.changes;
}
export async function mfaChallenge(db,userId,role,deviceId){
 const subject=mfaSubject(userId),configured=await db.prepare('SELECT subject FROM pb_mfa WHERE subject=? AND enabled=1').bind(subject).first();if(!configured)return null;
 const ticket=b64(crypto.getRandomValues(new Uint8Array(32)));await db.batch([db.prepare('DELETE FROM pb_mfa_challenges WHERE expires<=?').bind(Date.now()),db.prepare('INSERT INTO pb_mfa_challenges(ticket,subject,user_id,role,device_id,expires) VALUES(?,?,?,?,?,?)').bind(ticket,subject,userId,role,deviceId,Date.now()+300000)]);return ticket;
}
