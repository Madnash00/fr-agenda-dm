/* ACTION PLAN · LISTA RECAP (10/12/2026): schede con stato, tempi, obiettivi
   (KPI, target, esito), luci dell'ultimo CHECK, alert e riepilogo con filtri.
   Le funzioni vere girano su dati finti. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),guided=readFileSync('assets/js/action-plan-guided.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
const righe=app.split('\n'),estrai=inizio=>{const i=righe.findIndex(x=>x.startsWith(inizio));assert.notEqual(i,-1,'Manca '+inizio);for(let n=1;n<=60;n++){const f=righe.slice(i,i+n).join('\n');try{new vm.Script(f);return f}catch{}}assert.fail('Non compilabile: '+inizio)};
const ctx={Number,String,Math,Array,JSON,Object,Date,Map,Set,console,atob,btoa,encodeURIComponent,decodeURIComponent,app:{stores:[]},currentUser:{role:'ADMIN',profile_role:'DM',admin_id:'ADM1'},isoDate:()=>'2026-12-10'};
vm.createContext(ctx);
vm.runInContext(guided.replace(/^const /gm,'var '),ctx);
for(const n of ['function esc(','function actionPlanStore(','function actionPlanStoreLabel(','function actionPlanPeriodLabel(','function apYtdPremise(','function actionPlanStatusKey(','function actionPlanStatusLabel(','function actionPlanStatusClass(','function actionPlanPct(','function actionPlanPctFmt(','function fmtDmy(','function apRecapToday(','function apRecapDays(','function apRecapAmount(','function apPlanInsight(','const AP_RECAP_STATE=','function apRecapTimeLabel(','function apRecapObjHtml(','function actionPlanTableMarkup(','let actionPlanRecapFilter=','function actionPlanRecapSummary(','function actionPlanRecapFilterRows('])vm.runInContext(estrai(n).replace(/^(const|let) /,'var '),ctx);
const enc=m=>'[APOBJ2:'+btoa(encodeURIComponent(JSON.stringify(m)))+']';
const obj=(id,kpi,ac,target,status,extra={})=>({objective_id:id,objective_text:kpi.toUpperCase()+' '+ac+' > '+target,status,notes:enc({kpi,ac,target,...extra})});
const aperto={plan_id:'P1',store_id:'S1',admin_id:'ADM1',plan_date:'2026-11-20',end_date:'2027-01-15',period_year:2026,period_fraction:'Q4',owner:'Giulia',premise:'Calo serale',
 objectives:[obj('O1','cr',21.4,23.5,'IN_PROGRESS',{alerts:[{date:'2026-12-18',next_steps:'Rivedere'}],checks:[{id:'C1',date:'2026-12-01',rows:[{action:'A',light:'GREEN'},{action:'B',light:'YELLOW'}],saved:true}]}),
  obj('O2','upt',1.62,1.8,'IN_PROGRESS',{alerts:[{date:'2026-12-05'}]}),obj('O3','asp',38.9,40.5,'ACHIEVED'),
  {...obj('O4','ms',41,44,'ACHIEVED'),notes:enc({kpi:'ms',disabled:{at:'2026-12-02T10:00:00Z',by:'Dm'}})}]};
const scaduto={...aperto,plan_id:'P2',plan_date:'2026-10-01',end_date:'2026-11-30',objectives:[obj('O5','cr',18,20,'IN_PROGRESS')]};
const chiuso={...aperto,plan_id:'P3',plan_date:'2026-09-01',end_date:'2026-10-31',closed:true,close_date:'2026-11-05',closed_by:'Dm Prova',close_results:[{objective_id:'O6',final_value:61.2},{objective_id:'O7',final_value:1.58}],objectives:[obj('O6','atv',55,60,'ACHIEVED'),obj('O7','upt',1.5,1.7,'NOT_ACHIEVED')]};
const x=ctx.apPlanInsight(aperto,'2026-12-10');
assert.equal(x.state,'open');assert.equal(x.tot,3,'il disattivato non conta');assert.equal(x.ach,1);assert.equal(Math.round(x.pct*10)/10,33.3);
assert.equal(x.alertsDue,1,'UPT: alert passato senza un alert successivo');assert.equal(x.nextAlert,'2026-12-18');assert.equal(x.lastCheck,'2026-12-01');assert.equal(x.checks,1);
assert.equal(x.span,56);assert.equal(x.elapsed,20);assert.equal(x.left,36);
assert.equal(ctx.apPlanInsight(scaduto,'2026-12-10').state,'due','fine passata: DA CHIUDERE');
assert.equal(ctx.apPlanInsight(chiuso,'2026-12-10').state,'closed');assert.equal(ctx.apPlanInsight(chiuso,'2026-12-10').alertsDue,0,'un piano chiuso non ha alert scaduti');
assert.equal(ctx.apPlanInsight({...aperto,is_draft:true}).state,'draft');
const html=ctx.actionPlanTableMarkup([aperto,scaduto,chiuso],{storeColumn:true,storeLabel:()=>'3012 · ANCONA',canClose:true});
assert.equal((html.match(/<article class="ap-recap-card/g)||[]).length,3,'una scheda per piano');
assert.ok(html.includes('IN CORSO')&&html.includes('DA CHIUDERE')&&html.includes('CHIUSO 05/11/2026'),'stato del piano');
assert.ok(html.includes('1 alert scaduto')&&html.includes('⏰ alert scaduto 05/12/2026')&&html.includes('⏰ 18/12/2026'),'alert scaduti e prossimi');
assert.ok(html.includes('Giorno 20 di 56 · 36 giorni alla fine')&&html.includes('Scaduto da 10 giorni: da chiudere')&&html.includes('Chiuso il 05/11/2026 da Dm Prova'),'tempi del piano');
assert.ok(html.includes('<i class="l-green">1</i><i class="l-yellow">1</i><i class="l-red is-zero">0</i>'),'luci dell ultimo CHECK');
assert.ok(html.includes('<b>CR</b> 21,4% <i aria-hidden="true">→</i> <b>23,5%</b>'),'KPI di partenza e target');
assert.ok(/ap-recap-esito-ok[^>]*>✅ 61,2 €/.test(html)&&/ap-recap-esito-warn[^>]*>⚠️ 1,58 pz/.test(html),'consolidato con esito nei piani chiusi');
assert.ok(html.includes('is-disabled')&&html.includes('Disattivato'),'obiettivo disattivato visibile ma attenuato');
assert.ok(html.includes('style="--p:33.3"')&&html.includes('1 / 3 OBJ'),'anello di avanzamento');
assert.ok(html.includes('data-action-plan-close="P1">CHIUDI ACTION PLAN')&&html.includes('data-action-plan-esito="P3">ESITO')&&(html.match(/data-action-plan-pdf=/g)||[]).length===3,'tasti in fondo alla scheda');
assert.ok(!ctx.actionPlanTableMarkup([aperto],{storeColumn:true,storeLabel:()=>'x',canClose:true,canOpen:false}).includes('data-action-plan-open'),'RM: niente APRI');
/* 23/12/2026: ELIMINA sui piani chiusi, solo per il DM titolare. */
{const t=(p,o)=>ctx.actionPlanTableMarkup([p],{storeColumn:true,storeLabel:()=>'x',...o}).includes('data-action-plan-delete');
 assert.ok(t(chiuso,{canClose:true}),'DM: ELIMINA sul piano chiuso');assert.ok(!t(aperto,{canClose:true}),'piano aperto: si elimina da APRI, come prima');
 assert.ok(!t(chiuso,{}),'negozio e RM: niente ELIMINA');assert.ok(!t({...chiuso,admin_id:'ALTRO'},{canClose:true}),'piano di un altro DM: niente ELIMINA');}
/* riepilogo e filtri */
const sum=ctx.actionPlanRecapSummary([aperto,scaduto,chiuso]);
assert.ok(/is-open"><span>In corso<\/span><strong>1</.test(sum)&&/is-due"><span>Da chiudere<\/span><strong>1</.test(sum)&&/is-alert"><span>Alert scaduti<\/span><strong>1</.test(sum)&&/is-closed"><span>Chiusi<\/span><strong>1</.test(sum),'riepilogo per stato');
assert.ok(sum.includes('<strong>50.0%</strong>'),'raggiungimento degli OBJ nei piani chiusi');
for(const [f,n] of [['all',3],['open',1],['due',1],['closed',1],['alert',1]]){vm.runInContext("actionPlanRecapFilter='"+f+"'",ctx);assert.equal(ctx.actionPlanRecapFilterRows([aperto,scaduto,chiuso]).length,n,'filtro '+f)}
assert.ok(app.includes("root.querySelectorAll('[data-ap-recap-filter]').forEach(b=>b.onclick=()=>{actionPlanRecapFilter=b.dataset.apRecapFilter;renderActionPlans()});"),'filtri collegati');
assert.ok(css.includes('.ap-recap-card{display:grid;grid-template-columns:minmax(0,1fr) 230px')&&css.includes('.ap-recap-actions .btn{width:100%'),'tasti impilati nella colonna laterale, mai tagliati');
/* 10/12/2026 (2): mentre si aggiunge o modifica un obiettivo, tabelle e grafici dei 2 periodi restano in alto. */
assert.ok(!css.includes('#actionPlanForm #ap-objectives-page.ap-guided-editing>.apy-review-charts{display:none}'),'grafici e tabelle non si nascondono durante AGGIUNGI OBIETTIVO');
assert.ok(css.includes('#actionPlanForm #ap-objectives-page.ap-guided-editing>.apy-review-charts{position:sticky;top:0'),'restano fissi in alto mentre si scorre la scheda obiettivo');
assert.ok(guided.includes('NOTE <small>(facoltative)</small>')&&guided.includes('NEXT STEPS <small>(facoltativi)</small>')&&!guided.includes("if(!a.next)return 'Scrivi i NEXT STEPS del prossimo alert.'"),'CHECK: NOTE e NEXT STEPS facoltativi');
console.log('PASS: Action Plan · lista recap a schede con stato, tempi, KPI ed esito, CHECK, alert, riepilogo e filtri; analisi visibile in AGGIUNGI OBIETTIVO; CHECK con NOTE e NEXT STEPS facoltativi');
