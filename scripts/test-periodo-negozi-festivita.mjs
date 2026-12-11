// Periodo negozi: festivita' in verde chiarissimo con pop-up del nome al passaggio del mouse.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('assets/js/app.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
const fn=app.slice(app.indexOf('function renderHolidayPeriodCalendar('),app.indexOf('\n}',app.indexOf('function renderHolidayPeriodCalendar('))+2);
assert.ok(/festa=itHolidayName\(new Date\(year,index,d\)\)/.test(fn),'ogni giorno del calendario controlla le festivita nazionali');
assert.ok(/\$\{festa\?'it-holiday':''\}/.test(fn)&&/data-it-holiday="\$\{esc\(festa\)\}"/.test(fn),'la festivita e marcata e porta il nome');
assert.ok(/\.holiday-period-day\.it-holiday:not\(\.holiday-alert-high\):not\(\.holiday-alert-full\)\{background:#eaf7ee/.test(css),'verde chiarissimo, senza coprire GIALLO e ROSSO');
assert.ok(css.indexOf('.holiday-period-day.it-holiday')>css.indexOf('.holiday-period-day.weekend:not'),'la festivita in weekend resta verde');
assert.ok(/host\.addEventListener\('pointerover',holidayPeriodShowTip\)/.test(app),'pop-up al passaggio del mouse');
assert.ok(/function holidayPeriodShowTip\(e\)\{if\(e\.pointerType&&e\.pointerType!=='mouse'\)return/.test(app),'su touch il tocco resta per assegnare le allerte');
assert.ok(/host\.addEventListener\('pointerdown',holidayPeriodHideTip\)/.test(app),'il pop-up si chiude quando si inizia a colorare');
// Elenco festivita' calcolato (Pasqua mobile inclusa)
const helpers=app.slice(app.indexOf('const IT_FIXED_HOLIDAYS'),app.indexOf('\n',app.indexOf('function itHolidayName')));
const itHolidayName=new Function(helpers+';return itHolidayName')();
assert.equal(itHolidayName(new Date(2027,3,25)),'Festa della Liberazione');
assert.equal(itHolidayName(new Date(2027,2,28)),'Pasqua');
assert.equal(itHolidayName(new Date(2027,7,15)),'Ferragosto');
assert.equal(itHolidayName(new Date(2027,3,26)),'');
console.log('PASS: Periodo negozi, festivita evidenziate con pop-up');
