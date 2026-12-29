import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8');
const guide=readFileSync('assets/js/action-plan-guided.js','utf8');
const start=app.indexOf('function actionPlanPdfImageFit('),end=app.indexOf('\nfunction actionPlanPdfBytesToBase64(',start);
const calcStart=app.indexOf('const AP_YTD_DEF='),calcEnd=app.indexOf('function apYtdEuro(',calcStart);
const notesStart=guide.indexOf('function apGuidedMeta('),notesEnd=guide.indexOf('function apGuidedAmount(',notesStart);
assert.ok(start>=0&&end>start&&calcStart>=0&&calcEnd>calcStart&&notesStart>=0&&notesEnd>notesStart);
const dates=Array.from({length:13},(_,i)=>i);
const v={sales:147500,salesD:-6.1,visD:-8.3,cr:16.2,crD:-3.5,upt:1.9,uptD:1.5,asp:48.5,aspD:2.2,atv:92.15,atvD:3.7,ms:24000,msD:-1.1};
const b64=x=>Buffer.from(x,'utf8').toString('base64');
const objective=(i)=>({
 objective_text:'Aumentare UPT e completamento outfit '+i,
 actions:'Presentare secondo capo coerente, usare abbinamenti in cabina e allenare il team con simulazioni. '.repeat(2),
 tools:'Lookbook, scheda outfit, agenda briefing, monitoraggio KPI',
 status:i===1?'ACHIEVED':'IN_PROGRESS',
 notes:'Verificare ogni settimana i progressi con lo store manager. '+i,
 tasks:[{task:'Follow-up clienti e formazione settimanale '+i,owner:'Store Manager',timing_monitoraggio:'SETTIMANALE',tools:'CRM clienti, report UPT',checkpoints:[{date:'2026-11-10',contingency:'GREEN',note:'Controllare andamento'}]}]
});
const ctx={
 actionPlanStore:()=>({code:'1001',name:'Negozio Dimostrativo',region:'Nord Italia'}),
 actionPlanPeriodLabel:()=> 'NOVEMBRE 2026',
 fmtDate:()=> '03/11/2026',
 actionPlanStatusKey:s=>s||'IN_PROGRESS',
 actionPlanStatusLabel:s=>s==='ACHIEVED'?'Raggiunto':'In corso',
 actionPlanPct:(ach,total)=>total?ach/total*100:0,
 actionPlanPctFmt:n=>String(Math.round(n))+'%',
 Uint8Array,Number,String,Math,Array,Object,JSON,RegExp,Date,Map,atob,decodeURIComponent,encodeURIComponent,console
};
vm.createContext(ctx);
vm.runInContext(app.slice(calcStart,calcEnd)+'\n'+guide.slice(notesStart,notesEnd)+'\n'+app.slice(start,end)+'\nthis.build=buildActionPlanPdfBytes;',ctx);
function inspect(plan){
 const b=ctx.build(plan),src=Buffer.from(b).toString('latin1');
 assert.ok(b.length>4000,'PDF deve includere loghi e contenuto');
 assert.ok(src.startsWith('%PDF-1.4'),'Firma PDF');
 assert.ok(src.includes('/MediaBox [0 0 595.28 841.89]'),'Pagina A4 verticale');
 assert.ok(src.includes('/Count 1'),'Esattamente una pagina');
 assert.ok(src.includes('(ACTION PLAN)'),'Titolo PDF');
 assert.ok(src.includes('INCASSATO AC'),'Importi AC in grafico');
 assert.ok(src.includes('OBIETTIVI, AZIONI E MONITORAGGIO'),'Dettaglio obiettivi');
 /* 10/12/2026: OWNER / TIMING (campi eliminati dall'app) sostituiti da azioni con strumenti, CHECK e alert. */
 assert.ok(src.includes('(AZIONI E STRUMENTI)'),'Azioni con i loro strumenti');
 assert.ok(src.includes('(CHECK DI MONITORAGGIO'),'CHECK di monitoraggio');
 assert.ok(src.includes('(ALERT)'),'Alert');
 assert.ok(src.includes('(ANALISI)'),'Analisi');
 assert.ok(src.includes('(NOTE)'),'Note dell obiettivo');
 assert.ok(src.includes('(YTD '),'Grafico YTD');
 assert.ok(src.includes('(PERIODO ACTION PLAN'),'Grafico periodo');
 assert.ok(!/\/(F[123]) [0-9.]+ Tf [^\n]*\(\?\)/.test(src),'Nessun carattere non stampabile al posto dei simboli');
 return src;
}
const premise='Analisi del distretto con situazione economica, traffico, conversione e opportunita. '.repeat(14);
const base={store_id:'1001',plan_date:'2026-11-03',period_year:2026,period_fraction:'NOVEMBRE',premise:premise+'\n[APYTD1:'+b64(JSON.stringify({...v,period:v})) +']'};
const simple=inspect({...base,objectives:[objective(1),objective(2)]});
assert.ok(simple.includes('(OBJ 1'),'Primo obiettivo');
const heavy=inspect({...base,premise:premise.repeat(5)+'\n[APYTD1:'+b64(JSON.stringify({...v,period:v}))+']',objectives:[1,2,3,4,5].map(objective)});
assert.ok(heavy.includes('(OBJ 5'),'Ultimo obiettivo non deve essere omesso');
assert.ok(!heavy.includes('NaN')&&!heavy.includes('Infinity'),'Coordinate PDF valide');
/* Piano guidato chiuso: KPI di partenza, target, consolidato con esito, CHECK con luci, alert ed ESITO finale. */
{const ctx2={...ctx};vm.createContext(ctx2);vm.runInContext(app.slice(calcStart,calcEnd)+'\n'+guide+'\n'+app.slice(start,end)+'\nthis.build=buildActionPlanPdfBytes;',ctx2);
 const enc=m=>'[APOBJ2:'+Buffer.from(encodeURIComponent(JSON.stringify(m))).toString('base64')+']';
 const o={objective_id:'O1',objective_text:'UPT da 1,5 a 1,8',status:'ACHIEVED',notes:enc({kpi:'upt',ac:1.5,target:1.8,pairs:[{action:'Total look pronti',tools:['Book foto look del negozio ★']}],alerts:[{date:'2026-10-20',next_steps:'Rivedere i total look'}],checks:[{id:'C1',date:'2026-10-10',note:'Team allineato',rows:[{action:'Total look pronti',light:'GREEN'}],saved:true}]})};
 const src=Buffer.from(ctx2.build({...base,end_date:'2026-10-31',closed:true,close_date:'2026-11-02',closed_by:'Dm Prova',close_note:'Ottimo lavoro',close_results:[{objective_id:'O1',final_value:1.9}],objectives:[o]})).toString('latin1');
 for(const t of ['(CHIUSO 02/11/2026)','(AC UPT)','(TARGET)','(CONSOLIDATO)','(1,9 pz)','(Oltre l','(CHECK 10/10/2026)','(Total look pronti)','(Ultimo alert 20/10/2026)','(ESITO','(Note DM: Ottimo lavoro)','(Book foto look del negozio *)'])assert.ok(src.includes(t),'PDF chiuso: manca '+t);
 assert.ok(src.includes('/Count 1'),'Sempre una pagina');}
console.log('PASS: PDF A4 verticale 1 pagina: stato, date, avanzamento, grafici YTD e periodo, analisi, obiettivi con KPI, target ed esito, azioni e strumenti, CHECK, alert ed esito finale');
/* 29/12/2026: con i report Snowflake il PDF disegna lo stesso ponte dell'app, da INCASSO AP a INCASSO AC. */
{
 const vb={...v,sales:100000,salesD:-1,bridge:[['INGRESSI',5000],['CR',-8000],['UPT',1500],['ASP',1000],['ALTRO',-510]]};
 const plan=x=>({...base,premise:'Analisi\n[APYTD1:'+b64(JSON.stringify(x))+']',objectives:[objective(1)]});
 const src=inspect(plan({...vb,period:vb})),n=t=>src.split(t).length-1;
 assert.equal(n('(INCASSO)'),4,'Due totali per grafico');assert.equal(n('(101.010)'),2,'INCASSO AP');assert.equal(n('(100.000)'),2,'INCASSO AC');
 for(const t of ['(+5.000)','(-8.000)','(+1.500)','(+1.000)','(-510)'])assert.equal(n(t),2,'Leva '+t);
 const i=['(INGRESSI)','(CR)','(UPT)','(ASP)','(ALTRO)'].map(t=>src.indexOf(t));assert.deepEqual([...i].sort((a,b)=>a-b),i,'Ordine delle leve');
 assert.ok(src.includes('[1.6 1.4] 0 d')&&src.includes('Leva che pesa di pi')&&!/NaN|Infinity|undefined/.test(src));
 assert.ok(inspect(plan({...v,period:v})).includes('Scenari indipendenti'),'I vecchi piani manuali tengono il loro grafico');
}
