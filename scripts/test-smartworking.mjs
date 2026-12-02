/* Richiesta del 02/12/2026: INFO VARIE · campo DM: oltre a FERIE, NOTE e CALL DISTRETTO,
   anche SMARTWORKING (chip blu con computer bianco, in legenda dopo Call Distretto). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('assets/js/app.js','utf8'),html=readFileSync('index.html','utf8'),css=readFileSync('assets/css/app.css','utf8');
assert.ok(/SMART_WORKING:\{abbr:'<svg class="sw-icon"[^']*',text:'SW',cls:'smart-working',label:'Smartworking'\}/.test(app),'tipo SMART_WORKING con icona computer');
assert.ok(app.includes('<option value="CALL_DISTRICT" ${track===\'SM\'?\'selected\':\'\'}>CALL DISTRETTO</option><option value="SMART_WORKING">SMARTWORKING</option></select>'),'scelta SMARTWORKING nella maschera INFO VARIE');
assert.ok(app.includes("if(track==='DM')filtered=events.filter(e=>e.event_type==='DM_HOLIDAY'||e.event_type==='SMART_WORKING');")&&app.includes("e.event_type==='DM_HOLIDAY'||e.event_type==='SMART_WORKING'?track==='DM'"),'mostrato nel campo DM di INFO VARIE');
assert.ok(app.includes("ev.store_id==null?['DM_HOLIDAY','CALL_DISTRICT','SMART_WORKING','NOTE']"),'modificabile come gli altri tipi INFO VARIE');
assert.ok(app.includes("type==='SMART_WORKING'?'Smartworking salvato'"),'conferma di salvataggio');
assert.ok(app.includes("if(t==='SMART_WORKING')return `<span class=\"chip smart-working\">")&&app.includes("SMART_WORKING:'Smartworking',NOTE:'Nota generale'"),'Agenda DM');
assert.ok(app.includes("e.event_type==='SMART_WORKING'?'sw':'note'")&&app.includes("if(e.event_type==='SMART_WORKING')return 'SMARTWORKING'"),'calendario RM / Overview DM');
assert.ok(app.includes("lab(w,'SW')"),'export planning Excel');
const leg=html.slice(html.indexOf('<div class="legend card">'));assert.ok(leg.indexOf('Call Distretto')<leg.indexOf('Smartworking')&&leg.indexOf('Smartworking')<leg.indexOf('</div>'),'legenda: dopo Call Distretto');
assert.ok(/\.chip\.smart-working,\.calendar\.transposed \.event-chip\.smart-working\{background:#2563c9!important;color:#fff!important/.test(css),'chip blu, simbolo bianco');
console.log('PASS: SMARTWORKING in INFO VARIE');
