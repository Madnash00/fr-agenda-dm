/* Richiesta del 21/12/2026: sezione BRIEFING sotto ACTION PLAN (negozio prenota e chiude, DM consulta e commenta). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8'),app=readFileSync('assets/js/app.js','utf8'),bf=readFileSync('assets/js/briefing.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
/* 21/12/2026: BRIEFING e' una voce di menu a se', subito sotto ACTION PLAN (non dentro). */
const ap=html.indexOf('data-nav-section="action-plans"'),bs=html.indexOf('data-nav-section="briefing"'),apBlock=html.slice(ap,bs);
assert.ok(ap>0&&bs>ap&&!apBlock.includes('data-page="briefing"'),'BRIEFING non e\' dentro ACTION PLAN');
assert.ok(apBlock.includes('data-page="actionplanreport"')&&html.slice(bs,html.indexOf('</div>\n  </div>',bs)).includes('data-page="briefing" data-store-menu-key="briefing"'),'sezione BRIEFING subito dopo ACTION PLAN, anche per i negozi');
assert.ok(html.includes('data-nav-group="briefing" aria-expanded="false"><span>BRIEFING</span>'),'intestazione BRIEFING');
assert.ok(html.includes('<section id="page-briefing" class="page">')&&html.includes('id="briefingCalendar"')&&html.includes('id="briefingHistory"')&&html.includes('id="briefingAnalysis" class="card briefing-analysis admin-only"'),'pagina con calendario, storico e analisi DM');
assert.ok(app.includes("'overtimecheck','actionplans','briefing']")&&(app.match(/\['briefing','BRIEFING',\[\['briefing','Briefing'\]\]\]/g)||[]).length===2,'gruppo BRIEFING configurabile per NEGOZIO e DM');
assert.ok(app.includes("briefing:'briefing',")&&app.includes("briefing:['BRIEFING','Briefing'],")&&app.includes("['store-overtime','action-plans','briefing']"),'titolo e gruppo di menu propri');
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
assert.ok(bf.includes("bfIsStore()&&!bfLocked(b)?'<button type=\"button\" class=\"btn\" data-bf-edit>Modifica resoconto</button>'")&&bf.includes('if(bfLocked(b)){toast('),'commentato dal DM: il negozio non modifica piu il resoconto');
assert.ok(bf.includes("data-bf-reopen>Riapri modifica al negozio</button>")&&bf.includes("bfRun('reopenBriefing'"),'il DM riapre la modifica del resoconto al negozio');
assert.ok(bf.includes("data-bf-dm-del>Elimina briefing</button>")&&bf.includes("data-bf-del-modal=")&&bf.includes("function bfAskDmDelete"),'il DM elimina il briefing (resoconto e prenotazioni)');
assert.ok(readFileSync('assets/js/cloud-api.js','utf8').includes("reopenBriefing:['briefing','audit']"),'riapertura invalida la cache');
assert.ok(bf.includes('(app?.stores||[]).filter(x=>!!x.active&&!x.hidden_for_me)'),'negozi disattivati (per me o per tutti) fuori dal monitoraggio');
console.log('PASS: sezione BRIEFING');
