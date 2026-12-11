// Quadro ferie dipendenti per anno: ogni anno riparte da zero, lo storico resta.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('assets/js/app.js','utf8'),html=readFileSync('index.html','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
{const m=api.match(/EXPECTED_BACKEND_BUILD='[^']*-v(\d+)'/);assert.ok(m&&Number(m[1])>=42,'frontend allineato a un backend con il quadro per anno (V42 o successivo)');}
assert.ok(/request\('createHolidayEmployee',\{year:holidayPlanningYear\(\)/.test(app),'il nuovo dipendente nasce nell anno selezionato');
assert.ok(/request\('saveHolidayEmployeeOrder',\{year:holidayPlanningYear\(\)/.test(app),'l ordine dei dipendenti e salvato per anno');
assert.ok(/copyHolidayEmployeesFromPreviousYear:\['holiday','audit'\]/.test(api),'la copia invalida la cache planning');
assert.ok(/id="holidaySummaryYear"/.test(html),'il titolo del quadro mostra l anno');
assert.ok(/ripartire da zero|riparte da zero/.test(html),'spiegazione del reset annuale nel quadro');
// Stato vuoto: render isolato
const start=app.indexOf('function holidayPlanningYear()'),end=app.indexOf('\n const head=',start);
assert.ok(start>0&&end>start,'renderHolidaySummary trovato');
const src=app.slice(start,end)+'\n}';
const el={};const $=s=>s==='#holidayEmployeeSummary'?el.host:s==='#holidaySummaryYear'?el.year:s==='#copyHolidayEmployeesBtn'?(el.host.innerHTML.includes('copyHolidayEmployeesBtn')?el.btn:null):s==='#holidayYear'?{value:'2027'}:null;
const run=(cache,user)=>{el.host={innerHTML:''};el.year={textContent:''};el.btn={};const f=new Function('$','holidayPlanningCache','currentUser','copyHolidayEmployeesFromPreviousYear',src+';renderHolidaySummary();');f($,cache,user,()=>{});return el};
let r=run({year:2027,employees:[],previous_year_employees:3,read_only:false},{role:'STORE'});
assert.ok(r.host.innerHTML.includes('Quadro ferie 2027 vuoto')&&r.host.innerHTML.includes('COPIA DIPENDENTI DAL 2026'),'negozio: 2027 vuoto con copia dal 2026');
assert.equal(r.year.textContent,' 2027');assert.equal(typeof r.btn.onclick,'function','pulsante copia collegato');
r=run({year:2027,employees:[],previous_year_employees:0,read_only:false},{role:'STORE'});
assert.ok(!r.host.innerHTML.includes('COPIA DIPENDENTI'),'nessuna copia se l anno prima e vuoto');
r=run({year:2027,employees:[],previous_year_employees:3,read_only:true},{role:'ADMIN'});
assert.ok(r.host.innerHTML.includes('nel 2027')&&!r.host.innerHTML.includes('COPIA'),'DM: sola lettura senza copia');
console.log('PASS: Quadro ferie dipendenti per anno (reset annuale, storico, copia dal precedente)');
