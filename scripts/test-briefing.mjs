/* Richiesta del 21/12/2026: sezione BRIEFING sotto ACTION PLAN (negozio prenota e chiude, DM consulta e commenta). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8'),app=readFileSync('assets/js/app.js','utf8'),bf=readFileSync('assets/js/briefing.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
const nav=html.slice(html.indexOf('data-nav-section="action-plans"'),html.indexOf('</div>',html.indexOf('data-page="actionplanreport"')));
assert.ok(nav.indexOf('data-page="actionplanreport"')<nav.indexOf('data-page="briefing"')&&nav.includes('data-store-menu-key="briefing"'),'voce Briefing sotto ACTION PLAN, anche per i negozi');
assert.ok(html.includes('<section id="page-briefing" class="page">')&&html.includes('id="briefingCalendar"')&&html.includes('id="briefingHistory"')&&html.includes('id="briefingAnalysis" class="card briefing-analysis admin-only"'),'pagina con calendario, storico e analisi DM');
assert.ok(app.includes("'overtimecheck','actionplans','briefing']")&&app.includes("['briefing','Briefing']]]"),'voce configurabile per NEGOZIO e DM');
assert.ok(app.includes("if(page==='briefing'&&typeof loadBriefings==='function'){initBriefingControls();loadBriefings()}"),'apertura pagina');
assert.ok(api.includes("getBriefings:'briefing'")&&api.includes("completeBriefing:['briefing','audit']")&&api.includes("commentBriefing:['briefing','audit']"),'cache e invalidazioni');
assert.ok(bf.includes('Vuoi effettuare un briefing col team in questa data?')&&bf.includes('>ANNULLA<')&&bf.includes('>OK<'),'conferma prenotazione OK / ANNULLA');
assert.ok(bf.includes('Cosa vuoi fare?')&&bf.includes('Modifica data briefing')&&bf.includes('Cancella briefing')&&bf.includes('Briefing effettuato'),'scelte sul giorno rosso');
for(const f of ['Data briefing','Persone presenti','Temi trattati','Note'])assert.ok(bf.includes('>'+f+'<'),'maschera: '+f);
assert.ok(/\.bf-day\.planned\{background:var\(--bf-red\)/.test(css)&&/\.bf-day\.done\{background:var\(--bf-green\)/.test(css),'rosso prenotato, verde effettuato');
assert.ok(bf.includes("if(bfIsStore()){\n  if(!list.length)")&&bf.includes("bfIsDm()?`<form id=\"bfCommentForm\""),'solo il negozio prenota, solo il DM commenta');
assert.ok(bf.includes('Negozi senza briefing')&&bf.includes("kpi('planned','Hanno prenotato'")&&bf.includes("kpi('done','Hanno effettuato'"),'analisi DM con percentuali e negozi mancanti');
assert.ok(bf.includes('function bfShowTip')&&bf.includes("Prenotato${b.planned_by?' da '"),'pop-up con chi ha prenotato o effettuato');
assert.ok(bf.includes("'BRIEFING DEL TEAM'")&&bf.includes('/Count ${n}')&&bf.includes("image('ImFR'"),'PDF con modello Fiorella Rubino, piu pagine');
console.log('PASS: sezione BRIEFING');
