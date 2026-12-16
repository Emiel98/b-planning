// Kwaliteitsbewaking (P7.23 M): iedere route uit worker.js wordt automatisch meegenomen.
// 1. Anoniem: alleen een vaste lijst publieke routes mag 200 geven; de rest weigert of verwijst door.
// 2. Ongeldige invoer (kapotte JSON / formulierbody) als hoofdbeheerder: nooit een 500.
import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {scanRoutes} from '../scripts/api-doc.mjs';

const PUBLIC=new Set(['GET /.well-known/assetlinks.json','GET /activate','POST /activate','GET /api/health','GET /app-icon-192.png','GET /app-icon-512.png','GET /app-icon-maskable-512.png','GET /device/activate','POST /device/activate','GET /login','POST /login','GET /manifest.webmanifest','GET /sw.js']);
// Publiek bereikbaar maar zonder gegevens: weigeren zelf op inhoud (geen sessie nodig voor het protocol).
const PUBLIC_REJECTING=new Set(['POST /api/native-push/claim','POST /api/native-push/refresh','POST /api/push/receipt']);
// Routes die als eigenaar bewust een externe dienst of zware PDF-rendering aanroepen; die horen niet in een snelle test.
// /backups/create maakt een herstelpunt in R2; de lokale testomgeving heeft geen R2 (gedekt door de back-uptests met R2-nabootsing).
const SKIP_OWNER=new Set(['/logout','/api/personnel-forecast/print','/api/personnel-planning/print','/backups/create']);
// Android-push zonder Firebase-configuratie antwoordt bewust 503 (niet geconfigureerd).
const NOT_CONFIGURED=new Set(['/api/native-push/claim','/api/native-push/refresh']);
const routes=()=>scanRoutes('worker.js').filter(r=>r.kind==='exact').map(r=>r.path);

test('anonieme aanvragen krijgen geen toegang buiten de publieke lijst',async()=>{
 const a=await app();const leaks=[];
 try{for(const p of routes())for(const method of ['GET','POST']){
  const r=await a.request(p,{method});const key=method+' '+p;
  if(r.status>=500&&!PUBLIC_REJECTING.has(key))leaks.push(key+' → '+r.status);
  if(r.status===200&&!PUBLIC.has(key))leaks.push(key+' → 200 zonder sessie');
 }}finally{await a.close();}
 assert.deepEqual(leaks,[],'Nieuwe publieke route? Voeg hem bewust toe aan PUBLIC in deze test.');
});

test('kapotte invoer geeft nooit een serverfout',async()=>{
 const a=await app();const errors=[];
 try{for(const p of routes()){if(SKIP_OWNER.has(p))continue;
  for(const [type,raw] of [['application/json','{kapot'],['application/x-www-form-urlencoded','%%%'],['multipart/form-data; boundary=x','--y']]){
   const r=await a.request(p,{method:'POST',cookie:a.cookies.owner,headers:{'Content-Type':type},raw});
   if(r.status>=500&&!(r.status===503&&NOT_CONFIGURED.has(p)))errors.push(p+' ('+type.split(';')[0]+') → '+r.status);
  }
 }}finally{await a.close();}
 assert.deepEqual(errors,[]);
});
