/* Richiesta del 18/12/2026: VELOCITA' di caricamento desktop e mobile.
   - login: il primo caricamento arriva nella stessa risposta (prefetch_ranges);
   - riapertura: stato locale subito, riallineamento in background, calendario bloccato finche' non e' fresco;
   - letture salvate in localStorage (legate al token) e sezioni di consultazione aggiornate da sole;
   - formattatori Intl riusati (risultato identico); service worker solo per i file dell'app. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8'),sw=readFileSync('sw.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
// Login con bootstrap
assert.ok(app.includes("window.agendaCloudApi.login(username,password,{prefetch_ranges:{admin:agendaSessionDefaultRange(true),other:agendaSessionDefaultRange(false)},__timeout:90000})"),'login: chiede il primo caricamento nella stessa risposta (tempo massimo 90 s)');
assert.ok(app.includes("agendaBootSeed=result.bootstrap&&result.bootstrap.action?{key:agendaBootKey(result.bootstrap.action,result.bootstrap.params),data:result.bootstrap.data,save:true}:null"),'login: il bootstrap ricevuto alimenta il primo caricamento');
assert.equal((app.match(/agendaBootRequest\('(getBootstrap|getStoreCalendarContext)'/g)||[]).length,3,'tutte e tre le richieste di avvio passano da agendaBootRequest');
assert.ok(/login:\(username,password,extra\)=>request\('login',\{username,password,client:agendaClientKind\(\),/.test(api),'cloud-api: parametri extra del login');
// Intervalli predefiniti uguali a prepareCalendarDefaultsForSession
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
assert.ok(app.includes("function agendaSessionDefaultRange(isAdmin){const cur=isoWeekInfo(new Date()),start=isoMonday(cur.year,isAdmin?Math.max(1,cur.week-3):cur.week);return {from:isoDate(start),to:isoDate(addDays(start,(isAdmin?8:4)*7-1))}}"),'intervallo DM 8 settimane da W-3, negozio 4 settimane');
assert.ok(app.includes("startWeek=isAdmin?Math.max(1,cur.week-3):cur.week")&&app.includes("if(view)view.value=isAdmin?'8':'4'"),'stesse regole dei valori predefiniti del calendario');
// Riapertura rapida
assert.ok(app.includes("const snap=bootToken&&saved&&String(saved.role||'')!=='STORE'?agendaBootSnapshotLoad(bootToken):null;if(snap){"),'riapertura: usa la copia locale della stessa sessione (mai per il profilo NEGOZIO)');
assert.ok(app.includes("if(currentUser.role==='STORE'){agendaBootSnapshotClear();return}"),'profilo NEGOZIO: nessuna copia del calendario negozio sul dispositivo');
assert.ok(app.includes("if(attempt<3){setTimeout(")&&!/catch\(err\)\{agendaBootStale=false;if\(err\?\.code==='SESSION_EXPIRED'/.test(app),'aggiornamento fallito: calendario resta bloccato e si riprova');
assert.ok(app.includes("agendaBootStale=fromSnapshot;showApp();void agendaBootRevalidate(saved,sessionPromise,fromSnapshot);return"),'riapertura: mostra subito e riallinea in background');
assert.ok(app.includes("if(agendaBootStale&&calendarLocked){toast("),'calendario non sbloccabile finche i dati non sono aggiornati');
assert.ok(/function resetSessionUi\(message=''\)\{\n agendaBootSnapshotClear\(\);/.test(app),'ESCI / sessione scaduta: copia locale cancellata');
assert.ok(app.includes("x.tag!==agendaTokenTag(token)")&&app.includes("agendaClientKind()==='mobile')?7*86400000:12*3600000"),'copia locale valida solo per lo stesso token e al massimo 7 giorni');
// Snapshot: runtime
{const ls=new Map(),ctx={localStorage:{getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v)),removeItem:k=>ls.delete(k)},window:{AgendaSession:{getToken:()=>'tok-1'}},currentUser:{role:'ADMIN'},JSON,Date,Math,String,Number};
 const a=app.indexOf("const AGENDA_BOOT_SNAPSHOT_KEY"),b=app.indexOf("async function agendaBootRequest");vm.createContext(ctx);vm.runInContext('var currentUser=this.currentUser;'+app.slice(a,b).replace(/^let /m,'var ')+';this.save=agendaBootSnapshotSave;this.load=agendaBootSnapshotLoad;this.clear=agendaBootSnapshotClear;',ctx);
 ctx.save('getBootstrap|{"from":"a"}',{calendar:{events:[1]}});
 assert.equal(ctx.load('tok-1').data.calendar.events[0],1,'snapshot riletto con lo stesso token');
 assert.equal(ctx.load('tok-2'),null,'altro token: nessun dato');
 ctx.clear();assert.equal(ctx.load('tok-1'),null,'cancellato');
 ctx.currentUser.role='STORE';vm.runInContext('currentUser=this.currentUser',ctx);ctx.save('k',{a:1});assert.equal(ctx.load('tok-1'),null,'NEGOZIO: nessuna copia salvata');}
// Cache persistente su localStorage + evento di aggiornamento
{const ls=new Map(),events=[];const store={getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v)),removeItem:k=>ls.delete(k),get length(){return ls.size},key:i=>[...ls.keys()][i]??null};
 const cut=api.indexOf('const XLSX_CDN_URL=');
 const mk=()=>{const env={window:{AgendaAdminContext:null,dispatchEvent:e=>events.push(e)},localStorage:store,sessionStorage:{getItem(){return null},setItem(){},removeItem(){},get length(){return 0},key(){return null}},AbortController,Date,Map,Set,Promise,JSON,Error,Math,Number,String,console,clearTimeout,setTimeout,CustomEvent:class{constructor(n,o){this.type=n;this.detail=o?.detail}}};vm.createContext(env);vm.runInContext(api.slice(0,cut)+';this.makeApi=createAgendaApi;',env);return env};
 let version=1;const fetchFn=async(_u,o)=>({json:async()=>({ok:true,data:{v:version,action:JSON.parse(o.body).action}})});
 const e1=mk(),a1=e1.makeApi({endpoint:'https://example.invalid/x',fetchFn,getToken:()=>'tok'});
 assert.equal((await a1.request('getAgendaEvents',{force:false})).v,1);
 assert.ok([...ls.keys()].some(k=>k.startsWith('agenda.dm.fastcache.r29.')),'letture salvate in localStorage');
 // app chiusa e riaperta dopo ore: la copia non e' piu' fresca ma e' entro la finestra lunga
 for(const k of ls.keys()){const x=JSON.parse(ls.get(k));x.freshUntil=Date.now()-3*3600000;ls.set(k,JSON.stringify(x))}
 version=2;const e2=mk(),a2=e2.makeApi({endpoint:'https://example.invalid/x',fetchFn,getToken:()=>'tok'});
 const shown=await a2.request('getAgendaEvents',{force:false});
 assert.equal(shown.v,1,'riapertura: la sezione si mostra subito dalla copia locale');
 await new Promise(r=>setTimeout(r,30));
 assert.ok(events.some(e=>e.type==='agenda-data-refreshed'&&e.detail.action==='getAgendaEvents'),'dati cambiati in background: evento di aggiornamento');
 assert.equal((await a2.request('getAgendaEvents',{force:false})).v,2,'la richiesta successiva ha i dati nuovi');
 // nessun evento se i dati non cambiano
 events.length=0;for(const k of ls.keys()){const x=JSON.parse(ls.get(k));x.freshUntil=Date.now()-1000;ls.set(k,JSON.stringify(x))}
 const a3=mk().makeApi({endpoint:'https://example.invalid/x',fetchFn,getToken:()=>'tok'});await a3.request('getAgendaEvents',{force:false});await new Promise(r=>setTimeout(r,30));
 assert.ok(!events.some(e=>e.type==='agenda-data-refreshed'),'dati uguali: nessun ridisegno');
 // un altro token non vede la copia; ESCI la cancella
 const a4=mk().makeApi({endpoint:'https://example.invalid/x',fetchFn,getToken:()=>'altro'});version=9;assert.equal((await a4.request('getAgendaEvents',{force:false})).v,9,'altro utente: nessuna copia altrui');
 store.setItem('agenda.dm.fastcache.r29.altrotoken.x',JSON.stringify({value:1,staleUntil:Date.now()+1e7}));mk().makeApi({endpoint:'https://example.invalid/x',fetchFn,getToken:()=>'tok'});await new Promise(r=>setTimeout(r,10));assert.ok(!ls.has('agenda.dm.fastcache.r29.altrotoken.x'),'avvio: copie di altre sessioni eliminate');
 a3.clearCache();assert.ok(![...ls.keys()].some(k=>k.startsWith('agenda.dm.fastcache.')),'ESCI: copie locali cancellate');}
assert.ok(api.includes("const AGENDA_LONG_STALE_MS=12*3600000,AGENDA_LONG_STALE_ACTIONS=new Set(['getAgendaEvents','getReportData','getHolidayConsolidated','getHolidayReport','getHolidayConsolidatedReport','getStoreOvertimeCheck','getActionPlanReport','getRMCalendar'])")&&!/AGENDA_LONG_STALE_ACTIONS=new Set\([^)]*'getActionPlans'/.test(api),'finestra lunga solo per le sezioni di sola consultazione (non Action Plan, modificabili)');
assert.ok(app.includes("function agendaRefreshBusy(){if($('#modalRoot')?.children.length)return true;")&&app.includes("if(agendaRefreshBusy()){agendaPendingRefresh.add(a);return}")&&app.includes("actionPlanStoreDirty=false;agendaFlushPendingRefresh()}")&&app.includes("document.addEventListener('focusout',agendaFlushPendingRefresh)"),'nessun ridisegno con finestra aperta o campo in modifica: rinviato alla chiusura');
assert.ok(api.includes("saveDmHolidayQuadro:['calendar','audit']")&&api.includes("getDmHolidayPlanning:'calendar'"),'Ferie DM in cache, invalidata anche dal quadro');
// Formattatori: risultato identico
{const i=app.indexOf('(()=>{const nf='),j=app.indexOf('})();',i)+5,cases=[];const nums=[0,1234.5678,-0.004,NaN,1e6];const nopts=[undefined,{maximumFractionDigits:1},{minimumFractionDigits:1,maximumFractionDigits:1},{style:'currency',currency:'EUR',maximumFractionDigits:0}];const dates=[new Date(2026,11,18,9,5),new Date(NaN)];const dopts=[{day:'2-digit',month:'2-digit'},{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'},{timeZone:'Europe/Rome'},undefined];const sopts=[{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'},{timeZone:'Europe/Rome'},undefined];
 const run=o=>{for(const n of nums)for(const x of nopts)o.push(n.toLocaleString('it-IT',x));for(const d of dates){for(const x of dopts)o.push(d.toLocaleDateString('it-IT',x));for(const x of sopts)o.push(d.toLocaleString('it-IT',x))}};
 const N=Number.prototype.toLocaleString,D1=Date.prototype.toLocaleDateString,D2=Date.prototype.toLocaleString;const before=[];run(before);(0,eval)(app.slice(i,j));const after=[];run(after);
 Number.prototype.toLocaleString=N;Date.prototype.toLocaleDateString=D1;Date.prototype.toLocaleString=D2;
 assert.deepEqual(after,before,'formattatori riusati: stesso risultato');}
// Agenda: settimane fuori schermo non impaginate
assert.ok(css.includes('#agendaDmList .agenda-dm-week{content-visibility:auto;contain-intrinsic-size:auto 320px}'),'Agenda leggera sul telefono');
// Service worker: solo file dell'app, mai dati
assert.ok(sw.includes("if(url.origin!==self.location.origin)return;")&&!/script\.google/.test(sw.replace(/\/\*[\s\S]*?\*\//g,'')),'service worker: nessuna richiesta al backend intercettata');
assert.ok(sw.includes("if(req.method!=='GET')return;"),'service worker: solo letture GET');
assert.ok(sw.includes('function pageFromNetwork')&&sw.includes('PAGE_TIMEOUT_MS=4000'),'pagina sempre dalla rete se disponibile');
assert.ok(app.includes("location.protocol!=='https:')return;const go=()=>navigator.serviceWorker.register('./sw.js')"),'registrato solo su https');
console.log('PASS: velocita (login unico, riapertura immediata, cache locale, formattatori, service worker)');
