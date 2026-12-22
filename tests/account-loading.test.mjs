import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8'),h=JSON.parse(s.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
test('Eerste HTML bevat geen vooraf ingevulde medewerker en houdt accountmenu uit beeld',()=>{
 const initial=h.slice(h.indexOf('<body'),h.indexOf('<script>',h.indexOf('<body')));
 assert(initial.includes('class="pb-booting" aria-busy="true"'));
 assert(!initial.includes('>Emiel Verhagen<'));assert(!initial.includes('>EV<'));
 assert(h.includes("let committed;let USER_ROLE=null;"));
 assert(h.includes('body.pb-booting>.shell'));assert(h.includes('body.pb-booting>#pbBottomNav'));
 const start=h.indexOf("pbBootstrapWithRetry().then(data=>");assert(start>0);const boot=h.slice(start);
 assert(h.includes("async function pbBootstrapWithRetry(){for(let i=0;;i++){try{return await api('/api/bootstrap');}catch(e){if(i>=2||(e?.status&&e.status<500))throw e;"),'alleen serverfouten worden kort herhaald');
 assert(boot.indexOf('pbApplyIdentity(')<boot.indexOf('pbBootComplete()'));
 assert(boot.indexOf('render();')<boot.indexOf('pbBootComplete()'));
 assert(boot.includes('.catch(pbBootFailed)'));
});
test('Laadscherm verdwijnt na succes; een fout houdt accountinterface verborgen met een werkende herprobeerknop',()=>{
 const classes=new Set(['pb-booting']);let removed=false,reloaded=false;const events={};const root={innerHTML:'',querySelector:()=>({addEventListener:(type,fn)=>events[type]=fn})};const attrs={};
 const context=vm.createContext({document:{body:{classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},setAttribute:(k,v)=>attrs[k]=v},getElementById:()=>({...root,remove:()=>removed=true})},window:{location:{reload:()=>reloaded=true}}});
 const start=h.indexOf('function pbBootComplete()'),end=h.indexOf('// v14: mobile menu',start);vm.runInContext(h.slice(start,end),context);
 vm.runInContext('pbBootFailed(new Error("geen netwerk"))',context);assert(classes.has('pb-booting'));assert.equal(attrs['aria-busy'],'false');events.click();assert(reloaded);
 vm.runInContext('pbBootComplete()',context);assert(!classes.has('pb-booting'));assert(removed);
});
