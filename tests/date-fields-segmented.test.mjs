import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {installDutchDateFields,DUTCH_DATE_FIELDS} from '../date-fields.js';

function fixture(value='2026-12-07',id='date'){
 const events=[];
 class Element{
  constructor(tag='span'){this.tag=tag;this.nodeType=1;this.children=[];this.dataset={};this.attrs={};this.listeners={};this.className='';this.classList={add:n=>this.className+=' '+n};this.labels=[];this.disabled=false;this.readOnly=false;this.required=false;this.hidden=false;this.min='';this.max='';this.message='';}
  append(...els){for(const el of els){if(el.parent)el.parent.children=el.parent.children.filter(x=>x!==el);el.parent=this;this.children.push(el);}}
  replaceChildren(...els){for(const el of this.children)el.parent=null;this.children=[];this.append(...els);}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  get isConnected(){return !!this.parent;}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatchEvent({type:'close'});}
  before(el){const p=this.parent,i=p.children.indexOf(this);p.children.splice(i,0,el);el.parent=p;}
  setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
  dispatchEvent(e){for(const f of this.listeners[e.type]||[])f(e);if(this===source)events.push(e.type);}
  setCustomValidity(s){this.message=s;}get validationMessage(){return this.message;}get validity(){return {valid:!this.message};}
  reportValidity(){return !this.message;}select(){this.selected=true;}focus(){this.focused=true;}showPicker(){this.picked=true;}
  matches(q){return q==='input[type="date"]'&&this.tag==='input'&&this.type==='date';}
  querySelectorAll(q){return this.children.flatMap(e=>[...(e.matches(q)?[e]:[]),...e.querySelectorAll(q)]);}
 }
 class Input extends Element{constructor(){super('input');this._value='';}get value(){return this._value;}set value(v){this._value=String(v);}}
 const source=new Input();source.id=id;source.type='date';source.value=value;source.name='date';
 const body=new Element('body');body.append(source);const dedicated=id==='pb-personnel-date';const picker=new Element('button');if(dedicated){source.dataset.pbDutchDate='true';picker.id='pb-personnel-calendar';picker.onclick=()=>source.showPicker();body.append(picker);}const document={nodeType:9,body,getElementById:key=>key===picker.id?picker:null,createElement:t=>t==='input'?new Input():new Element(t),querySelectorAll:q=>body.querySelectorAll(q)};
 class Event{constructor(type){this.type=type;}stopPropagation(){}preventDefault(){}}
 vm.runInNewContext('('+installDutchDateFields.toString()+')()', {HTMLInputElement:Input,document,MutationObserver:class{observe(){}},Event,Date,setTimeout});
 if(dedicated)return {source,picker,body,events,Event};
 const wrap=body.children[0],field=wrap.children.find(x=>x.className==='pb-date-segments'),parts=field.children.filter(x=>x.className==='pb-date-part');
 return {source,wrap,field,parts,events,Event,body};
}
test('Dutch segments update original ISO date immediately and reject invalid dates',()=>{
 const {source,parts,events,Event}=fixture();
 assert.deepEqual(parts.map(x=>x.value),['07','12','2026']);
 parts[0].dispatchEvent(new Event('click'));assert.equal(parts[0].selected,true);
 parts[0].value='08';parts[0].dispatchEvent(new Event('input'));
 assert.equal(source.value,'2026-12-08');assert.deepEqual(events,['input','change']);
 parts[0].value='32';parts[0].dispatchEvent(new Event('input'));
 assert.equal(source.value,'2026-12-08');assert.equal(source.validity.valid,false);
 source.value='2024-02-29';assert.deepEqual(parts.map(x=>x.value),['29','02','2024']);
 assert.equal(source.name,'date');
});
test('date arrows, calendar and existing duty navigation remain independent',()=>{
 const {source,wrap,field,Event,body}=fixture('2026-12-31');
 wrap.children.filter(x=>x.className==='pb-date-nav')[1].dispatchEvent(new Event('click'));
 assert.equal(source.value,'2027-01-01');
 field.children.find(x=>x.className==='pb-date-calendar').dispatchEvent(new Event('click'));const dialog=body.children.find(x=>x.tag==='dialog');assert.equal(dialog.open,true);
 const grid=dialog.children.find(x=>x.className==='pb-cal-grid');assert.deepEqual(grid.children.slice(0,7).map(x=>x.textContent),['ma','di','wo','do','vr','za','zo']);
 const day=grid.children.find(x=>x.tag==='button'&&x.textContent==='15');day.dispatchEvent(new Event('click'));assert.equal(source.value,'2027-01-15');assert.equal(dialog.open,false);assert.equal(body.children.includes(dialog),false);
 assert.equal(fixture('2026-12-07','datepick').wrap.children.filter(x=>x.className==='pb-date-nav').length,0);
 assert.match(DUTCH_DATE_FIELDS,/pb-date-segments/);
});

test('forecast filters stack on phones and date controls occupy deliberate rows',async()=>{
 const {readFileSync}=await import('node:fs');
 const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 const h=JSON.parse(worker.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
 assert.ok(h.includes('@media(max-width:760px){.pb-fc .pb-fc-filters{grid-template-columns:minmax(0,1fr)'));
 assert.ok(h.includes('.pb-fc-filters .pb-date-field>.pb-date-segments{grid-column:1/-1;grid-row:1;width:100%}'));
 assert.ok(h.includes('.pb-fc-filters .pb-date-field>.pb-date-today{grid-column:2;grid-row:2;width:100%}'));
 assert.ok(h.includes('.pb-fc-filters select{box-sizing:border-box;height:42px;min-height:42px;'));
 const {wrap}=fixture('2026-12-07','pb-forecast-start');
 assert.deepEqual(wrap.children.map(x=>x.className),['pb-date-nav','pb-date-segments','pb-date-nav','pb-date-today']);
});

test('intelligent planning opens shared Dutch calendar without duplicating date controls',()=>{
 const {source,picker,body,events,Event}=fixture('2026-12-15','pb-personnel-date');
 assert.equal(body.children.length,2);picker.onclick();assert.equal(source.picked,undefined);
 const dialog=body.children.find(x=>x.tag==='dialog');assert.equal(dialog.open,true);
 const grid=dialog.children.find(x=>x.className==='pb-cal-grid');assert.deepEqual(grid.children.slice(0,7).map(x=>x.textContent),['ma','di','wo','do','vr','za','zo']);
 grid.children.find(x=>x.tag==='button'&&x.textContent==='20').dispatchEvent(new Event('click'));
 assert.equal(source.value,'2026-12-20');assert.deepEqual(events,['change']);assert.equal(dialog.open,false);
});
