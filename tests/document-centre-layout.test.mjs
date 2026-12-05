import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.split('\n').find(l=>l.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
const fn=html.slice(html.indexOf('function pbRenderDocuments('),html.indexOf('function pbDocumentDialog('));
function fixture(manage=true,documents=[],canDelete=false){
 const nodes=new Map();
 const host={classList:{add(x){host.className=x;}},innerHTML:'',querySelector(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',querySelector(){return null;}});return nodes.get(s);},querySelectorAll(){return [];}};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const context=vm.createContext({host,data:{storage:true,manage,canDelete,canConfirm:false,categories:['Werkinstructies',"SOP's",'Ploegdocumenten','Formulieren','Overig'],documents},pbDocFilter:'',pbDocCategory:'',pbDocShowArchive:false,esc,icon:()=>'',pbCentreDate:()=>'',pbDocumentDialog(){}});
 vm.runInContext(fn+';pbRenderDocuments(host,data);',context);
 return {host,nodes,context};
}
test('Document centre has compact, scoped categories and aligned archive filter',()=>{
 const {host,nodes}=fixture();
 assert.equal(host.className,'pb-doc-centre');
 assert.equal((host.innerHTML.match(/data-doc-category=/g)||[]).length,5);
 assert.match(host.innerHTML,/aria-pressed="false"/);
 assert.match(host.innerHTML,/class="pb-doc-archive"/);
 assert.match(host.innerHTML,/id="pb-doc-upload"/);
 assert.match(nodes.get('#pb-doc-results').innerHTML,/Nog geen documenten/);
 assert.match(html,/\.pb-doc-centre \.pb-doc-category:last-child:nth-child\(odd\)/);
});
test('Search updates results without rebuilding search input; operators have no management controls',()=>{
 const {host,nodes}=fixture(false,[{id:'a',title:'Instructie A',category:'Werkinstructies',filename:'a.pdf',size:50,version:1,version_id:'b',archived:false,required:false,versions:[]}]);
 const original=host.innerHTML, field=nodes.get('#pb-doc-search');
 assert.match(nodes.get('#pb-doc-results').innerHTML,/Instructie A/);
 assert.doesNotMatch(original,/id="pb-doc-upload"|id="pb-doc-archived"/);
 field.oninput({target:{value:'bestaat niet'}});
 assert.equal(host.innerHTML,original);
 assert.match(nodes.get('#pb-doc-results').innerHTML,/Geen documenten gevonden/);
 assert.equal(nodes.get('#pb-doc-count').textContent,'0 documenten gevonden');
});

test('Upload dialog has scoped checkbox alignment, file picker and sticky actions',()=>{
 const source=html.slice(html.indexOf('function pbDocumentDialog('),html.indexOf('async function renderReleaseHistory'));
 const dialog={innerHTML:'',setAttribute(){},addEventListener(){},showModal(){},querySelector(){return {};},close(){}};
 const context=vm.createContext({document:{createElement:()=>dialog,body:{appendChild(){}}},esc:s=>String(s??''),pbMay:()=>true,data:{categories:['Werkinstructies'],roles:['supervisor','second','operator']}});
 vm.runInContext(source+';pbDocumentDialog(data);',context);
 assert.equal(dialog.className,'pq-dialog pb-doc-dialog');
 assert.equal((dialog.innerHTML.match(/class="pb-doc-checkrow"/g)||[]).length,5);
 assert.match(dialog.innerHTML,/name="file" accept="\.pdf,\.docx,\.xlsx" required/);
 assert.match(dialog.innerHTML,/name="required" value="1"/);
 assert.match(dialog.innerHTML,/name="notify" value="1"/);
 assert.match(dialog.innerHTML,/class="pb-doc-footer"/);
 assert.match(html,/label\.pb-doc-checkrow\{display:flex!important/);
});

test('Only owner sees permanent delete on active and archived documents; supervisor sees archive',()=>{
 const d={id:'a',title:'Handboek',category:'Overig',filename:'a.pdf',size:50,version:1,version_id:'b',archived:false,required:false,versions:[]};
 const markup=(manage,canDelete,doc=d)=>fixture(manage,[doc],canDelete).nodes.get('#pb-doc-results').innerHTML;
 assert.match(markup(true,true),/data-doc-delete="a"/);
 assert.doesNotMatch(markup(true,true),/data-doc-archive=/);
 assert.match(markup(true,false),/data-doc-archive="a"/);
 assert.doesNotMatch(markup(true,false),/data-doc-delete=/);
 assert.doesNotMatch(markup(false,false),/data-doc-delete=|data-doc-archive=/);
 const f=fixture(true,[{...d,archived:true}],true);
 f.nodes.get('#pb-doc-archived').onchange({target:{checked:true}});
 assert.match(f.nodes.get('#pb-doc-results').innerHTML,/data-doc-delete="a"/);
});
