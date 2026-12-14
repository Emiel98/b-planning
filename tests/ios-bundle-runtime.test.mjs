import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {build} from 'esbuild';

test('Bundled iOS client executes independently on login and standalone pages',async()=>{
 const built=await build({entryPoints:['ios-pwa.js'],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',keepNames:true,define:{'navigator.userAgent':'"Cloudflare-Workers"'}});
 const {addIosSupport}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
 const html=addIosSupport('<html><head></head><body></body></html>');
 const script=html.match(/<script id="pb-ios-client">([\s\S]*?)<\/script>/)[1];
 for(const [iphone,installed] of [[false,false],[true,false],[true,true]]){
  const events=[],badges=[],classes=[],workers=[],guides=[];
  const classList={add:name=>classes.push(name),toggle:()=>{}};
  const context={navigator:{userAgent:iphone?'iPhone':'Desktop',platform:'',maxTouchPoints:0,
   setAppBadge:async n=>badges.push(n),clearAppBadge:async()=>badges.push(0),
   serviceWorker:{register:async url=>{workers.push(url);return {update:async()=>{}};}}},
   matchMedia:()=>({matches:installed}),
   document:{getElementById:()=>({after:guide=>guides.push(guide)}),querySelector:()=>null,createElement:()=>({}),documentElement:{classList},body:{classList},addEventListener:name=>events.push(name)},
   window:{addEventListener:name=>events.push(name),visualViewport:{addEventListener:name=>events.push('viewport:'+name)}},
   fetch:async()=>({ok:true,status:200,redirected:false,json:async()=>({count:3})})};
  context.window.navigator=context.navigator;
  assert.doesNotThrow(()=>vm.runInNewContext(script,context));
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(events.includes('click'));
  assert.equal(guides.length,iphone&&!installed?1:0);
  if(iphone&&!installed)assert.match(guides[0].innerHTML,/Zet op beginscherm/);
  if(installed){
   assert.deepEqual(badges,[3]);assert.deepEqual(workers,['/sw.js']);
   assert.ok(events.includes('visibilitychange'));assert.ok(events.includes('viewport:resize'));
   assert.ok(classes.includes('pb-ios-standalone'));
  }else assert.deepEqual(badges,[]);
 }
});
