import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
function setup(){
 const panels={}, calls=[];
 const ctx=vm.createContext({pbFlushPending:async()=>!ctx.dirty,state:{},PB_MANAGEMENT_PATHS:{},icon:()=>'',esc:x=>String(x),USER_ROLE:'admin',pbCanOpen:()=>true,busy:false,document:{getElementById:id=>panels[id]??={hidden:true}},window:{scrollTo(){}},dirty:false,override:true,selectedShift:2,view:'dienst',confirm:()=>false,discardChanges:()=>calls.push('discard'),saved(){},pbCloseSidebar:()=>calls.push('close'),render:()=>calls.push('render')});
 const nav=html.slice(html.indexOf('const nav='),html.indexOf('const names='));
 const grouped=html.slice(html.indexOf('const pbNavGroups='),html.indexOf('function render(){',html.indexOf('const pbNavGroups=')));
 const navigate=html.slice(html.indexOf('async function navigate(v)'),html.indexOf('async function openDate(d)'));
 const click=html.slice(html.indexOf("const go=e.target.closest('[data-go]')"),html.indexOf('const vd='));
 vm.runInContext('const PB_MANAGEMENT_PATHS={};'+nav+grouped+navigate+';globalThis.click=async()=>{'+click+'};',ctx);
 return {ctx,panels,calls,run:code=>vm.runInContext(code,ctx)};
}
test('Admin groepen openen, onthouden en markeren actieve pagina',async()=>{
 const {ctx,run,panels,calls}=setup();
 assert.match(run("pbAdminNavigation('controle')"),/data-nav-group="planning" aria-expanded="true"/);
 const btn={dataset:{navGroup:'medewerkers'},setAttribute(k,v){this[k]=v;}};
 ctx.e={target:{closest:s=>s==='[data-nav-group]'?btn:null}};
 await run('click()');assert.equal(btn['aria-expanded'],'true');assert.equal(panels['pb-nav-medewerkers'].hidden,false);assert.deepEqual(calls,[]);
 assert.match(run("pbAdminNavigation('uren')"),/data-nav-group="medewerkers" aria-expanded="true"/);
 assert.match(run("pbAdminNavigation('uren')"),/data-go="uren" class="active" aria-current="page"/);
 assert.match(run("pbAdminNavigation('uren')"),/id="pb-nav-beheer"[^>]*>[\s\S]*?data-go="notifications"/);
 ctx.state.menuOrder={groups:['overzichten','planning','medewerkers','werkzaamheden','beheer'],items:{planning:['controle','vakantie','rooster','checklists']}};
 const ordered=run("pbAdminNavigation('controle')");
 assert.ok(ordered.indexOf('data-nav-group="overzichten"')<ordered.indexOf('data-nav-group="planning"'));
 assert.ok(ordered.indexOf('data-go="controle"')<ordered.indexOf('data-go="rooster"'));
 assert.match(ordered,/data-go="controle" class="active" aria-current="page"/);
 assert.equal(panels['pb-nav-medewerkers'].hidden,false);
});
test('Snelknoppen delen klikroute en beschermen invoer; Mijn dienst herstelt live dienst',async()=>{
 const {ctx,run,calls}=setup();
 for(const key of ['rooster','controle','vakantie']){
 assert.ok(run('pbShiftQuickLinks()').includes('data-go="'+key+'"'));
 ctx.e={target:{closest:s=>s==='[data-go]'?{dataset:{go:key}}:null}};
 ctx.dirty=true;await run('click()');assert.equal(calls.length,0);
 ctx.dirty=false;await run('click()');assert.equal(ctx.view,key);
 calls.length=0;
 }
 ctx.e={target:{closest:s=>s==='[data-go]'?{dataset:{go:'dienst'}}:null}};
 await run('click()');assert.equal(ctx.override,false);assert.equal(ctx.selectedShift,null);assert.deepEqual(calls,['close','render']);
});

test('Documentencentrum en versiegeschiedenis staan uitsluitend in hun eigen groepen',()=>{
 const {ctx,run}=setup();
 for(const [key,group] of [['documentencentrum','overzichten'],['versiegeschiedenis','beheer']]){
  const output=run("pbAdminNavigation('"+key+"')");
  const panel=output.split('id="pb-nav-'+group+'"')[1].split('</div>')[0];
  assert.ok(panel.includes('data-go="'+key+'" class="active" aria-current="page"'));
  assert.equal(output.split('data-go="'+key+'"').length,2);
  assert.ok(output.includes('data-nav-group="'+group+'" aria-expanded="true"'));
 }
 ctx.pbCanOpen=key=>key!=='documentencentrum';
 assert.doesNotMatch(run("pbAdminNavigation('dienst')"),/data-go="documentencentrum"/);
});

test('Desktop icon rail opens the permitted submenu and closes without changing navigation',()=>{
 const attributes={},style={},focus=[];
 const group={dataset:{navGroup:'planning'},isConnected:true,title:'Planning',textContent:'Planning',querySelector:()=>({textContent:'Planning'}),setAttribute(k,v){attributes[k]=v},getAttribute:k=>attributes[k],getBoundingClientRect:()=>({top:100}),focus:()=>focus.push('group')};
 const panel={hidden:false,innerHTML:'<button data-go="rooster">Rooster</button>'};
 const label={},items={},toggle={setAttribute(){},querySelector:()=>({}),addEventListener(){}};
 const flyout={hidden:true,offsetHeight:120,style:{setProperty(k,v){style[k]=v}},querySelector:()=>({focus:()=>focus.push('item')})};
 const body={classList:{contains:()=>true,toggle(){return true}}};
 const nodes={nav:{querySelectorAll:()=>[group]},pbSidebarCompact:toggle,pbCompactFlyout:flyout,pbCompactFlyoutLabel:label,pbCompactFlyoutItems:items,'pb-nav-planning':panel};
 const ctx=vm.createContext({document:{body,getElementById:id=>nodes[id],addEventListener(){}},window:{matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(){},innerHeight:800,innerWidth:1280},localStorage:{getItem:()=> '1'},MutationObserver:class{observe(){}}});
 const js=html.slice(html.indexOf('const pbRailMedia='),html.indexOf('// End desktop navigation rail.'));
 vm.runInContext(js,ctx);
 assert.equal(attributes['aria-expanded'],'false');
 vm.runInContext('pbRailOpen(pbRailNav.querySelectorAll()[0])',ctx);
 assert.equal(flyout.hidden,false);assert.equal(items.innerHTML,panel.innerHTML);assert.equal(label.textContent,'Planning');assert.equal(attributes['aria-expanded'],'true');assert.equal(style['--pb-flyout-top'],'100px');
 assert.equal(style['--pb-flyout-max'],'784px');
 vm.runInContext('pbRailClose(true)',ctx);
 assert.equal(flyout.hidden,true);assert.equal(attributes['aria-expanded'],'false');assert.deepEqual(focus,['item','group']);
 nodes['pb-test-banner']={getBoundingClientRect:()=>({bottom:48})};flyout.offsetHeight=736;
 vm.runInContext('pbRailOpen(pbRailNav.querySelectorAll()[0])',ctx);
 assert.equal(style['--pb-flyout-top'],'56px');assert.equal(style['--pb-flyout-max'],'736px');assert.equal(flyout.scrollTop,0);
 vm.runInContext('pbRailClose()',ctx);
 const fallback=vm.createContext({document:{body,getElementById:id=>nodes[id],addEventListener(){}},window:{innerWidth:1280,innerHeight:800,addEventListener(){}},localStorage:{getItem:()=> '1'},MutationObserver:class{observe(){}}});
 vm.runInContext(js,fallback);assert.equal(vm.runInContext('pbRailActive()',fallback),true);fallback.window.innerWidth=500;assert.equal(vm.runInContext('pbRailActive()',fallback),false);
 assert.match(html,/@media\(min-width:761px\)\{[\s\S]*?body\.pb-sidebar-compact \.sidebar\{width:76px/);
});

test('Desktop toggle uses only an icon and retains an accessible label',()=>{const markup=html.match(/<button[^>]*id="pbSidebarCompact"[^>]*>[\s\S]*?<\/button>/)[0];assert.match(markup,/aria-label="Menu inklappen"/);assert.match(markup,/<svg/);assert.doesNotMatch(markup,/<span>/);});
