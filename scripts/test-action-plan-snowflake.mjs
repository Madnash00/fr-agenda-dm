/* ACTION PLAN · report Snowflake (29/12/2026): KPI, ponte dell'incasso, copia nel piano. Dati inventati. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),mod=readFileSync('assets/js/action-plan-data.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8'),html=readFileSync('index.html','utf8'),css=readFileSync('assets/css/app.css','utf8'),hours=readFileSync('assets/js/personnel-hours.js','utf8');
const els={};
const ctx={Number,String,Math,Object,Array,JSON,Date,Map,Set,RegExp,console,atob,btoa,setTimeout,clearTimeout,fmtDmy:s=>String(s).split('-').reverse().join('/'),esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
 document:{getElementById:id=>els[id]||null,querySelectorAll:()=>[],querySelector:()=>null},currentUser:{role:'STORE',profile_role:'NEGOZIO'},window:{}};
vm.createContext(ctx);
vm.runInContext(app.slice(app.indexOf('const AP_YTD_DEF='),app.indexOf('/* Adatta un solo step'))+'\n'+mod+';this.setState=s=>apdState=s;this.S=()=>apdState;this.apdPeriodKey=apdPeriodKey;',ctx);
const val=v=>({value:v,querySelector:()=>null});
for(const p of ['apy-','app-'])for(const k of ['sales','salesD','visD','cr','crD','upt','uptD','asp','aspD','atv','atvD','ms','msD'])els[p+k]=val('');
els.apFraction=val('Q4');els.apYear=val('2026');
/* giorni, poi incassato, venduto, ingressi, scontrini, pezzi, multipli, prezzo pieno, ore: [AC, AP] */
const X={g:[100,100],k:[[99000,101000],[100000,100000],[10000,8000],[1500,1600],[2700,3040],[700,820],[150000,140000],[1000,900]]};
const DX={n:3,n0:2,nh:1,ih:[300000,280000],g:[200,200],k:X.k.map((r,i)=>i===7?[2000,2000]:r.map(v=>v*2))};
const J=x=>JSON.parse(JSON.stringify(x));

// --- KPI ---
const a=J(ctx.apdKpi(X,0));
assert.equal(a.cr,.15);assert.equal(a.upt,1.8);assert.equal(a.ing,100);assert.equal(a.sph,99);assert.ok(Math.abs(a.md-1/3)<1e-9);assert.ok(Math.abs(a.asp*a.upt-a.atv)<1e-9);
const d=J(ctx.apdDistKpi(DX,0));assert.equal(d.inc,99000,'media distretto per negozio confrontabile');assert.equal(d.sph,150,'SPH distretto solo sui negozi con ore');assert.equal(d.cr,.15);

// --- ponte: la somma delle leve e' esattamente la differenza di incasso e i segni seguono i KPI ---
const b=J(ctx.apdBridge(X));
assert.deepEqual(b.levers.map(l=>l.l),['INGRESSI','CR','UPT','ASP','ALTRO']);
assert.ok(Math.abs(b.levers.reduce((n,l)=>n+l.v,0)-(99000-101000))<1e-6,'somma esatta');
for(const l of b.levers.filter(l=>l.k!=='alt'))assert.equal(Math.sign(l.v),Math.sign(l.ac-l.ap),'segno di '+l.l);
assert.ok(b.levers.find(l=>l.k==='asp').v>0&&b.levers.find(l=>l.k==='alt').v<0,'gift card e acconti non sporcano l’ASP');
assert.equal(ctx.apdBridge({g:[10,null],k:X.k.map(r=>[r[0],null])}),null,'negozio nuovo: nessun ponte inventato');
assert.deepEqual(J(ctx.apdBridge({g:X.g,k:X.k.map((r,i)=>i===2?[0,0]:r)})).levers.map(l=>l.l),['SCONTRINI','UPT','ASP','ALTRO'],'senza contapersone');
const bh=ctx.apdBridgeHtml(b,'x');assert.ok(bh.includes('INCASSO<br>AP')&&bh.includes('data-apd-lever="cr"')&&!/NaN|undefined/.test(bh));
assert.ok(!ctx.apdPerfTakeaway(b).includes('ALTRO'),'la sintesi parla solo di leve gestibili');

// --- periodo: Q4/2026 confronta Q4/2025 con Q4/2024 ---
assert.deepEqual(J(ctx.apdPeriodKey()),{key:'2025Q4',q:'Q4',y:2026});
els.apFraction.value='H1';assert.equal(ctx.apdPeriodKey(),null);els.apFraction.value='Q4';
assert.ok(app.includes('<select id="apFraction" required>')&&app.includes("['Q1','Q2','Q3','Q4',"),'periodo a tendina');

// --- valori per STEP 04, PDF e copia nel piano ---
const D={as_of:'2026-12-27',year:2026,season:{label:'AI26',prev:'AI25'},perf:{YTD:X,'2025Q4':X,'2024Q1':X},stock:[['ABB','JEANS',40,50,100,100],['ACC','BORSE',0,0,5,5]],
 clients:{N:[[60,50,6000,6000],[50,40,5000,5000]],F:[[300,100,30000,30000],[280,100,28000,28000]],G:[[10,0,500,500],[20,0,900,900]]},
 team:{available:true,has_codes:true,year:2026,through_month:2,rows:[{name:'<b>ROSSI',role:'SALES ADVISOR',level:'4',hours:100,active_months:2,sales:12000,tickets:120,pieces:240,multi:60},{name:'BIANCHI',role:'',hours:100,active_months:1,sales:8000,tickets:100,pieces:150,multi:30},{name:'NERI',role:'',hours:0,active_months:0,sales:null,tickets:null,pieces:null,multi:null}],store_sales:21000,matched_sales:20000,tablet_sales:400,district:{n:2,sales:90000,tickets:900,pieces:1800,multi:450,hours:1000}},
 district:{name:'DM UNO',n:3,cn:2,p:{YTD:DX,'2025Q4':DX},s:{'ABB|JEANS':[120,100,200,200]},c:{N:[[120,100,1,1],[100,80,1,1]],F:[[600,200,1,1],[560,200,1,1]],G:[[20,0,1,1],[40,0,1,1]]}}};
ctx.setState({plan:null,saved:{},frozen:null,comments:{perf:'Più ingressi “ma” CR giù 👍',centro:' '},tab:'perf',data:D,store:'S1',status:'ready',message:''});
ctx.apdSync();
assert.ok(ctx.apYtdCalculate(ctx.apYtdRead('apy-'))&&ctx.apYtdCalculate(ctx.apYtdRead('app-')),'STEP 04 e PDF ricevono i valori senza digitazione');
assert.equal(ctx.apdRealVisits(ctx.apYtdCalculate(ctx.apYtdRead('apy-')),'apy-').visitsAC,10000,'ingressi contati, non ricostruiti');
const premise='Analisi\n[APYTD1:'+ctx.apdEncode(ctx.apdSnapshot())+']',back=J(ctx.apYtdPrevious(premise));
assert.equal(ctx.apYtdPremise(premise),'Analisi');assert.equal(back.sales,99000);assert.equal(back.bridge.length,5);
assert.deepEqual(back.apd.comments,{perf:'Più ingressi “ma” CR giù 👍'},'accenti ed emoji conservati, commenti vuoti esclusi');
assert.deepEqual(Object.keys(back.apd.data.perf).sort(),['2025Q4','YTD'],'nel piano resta solo il periodo utile');
assert.deepEqual(J(ctx.apdSavedComments(premise)),[['PERFORMANCE','Più ingressi “ma” CR giù 👍']]);

// --- tabelle ---
const [tt,th]=ctx.apdTeamHtml(D);assert.ok(tt.includes('1 su 2')&&th.includes('&lt;b>ROSSI')&&!th.includes('<b>ROSSI')&&th.includes('1,20')&&th.includes('0,80'),'indice di resa e nomi protetti');
assert.ok(ctx.apdTeamHtml({...D,team:{available:false}})[1].includes('ORE PERSONALE'),'ore mancanti: istruzione chiara');
assert.ok(ctx.apdTeamHtml({...D,team:{...D.team,has_codes:false,rows:D.team.rows.map(r=>({...r,sales:null}))}})[1].includes('non riconducibili'));
assert.ok(!th.includes('· 4')&&th.includes('SALES ADVISOR')&&th.includes('1 gennaio – 28 febbraio 2026')&&!/sales_ytd|al 28\/12/.test(th),'niente livello, periodo di riferimento dichiarato, nessun dato oltre il mese importato');
assert.ok(['2,00','50,00 €','100,00 €','50,0%'].every(x=>th.includes(x)),'UPT, ASP, ATV e MS per venditrice');assert.ok(th.includes('95,2%')&&th.includes('Senza venduto')&&!/NaN|undefined/.test(th),'copertura dichiarata');
assert.ok(!/NaN|undefined/.test(ctx.apdTeamHtml({...D,team:{available:true,has_codes:true,through_month:11,rows:[{name:'X',role:'SA',level:'4',hours:10,active_months:2,sales:100,sales_ytd:120}],district_sph:90}})[1]),'copie salvate con la versione precedente leggibili');
{const sv=ctx.apdStockHtml({...D,stock:[['ABB','JEANS',40,30,100,60,3000,2000],['ACC','BORSE',10,10,20,20,1000,2000]]})[1];assert.ok(sv.includes('75,0%')&&sv.includes('+25,0 pp')&&sv.includes('3.000 €')&&sv.includes('4.000 €'),'peso economico del venduto con delta vs AP')}
{const mk=v=>({value:v,l:{},addEventListener(k,f){this.l[k]=f},dispatchEvent(){}}),old={f:els.apFraction,y:els.apYear};const f=els.apFraction=mk('Q4'),y=els.apYear=mk('2026'),e=els.apEndDate=mk('');ctx.Event=class{};
 ctx.apdWireEndDate(null);assert.equal(e.value,'2026-12-31');f.value='Q1';f.l.change();y.value='2027';y.l.input();assert.equal(e.value,'2027-03-31');e.value='2027-04-05';y.l.input();assert.equal(e.value,'2027-04-05','data modificata a mano rispettata');f.value='Q2';f.l.change();assert.equal(e.value,'2027-06-30');
 e.value='2026-11-30';ctx.apdWireEndDate({plan_id:'P'});assert.equal(e.value,'2026-11-30','piano esistente: data invariata');els.apFraction=old.f;els.apYear=old.y;delete els.apEndDate}
const [st,sh]=ctx.apdStockHtml(D);assert.ok(sh.includes('40,0%')&&sh.includes('60,0%')&&sh.includes('TOT ABBIGLIAMENTO')&&st.includes('Jeans')&&st.includes('−20,0 pp'));
const ch=ctx.apdClientiHtml(D)[1];assert.ok(ch.includes('83,3%')&&ch.includes('3,00')&&!/NaN|undefined/.test(ch+sh+th),'50/(50+10); 300 scontrini su 100 clienti');
const ph=ctx.apdPerfTable(X,DX,'DM UNO');assert.ok(/Mark down[\s\S]*?is-down/.test(ph),'mark down in aumento = sfavorevole');

// --- mai bloccanti, sola lettura sui piani chiusi, vecchi piani leggibili ---
ctx.setState({...ctx.S(),data:null,status:'missing',message:'x'});assert.ok(ctx.apdSectionHtml('perf').html.includes('RIPROVA')&&ctx.apdSectionHtml('perf').html.includes('data-apd-comment="perf"'));
assert.ok(!app.includes('Completa correttamente sia la PRE-ANALISI'),'il salvataggio non dipende piu dai 13 campi');
const legacy={sales:1000,salesD:10,visD:5,cr:15,crD:1,upt:2,uptD:1,asp:50,aspD:1,atv:100,atvD:2,ms:50,msD:1};
ctx.apdInit({plan_id:'P',closed:true},legacy);assert.equal(ctx.S().status,'legacy');assert.ok(ctx.apdSectionHtml('perf').html.includes('inseriti a mano')&&ctx.apdSectionHtml('perf').html.includes('disabled'));
ctx.apdInit({plan_id:'P',closed:true},back);assert.equal(ctx.S().status,'frozen','piano chiuso: numeri di allora');

// --- Capodanno: il piano dell'anno scorso conserva i suoi numeri; salvare durante il caricamento non perde la copia ---
{ctx.apdInit({plan_id:'P',store_id:'S1',period_year:2026},back);assert.ok(ctx.apdSnapshot().apd.data?.perf?.YTD,'copia conservata prima del caricamento');
 ctx.window.agendaCloudApi={request:async()=>({...D,available:true,as_of:'2027-01-03',year:2027})};
 await ctx.apdLoad('S1');assert.equal(ctx.S().status,'frozen');assert.equal(ctx.S().data.as_of,back.apd.data.as_of);
 ctx.apdInit({plan_id:'P',store_id:'S1',period_year:2027},back);await ctx.apdLoad('S1');assert.equal(ctx.S().status,'ready','un piano del nuovo anno segue i dati nuovi');}

// --- esiti della revisione: trimestre senza vendite, cambio negozio, piani manuali, copia manomessa ---
{const V={g:[0,null],k:X.k.map(()=>[null,null])};assert.equal(ctx.apdPerfTable(V,DX,'DM'),'','nessuna vendita: nessun errore');
 const host={innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null};els['apd-period']=host;ctx.setState({...ctx.S(),plan:null,saved:{},frozen:null,data:{...D,perf:{YTD:X,'2025Q4':V}},status:'ready'});ctx.apdRenderPeriod();assert.ok(host.innerHTML.includes('non ha vendite in Q4/2025'));
 assert.ok(ctx.apdPerfTable(X,{...DX,t:[990000,1010000]},'DM').includes('10,00%'),'peso sul totale del distretto, non sui soli confrontabili');
 const reply={S1:{...D,available:true,year:2026},S2:{available:false,reason:'STORE_NOT_FOUND'}};ctx.window.agendaCloudApi={request:async(_,q)=>reply[q.store_id]};
 ctx.apdInit(null,{});await ctx.apdLoad('S1');ctx.S().comments.perf='di S1';assert.equal(ctx.apdSnapshot().sales,99000);
 await ctx.apdLoad('S2');const z=J(ctx.apdSnapshot());assert.ok(z.sales===null&&z.period.sales===null&&!z.apd.comments.perf&&!z.apd.data,'numeri e commenti di un altro negozio non passano');
 await ctx.apdLoad('S1');assert.equal(ctx.apdSnapshot().apd.comments.perf,'di S1','tornando indietro il commento si ritrova');
 els.apFraction.value='H2';ctx.apdInit({plan_id:'P',store_id:'S1',period_year:2026,period_fraction:'H2'},{...legacy,period:legacy});await ctx.apdLoad('S1');assert.equal(ctx.apdSnapshot().period.sales,1000,'vecchio periodo H2: valori scritti a mano conservati');assert.ok(host.innerHTML.includes('inseriti a mano'));
 reply.S1.year=2027;ctx.apdInit({plan_id:'P',store_id:'S1',period_year:2026,period_fraction:'H2'},{...legacy,period:legacy});await ctx.apdLoad('S1');assert.equal(ctx.S().status,'legacy');assert.equal(ctx.apdSnapshot().sales,1000);els.apFraction.value='Q4';
 assert.ok(!ctx.apdTeamHtml({...D,team:{...D.team,through_month:'z',rows:D.team.rows.map(r=>({...r,active_months:'<img src=x onerror=1>'}))}})[1].includes('<img'),'copia manomessa: nessun codice eseguibile');}

// --- gennaio: piano in preparazione sull'anno precedente intero, piano salvato sullo YTD del nuovo anno ---
{const Y2={g:[2,2],k:X.k.map(r=>r.map(v=>v/50))},jan={...D,available:true,as_of:'2027-01-10',year:2027,perf:{YTD:Y2,FY:X,'2026Q1':X},clients:{},district:{...D.district,p:{YTD:DX,FY:DX}},prev:{year:2026,as_of:'2026-12-31',clients:D.clients,team:D.team,district_clients:D.district.c,cn:2}};
 ctx.window.agendaCloudApi={request:async()=>jan};els.apFraction.value='Q1';els.apYear.value='2027';
 ctx.apdInit(null,{});await ctx.apdLoad('S1');let r=ctx.apdSectionHtml('perf').html;assert.ok(r.includes('ANNO 2026 VS 2025')&&r.includes('31/12/2026')&&r.includes('appena iniziato'));assert.equal(ctx.apdSnapshot().sales,99000);
 assert.ok(ctx.apdSectionHtml('stock').html.includes('10/01/2027'),'lo stock resta alla data reale');
 const sv=J(ctx.apYtdPrevious('x\n[APYTD1:'+ctx.apdEncode(ctx.apdSnapshot())+']'));assert.deepEqual(sv.apd.base,{y:2026,inc:99000,d:-2});assert.equal(sv.apd.data.full,2026);
 const pl={plan_id:'P',store_id:'S1',period_year:2027,period_fraction:'Q1'};
 ctx.apdInit({...pl,is_draft:true},sv);await ctx.apdLoad('S1');assert.equal(ctx.S().data.full,2026,'bozza: ancora anno intero');
 ctx.apdInit(pl,sv);await ctx.apdLoad('S1');r=ctx.apdSectionHtml('perf').html;assert.equal(ctx.S().data.full,undefined);assert.equal(ctx.apdSnapshot().sales,1980,'piano salvato: YTD 2027');assert.ok(r.includes('nato sui numeri 2026')&&r.includes('99.000')&&r.includes('PERFORMANCE YTD'));
 assert.deepEqual(J(ctx.apdSnapshot()).apd.base,{y:2026,inc:99000,d:-2},'la base resta anche nei salvataggi successivi');
 ctx.apdInit({...pl,closed:true},sv);assert.ok(ctx.apdSectionHtml('perf').html.includes('ANNO 2026 VS 2025'),'piano chiuso: etichetta coerente con i numeri');
 const nuovo={...jan,perf:{YTD:Y2}};assert.equal(ctx.apdYearView(nuovo),nuovo,'negozio aperto nel nuovo anno: resta lo YTD');
 els.apFraction.value='Q4';els.apYear.value='2026';}

// --- collegamenti ---
assert.ok(html.includes('id="apDataRefreshBtn"')&&mod.includes("typeof isSuperAdmin==='function'&&isSuperAdmin()"),'AGGIORNA DATI solo per ADMIN');
assert.ok(mod.includes("/^https:\\/\\/claude\\.ai\\//.test(url)"),'si apre solo la pagina dati ufficiale');
assert.ok(api.includes('getActionPlanData:600000')&&api.includes("'getActionPlanData','getActionPlanDataStatus','getActionPlanReport'"));
assert.ok(hours.includes("cashCol=cols.indexOf('COMM')")&&hours.includes('cashier_codes:cash?[cash]:[]'),'import ore: codice cassa della venditrice');
assert.ok(css.includes('.apd-table th:first-child{text-align:left;position:sticky'),'prima colonna ferma su telefono');
console.log('PASS: ACTION PLAN, report Snowflake e ponte incasso');
