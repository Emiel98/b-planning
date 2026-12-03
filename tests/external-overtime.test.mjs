import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const reportSource=readFileSync(new URL('../report-renderer.js',import.meta.url),'utf8');
test('Extern overwerk berekent pauze en nachtdienst los van Ploeg B',()=>{
 const match=source.match(/function pbExternalOvertimeMinutes\(start,end,pause\)\{[\s\S]*?\n\}/);
 assert.ok(match,'berekeningsfunctie aanwezig');
 const fn=vm.runInNewContext(match[0]+'; pbExternalOvertimeMinutes');
 assert.equal(fn('22:00','06:00',30),450);
 assert.equal(fn('06:00','14:30',30),480);
 assert.throws(()=>fn('06:00','14:00',480),/Pauze/);
 assert.throws(()=>fn('08:00','08:00',0),/dienstduur/);
});
test('Extern overwerk gebruikt aparte D1-tabel en beveiligde CRUD-route',()=>{
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_external_overtime'));
 assert.ok(source.includes("path==='/api/external-overtime'||path.startsWith('/api/external-overtime/')"));
 assert.ok(source.includes("permit('extern_overwerk.beheren')"));
 assert.ok(source.includes('net_minutes'));
 assert.ok(source.includes("key:'externalOvertime'"));
 assert.ok(source.includes("val.externalOvertime===undefined?null:val.externalOvertime"));
});

test('Extern overwerkbeheerrechten activeren de beheerroute voor toegekende rollen',()=>{
 assert.ok(source.includes("'backups.beheren','extern_overwerk.beheren'"),'beheerrecht telt mee voor de beheerderssessie');
 assert.ok(source.includes("role!=='admin'||!permit('extern_overwerk.beheren')"),'server controleert beheerrecht bij iedere API-aanvraag');
});
test('Operators zien uitsluitend eigen extern-overwerkregistraties met de aparte kijkbevoegdheid',()=>{
 assert.ok(source.includes('["extern_overwerk.eigen_bekijken","Eigen extern overwerk bekijken"]'));
 assert.ok(source.includes('"operator":["dienst.bekijken","rooster.bekijken","extern_overwerk.eigen_bekijken"]'));
 assert.ok(source.includes("externalOvertime:permit('extern_overwerk.eigen_bekijken')?external.filter(x=>x.person_id===account?.person_id):[]"));
 assert.ok(source.includes("pbMay('extern_overwerk.eigen_bekijken')?[['extern-overwerk','Mijn extern overwerk','clock']]"));
 assert.ok(source.includes("view==='extern-overwerk'&&pbMay('extern_overwerk.eigen_bekijken')"));
 assert.ok(source.includes("USER_ROLE==='viewer'?pbMay('extern_overwerk.eigen_bekijken'):pbMay('extern_overwerk.beheren')"));
});
test('Extern overwerk heeft zelfstandige CSV-, Excel- en PDF-export',()=>{
 assert.ok(source.includes("data-action=\\\"ext-csv\\\""));
 assert.ok(source.includes("data-action=\\\"ext-xlsx\\\""));
 assert.ok(source.includes("data-action=\\\"ext-pdf\\\""));
 assert.ok(source.includes("if(a==='ext-csv')"));
 assert.ok(source.includes("if(a==='ext-xlsx')"));
 assert.ok(source.includes("if(a==='ext-pdf'){pbChoosePrintOrientation('extern-overwerk'"));
 assert.ok(source.includes("if(type==='extern-overwerk')"));
});
test('Extern overwerk is opgenomen in urenrapportage en automatische managementrapporten',()=>{
 assert.ok(source.includes("cols=['attendance','process','overtime','externalOvertime','leave'"));
 assert.ok(source.includes("['Extern overwerk',hours(totals[3])+' u']"));
 assert.ok(source.includes("r.work_date,'Extern overwerk',r.employee_name"));
 assert.ok(reportSource.includes("['Extern overwerk',h(externalOvertime.filter"));
 assert.ok(reportSource.includes('externalOvertime.filter(r=>dates.includes(r.work_date))'),'dag-, cyclus- en maandrapportages volgen exact de gekozen datums');
});
test('Extern overwerk wordt meegenomen in herstelpunten en terugzetdata',()=>{
 assert.ok(source.includes("SELECT * FROM pb_external_overtime ORDER BY work_date,employee_name"));
 assert.ok(source.includes("items.push({key:'externalOvertime',value:JSON.stringify(external),version:1})"));
 assert.ok(source.includes("externalOvertime:[]"));
 assert.ok(source.includes("key:'externalOvertime'"));
});
test('Externe urenberekening ondersteunt korte nachtdiensten en valideert pauzes',()=>{
 const match=source.match(/function pbExternalOvertimeMinutes\(start,end,pause\)\{[\s\S]*?\n\}/);
 assert.ok(match);
 const fn=vm.runInNewContext(match[0]+'; pbExternalOvertimeMinutes');
 assert.equal(fn('23:30','00:15',0),45);
 assert.equal(fn('23:30','00:15',15),30);
 assert.throws(()=>fn('23:30','00:15',45),/Pauze/);
 assert.throws(()=>fn('06:00','06:00',0),/dienstduur/);
});

test('Medewerkerkeuze toont alleen medewerkers die op de gekozen datum in dienst waren',()=>{
 assert.ok(source.includes("p?.id&&p.name&&pbEmployedOn(p,date)"));
 assert.ok(source.includes("pbExternalOvertimePeopleOptions(today())"));
 assert.ok(source.includes("if(e.target.id==='ext-date')pbRefreshExternalPeople()"));
 assert.ok(source.includes("pbRefreshExternalPeople(r.person_id);document.getElementById('ext-person').value=r.person_id"));
 assert.ok(source.includes("const person=document.getElementById('ext-person').value;const payload={personId:person"));
});
test('Server weigert een medewerker die op de gekozen datum niet actief was',()=>{
 const route=source.slice(source.indexOf('async function pbExternalOvertimeRoute'),source.indexOf('async function pbYearData'));
 assert.ok(route.includes("if(!pbStaffOn(person,date))return {error:'Deze medewerker was op de gekozen datum niet actief.'};"));
});
