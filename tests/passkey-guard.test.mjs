import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

// P7.5 Biometrie: de passkey-routes (vingerafdruk/gezichtsherkenning via WebAuthn) zijn alleen bruikbaar met een
// gekoppeld apparaat, de eigen sessie en de eigen pincode; een uitdaging is eenmalig en aan het soort verzoek gebonden.
// De WebAuthn-handtekening zelf wordt door @simplewebauthn/server gecontroleerd en valt buiten deze test.
test('Passkeys vereisen apparaat, eigen sessie en pincode; uitdagingen zijn eenmalig en worden beperkt',async()=>{
 const a=await app();
 try{
  const device='pb_device='+a.devices.supervisor,both=a.cookies.supervisor+'; '+device;
  const post=(action,cookie,json={},headers={})=>a.request('/passkey/'+action,{method:'POST',cookie,json,headers});
  assert.equal((await a.request('/passkey/login-options')).status,403,'GET is geen geldig verzoek');
  assert.equal((await post('login-options','')).status,403,'zonder gekoppeld apparaat');
  assert.equal((await post('login-options',device,{},{Origin:'https://evil.example'})).status,403,'andere herkomst');
  const none=await post('login-options',device);assert.equal(none.status,400);assert.match((await none.json()).error,/Geen passkey/);
  assert.equal((await post('register-options',device,{pin:'111110'})).status,403,'registreren zonder eigen sessie');
  assert.equal((await post('register-options',a.cookies.second+'; '+device,{pin:'111110'})).status,403,'sessie van een ander account');
  const ok=await post('register-options',both,{pin:'111110'});assert.equal(ok.status,200,await ok.clone().text());
  const {ticket}=await ok.json();assert.ok(ticket);
  assert.equal((await post('login-verify',device,{ticket,credential:{}})).status,400,'registratie-uitdaging is niet bruikbaar om in te loggen');
  const used=await post('register-verify',both,{ticket,credential:{id:'x'}});assert.equal(used.status,400,'ongeldige registratie');
  const again=await post('register-verify',both,{ticket,credential:{id:'x'}});assert.equal(again.status,400);assert.match((await again.json()).error,/verlopen|gebruikt/,'uitdaging is eenmalig');
  assert.equal(await a.DB.prepare('SELECT COUNT(*) AS n FROM pb_passkeys').first().then(r=>r.n),0,'niets geregistreerd');
  for(let i=0;i<8;i++)assert.equal((await post('register-options',both,{pin:'000000'})).status,403,'verkeerde pincode');
  assert.equal((await post('register-options',both,{pin:'111110'})).status,429,'na 8 fouten tijdelijk geblokkeerd, ook met de juiste pincode');
 }finally{await a.close();}
});
