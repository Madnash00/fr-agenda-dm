import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('assets/js/app.js','utf8');
const a=source.indexOf('const AP_YTD_DEF=');
const b=source.indexOf('/* Adatta un solo step',a);
assert.ok(a>=0&&b>a,'YTD module bounds changed');
const valueSet={sales:'150.000,00',salesD:'−10,5%',visD:'−8,9%',cr:'11.2%',crD:'−3,2%',upt:'1.75',uptD:'2,1%',asp:'59.50',aspD:'1,2%',atv:'104,13',atvD:'3,3%',ms:'25.000,00',msD:'1,1%'};
const nodes={};
for(const prefix of ['apy-','app-'])for(const [key,value] of Object.entries(valueSet))nodes[prefix+key]={value};
const context={document:{getElementById:id=>nodes[id]||null},esc:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;'),Number,String,Math,Array,Object,JSON,RegExp,Intl,console};
vm.createContext(context);
vm.runInContext(source.slice(a,b)+';this.api={apYtdParse,apYtdRead,apYtdCalculate,apYtdValidation};',context);
const {apYtdParse,apYtdRead,apYtdCalculate,apYtdValidation}=context.api;
assert.equal(apYtdParse('1.75','upt'),1.75,'UPT decimal with point');
assert.equal(apYtdParse('1,75','upt'),1.75,'UPT decimal with comma');
assert.equal(apYtdParse('1.500','sales'),1500,'Sales thousands with point');
assert.equal(apYtdParse('−8,9%','visD'),-8.9,'Unicode minus from copied report');
assert.equal(apYtdParse('€ 1.234,50','sales'),1234.5,'Localized money');
assert.equal(apYtdParse('—','cr'),Number.NaN,'Unfilled placeholder must be invalid');
/* 29/12/2026: i campi non si digitano piu', ma gli stessi 13 valori (ora da Snowflake)
   alimentano STEP 04, PDF e i piani compilati a mano in precedenza. */
for(const prefix of ['apy-','app-'])assert.ok(apYtdCalculate(apYtdRead(prefix)),'Calculation invalid for '+prefix);
nodes['apy-upt'].value='';
assert.equal(apYtdCalculate(apYtdRead('apy-')),null,'Missing UPT: no invented result');
assert.match(apYtdValidation(apYtdRead('apy-')),/UPT AC/,'Error must identify specific missing KPI');
nodes['apy-upt'].value='1,75';
assert.ok(apYtdCalculate(apYtdRead('apy-')));
nodes['apy-cr'].value='125';
assert.match(apYtdValidation(apYtdRead('apy-')),/CR AC/,'Invalid CR must be rejected');
console.log('PASS: Action Plan YTD, localized values and KPI validation');
