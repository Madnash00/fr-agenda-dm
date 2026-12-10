/* Richiesta del 30/11/2026: recap dei valori di analisi nello STEP 04, alert
   reimpostato (il nuovo sostituisce quello in programma), COMPILA ESITO del negozio. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),guided=readFileSync('assets/js/action-plan-guided.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
const ctx={Intl,Number,String,Math,Object,Array,Set,Map,JSON,console,Date,atob,btoa,encodeURIComponent,decodeURIComponent,currentUser:{display_name:'Dm Prova',role:'ADMIN'},isoDate:()=>'2026-11-30',esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
vm.createContext(ctx);
vm.runInContext(app.slice(app.indexOf('const AP_YTD_DEF='),app.indexOf('function apYtdImpactChart(')).replace(/^const /gm,'var '),ctx);
vm.runInContext(app.slice(app.indexOf('function apYtdRecapHtml('),app.indexOf('function apYtdReviewCharts(')),ctx);
vm.runInContext(guided.replace(/^const /gm,'var '),ctx);
// 1 · recap
const v={sales:120000,salesD:5,visD:2,cr:22,crD:1,upt:1.9,uptD:1,asp:45,aspD:2,atv:85.5,atvD:3,ms:57,msD:5};
const html=ctx.apYtdRecapHtml(v,ctx.apYtdCalculate(v));
for(const x of ['INCASSO','INGRESSI','CR','UPT','ASP','ATV','MS','120.000','114.286','6380','6254','+5,0%','21,8%','44,12'])assert.ok(html.includes(x),'recap: '+x);
assert.ok(/apy-recap-empty/.test(ctx.apYtdRecapHtml(v,null)),'analisi incompleta: messaggio');
assert.ok(app.includes("hosts.forEach(host=>host.innerHTML=charts(host.id==='ap-objectives-charts'));"),'recap solo nello STEP 04, grafici invariati');
// 2 · alert reimpostato
const old={date:'2026-12-10',set_at:'2026-11-20T09:00:00.000Z',next_steps:'vecchia'},nuovo={date:'2026-12-05',set_at:'2026-11-29T09:00:00.000Z',next_steps:'nuova'};
assert.equal(ctx.apAlertLatest([old,nuovo]),'2026-12-05','il prossimo alert è quello nuovo (prima restava il vecchio)');
assert.equal(ctx.apAlertReplacedBy(old,[old,nuovo]),nuovo,'il vecchio risulta sostituito');assert.equal(ctx.apAlertReplacedBy(nuovo,[old,nuovo]),null);
const later={date:'2026-12-20',set_at:'2026-11-29T09:00:00.000Z'};assert.equal(ctx.apAlertLatest([{date:'2026-12-08',set_at:'2026-11-20T09:00:00.000Z'},later]),'2026-12-20','anche spostando in avanti');
const fired={date:'2026-11-25',set_at:'2026-11-20T09:00:00.000Z'};assert.equal(ctx.apAlertReplacedBy(fired,[fired,nuovo]),null,'un alert già scaduto resta nello storico come scaduto');
assert.equal(ctx.apAlertReplacedBy({date:'2026-12-10'},[{date:'2026-12-10'},nuovo]),null,'alert storici senza data impostazione: validi');
assert.equal(ctx.apAlertsExpired([{date:'2026-11-28',set_at:'2026-11-20T09:00:00.000Z'},{date:'2026-11-29',set_at:'2026-11-28T09:00:00.000Z'}],'2026-11-30').length,2,'badge: gli scaduti validi contano');assert.equal(ctx.apAlertsExpired([{date:'2026-11-28',set_at:'2026-11-20T09:00:00.000Z'},{date:'2026-11-27',set_at:'2026-11-26T09:00:00.000Z'}],'2026-11-30').length,1,'badge: il sostituito non conta');
const h=ctx.apAlertsHtml({alerts:[old,nuovo],checks:[],alertHistoryOpen:true});
assert.ok(h.includes('Prossimo alert: 05/12/2026')&&h.includes('Sostituito dall’alert del 05/12/2026')&&h.includes('is-replaced')&&h.includes('STORICO ALERT (2)'),'storico: sostituito visibile, prossimo = nuovo');
assert.ok(guided.includes("if(apAlertsActive(data.alerts).some(a=>a.date===d))")&&guided.includes("(pending?' (sostituisce quello del '"),'stessa data bloccata solo tra gli alert validi; avviso di sostituzione');
// 3 · COMPILA ESITO
ctx.currentUser={role:'STORE',profile_role:'NEGOZIO'};
assert.equal(ctx.apCanStoreEsito({is_draft:false,closed:false}),true,'negozio: piano inviato e aperto');
assert.equal(ctx.apCanStoreEsito({is_draft:true}),false,'bozza no');assert.equal(ctx.apCanStoreEsito({closed:true}),false,'chiuso no');
assert.equal(ctx.apCanClosePlan({is_draft:false}),false,'il negozio non chiude');
ctx.currentUser={role:'ADMIN',profile_role:'DM'};assert.equal(ctx.apCanStoreEsito({is_draft:false}),false,'il DM non compila l esito negozio');
const rows=ctx.apCloseRows({objectives:[{objective_id:'O1',objective_text:'CR',notes:''},{objective_id:'O2',objective_text:'UPT',notes:''}],store_results:[{objective_id:'O1',final_value:23.5}],close_results:[]});
assert.equal(rows[0].final,23.5,'il DM trova i consolidati del negozio già proposti');assert.equal(rows[1].final,null);
const closed=ctx.apCloseRows({objectives:[{objective_id:'O1',objective_text:'CR',notes:''}],store_results:[{objective_id:'O1',final_value:23.5}],close_results:[{objective_id:'O1',final_value:21}]});
assert.equal(closed[0].final,21,'dopo la chiusura valgono i valori del DM');
assert.equal(ctx.apCloseRows({closed:true,objectives:[{objective_id:'O1',objective_text:'CR',notes:''}],store_results:[{objective_id:'O1',final_value:23.5}],close_results:[]})[0].final,null,'piano chiuso senza risultati DM: non si mostrano i valori del negozio come finali');
assert.equal(ctx.apIsoDay('2026-11-29T23:30:00.000Z'),'2026-11-30','giorno in ora italiana');
for(const x of ["'saveActionPlanEsito'",'id="apCloseStoreNote"','NOTE NEGOZIO','NOTE DM','SALVA ESITO',"' no-date'"])assert.ok(guided.includes(x),'maschera: '+x);
assert.ok(app.includes('data-action-plan-store-esito="\'+p.plan_id+\'"')&&app.includes("canStoreEsito:currentUser?.role==='STORE'")&&app.includes("apOpenClosePage(planOf(b.dataset.actionPlanStoreEsito))"),'tasto COMPILA ESITO nella riga del negozio');
assert.ok(api.includes("saveActionPlanEsito:['actionPlan','audit']"),'cache API');
console.log('PASS: recap STEP 04, alert reimpostato, COMPILA ESITO negozio');
