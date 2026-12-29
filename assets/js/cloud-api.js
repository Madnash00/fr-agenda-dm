
/* CONFIGURAZIONE: dopo il deploy di Apps Script incolla qui l'URL che termina con /exec */
const AGENDA_API_ENDPOINT='https://script.google.com/macros/s/AKfycbx5aIQzE7YEwyctRMtTHPMMOxVw3vpIq2YQeayCW8LiFvKQfGf-tT98DvTU5oAJONwt0w/exec';
const EXPECTED_BACKEND_BUILD='2026-12-29-action-plan-snowflake-v60';
const STORE_CALENDAR_POLICY=Object.freeze({id:'STORE_DM_CONTEXT_OWN_SM_WRITE_V6',scope:'DM_FULL',view:'STORE_DM_ONLY_OTHER_STORES_V3',contractVersion:6,editableTrack:'SM',hideOtherStoreStoreAuthored:true,protected:true});
class AgendaApiError extends Error{constructor(code,message,requestId){super(message||code);this.name='AgendaApiError';this.code=code;this.requestId=requestId||null}}
/* SESSIONE (richiesta 11/12/2026). Ogni scheda tiene la propria sessione in
   sessionStorage (due utenti diversi in due schede restano separati); l'ultima
   sessione aperta e' copiata anche in localStorage, cosi' se il telefono chiude
   l'app in background (o si apre una nuova scheda) l'utente rientra senza login.
   La sessione termina con ESCI, con la scadenza per inattivita' decisa dal backend
   (mobile 30 giorni, desktop 12 ore) o con il cambio password. */
const agendaClientKind=()=>{try{const n=globalThis.navigator||{},ua=String(n.userAgent||'');if(n.userAgentData&&n.userAgentData.mobile===true)return 'mobile';if(/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua))return 'mobile';if(/Macintosh/.test(ua)&&Number(n.maxTouchPoints)>1)return 'mobile'}catch(_){}return 'desktop'};
const AgendaSession={TOKEN_KEY:'agenda.dm.token',USER_KEY:'agenda.dm.user',PERSIST_KEY:'agenda.dm.session.v1',_token:'',_user:null,
 _readPersisted(){try{const raw=localStorage.getItem(this.PERSIST_KEY);if(!raw)return null;const x=JSON.parse(raw);return x&&typeof x.token==='string'&&x.token?x:null}catch(_){return null}},
 restore(){try{if(sessionStorage.getItem(this.TOKEN_KEY))return false}catch(_){if(this._token)return false}const x=this._readPersisted();if(!x)return false;this._token=x.token;this._user=x.user||null;try{sessionStorage.setItem(this.TOKEN_KEY,this._token);sessionStorage.setItem(this.USER_KEY,JSON.stringify(this._user))}catch(_){}return true},
 getToken(){try{return sessionStorage.getItem(this.TOKEN_KEY)||this._token||''}catch(_){return this._token||''}},
 getUser(){try{const stored=sessionStorage.getItem(this.USER_KEY);return stored?JSON.parse(stored):this._user}catch(_){return this._user}},
 setSession(token,user){this._token=String(token||'');this._user=user||null;try{sessionStorage.setItem(this.TOKEN_KEY,this._token);sessionStorage.setItem(this.USER_KEY,JSON.stringify(this._user))}catch(e){console.warn('Memoria Safari non disponibile: sessione valida fino alla chiusura della pagina.')}try{if(this._token)localStorage.setItem(this.PERSIST_KEY,JSON.stringify({token:this._token,user:this._user,saved_at:Date.now()}))}catch(_){}},
 clearSession(){const token=this.getToken();this._token='';this._user=null;try{sessionStorage.removeItem(this.TOKEN_KEY);sessionStorage.removeItem(this.USER_KEY)}catch(_){}try{const x=this._readPersisted();if(x&&token&&x.token===token)localStorage.removeItem(this.PERSIST_KEY)}catch(_){}}};
AgendaSession.restore();
const AGENDA_READ_CACHE_TTL=Object.freeze({
 getAgendaEvents:45000,getReportData:45000,getHolidayPlanning:60000,getHolidayPlanningAudit:0,getHolidayPeriods:30000,getHolidayReport:90000,getHolidayConsolidated:90000,getHolidayConsolidatedReport:120000,
 getStoreOvertimeCheck:120000,getActionPlans:90000,getActionPlanData:600000,getActionPlanDataStatus:0,getActionPlanReport:90000,getBriefings:30000,getHolidayConfirmations:0,getHolidayComments:0,getStoreArchive:0,getAuditBundle:45000,listStores:120000,listUsers:120000,getRegions:120000,
 getCalendar:30000,getStoreCalendarContext:0,getStoreMenuConfig:120000,getProfileMenuConfig:120000,getProfileDirectory:120000,getRMCalendar:45000,getDmHolidayPlanning:60000,getRMHolidayPlanning:60000,getRMHolidayReport:90000,getRMHolidayConsolidated:90000,getRMHolidayConsolidatedReport:120000,getRMOvertime:120000,getRMActionPlans:90000,getRMActionPlanReport:90000,getRMMulti:90000,getAccountLinks:30000
});
const AGENDA_CACHE_STALE_FACTOR=6;
const AGENDA_LONG_STALE_MS=12*3600000,AGENDA_LONG_STALE_ACTIONS=new Set(['getAgendaEvents','getReportData','getHolidayConsolidated','getHolidayReport','getHolidayConsolidatedReport','getStoreOvertimeCheck','getActionPlanReport','getRMCalendar']);
const AGENDA_NETWORK_ERROR_TEXT=(typeof navigator!=='undefined'&&/iPhone|iPad|iPod/i.test(navigator.userAgent||''))?'Connessione al servizio non riuscita. Su iPhone apri l’app con Safari, verifica la connessione e riprova.':'Connessione al servizio non riuscita. Verifica la connessione e riprova.';
/* Tempi massimi per richiesta (Apps Script a freddo puo' impiegare 30-40 s). */
const AGENDA_READ_TIMEOUT_MS=45000,AGENDA_LOGIN_TIMEOUT_MS=45000,AGENDA_WRITE_TIMEOUT_MS=90000;
const AGENDA_CACHE_DOMAIN_BY_READ=Object.freeze({
 getCalendar:'calendar',getStoreCalendarContext:'calendar',getAgendaEvents:'calendar',getReportData:'calendar',
 getHolidayPlanning:'holiday',getHolidayPlanningAudit:'audit',getHolidayPeriods:'holidayPeriods',getHolidayReport:'holiday',getHolidayConsolidated:'holidayConsolidated',getHolidayConsolidatedReport:'holidayConsolidated',
 getStoreOvertimeCheck:'overtime',getActionPlans:'actionPlan',getActionPlanData:'actionPlan',getActionPlanDataStatus:'audit',getActionPlanReport:'actionPlan',getBriefings:'briefing',getHolidayConfirmations:'audit',getHolidayComments:'audit',getStoreArchive:'directory',
 getAuditLog:'audit',getExportLog:'audit',getAuditBundle:'audit',listStores:'directory',listUsers:'directory',getRegions:'directory',getStoreMenuConfig:'directory',getProfileDirectory:'directory',getRMCalendar:'calendar',getDmHolidayPlanning:'calendar',getRMHolidayPlanning:'holiday',getRMHolidayReport:'holiday',getRMHolidayConsolidated:'holidayConsolidated',getRMHolidayConsolidatedReport:'holidayConsolidated',getRMOvertime:'overtime',getRMActionPlans:'actionPlan',getRMActionPlanReport:'actionPlan',getBootstrap:'directory',getAccountLinks:'directory'
});
const AGENDA_CACHE_INVALIDATION_BY_WRITE=Object.freeze({
 createEvent:['calendar','audit'],updateEvent:['calendar','audit'],deleteEvent:['calendar','audit'],setStoreVisitVisibility:['calendar','audit'],
 saveDmHolidayPlan:['calendar','audit'],addCompanyClosure:['calendar','audit'],removeCompanyClosure:['calendar','audit'],saveDmHolidayQuadro:['calendar','audit'],
 saveHolidayPeriods:['holidayPeriods','audit'],importStoreWeeklyRevenue:['holiday','audit'],createHolidayEmployee:['holiday','audit'],copyHolidayEmployeesFromPreviousYear:['holiday','audit'],updateHolidayEmployee:['holiday','audit'],saveHolidayEmployeeOrder:['holiday','audit'],deleteHolidayEmployee:['holiday','audit'],saveHolidayPlanBatch:['holiday','audit'],
 importHolidayConsolidated:['holidayConsolidated','audit'],importStoreOvertimeCheck:['overtime','audit'],importStoreManagerOvertime:['overtime','audit'],importPersonnelWorkHoursYtd:['overtime','actionPlan','audit'],saveActionPlan:['actionPlan','audit'],closeActionPlan:['actionPlan','audit'],saveActionPlanEsito:['actionPlan','audit'],deleteActionPlan:['actionPlan','audit'],createBriefing:['briefing','audit'],updateBriefingDate:['briefing','audit'],deleteBriefing:['briefing','audit'],completeBriefing:['briefing','audit'],commentBriefing:['briefing','audit'],reopenBriefing:['briefing','audit'],confirmHolidayPlan:['audit'],resendHolidayConfirmation:['audit'],commentHolidayPlan:['audit'],sendHolidayCommentEmail:['audit'],sendBriefingCommentEmail:['briefing','audit'],recordExport:['audit'],
 createAdmin:['directory','audit'],saveStoreMenuConfig:['directory','audit'],saveProfileMenuConfig:['directory','audit'],saveAccountLinks:['directory','audit'],setProfileAdminFlag:['directory','audit'],createStore:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],updateStore:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],hideStoreForMe:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],unhideStoreForMe:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],mergeDuplicateStores:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],deactivateStore:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],resetStorePassword:['directory','audit'],updateRegion:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit'],commitStoreImport:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit']
});
const AGENDA_SOFT_BUSY_ACTIONS=new Set(['getCalendar','getStoreCalendarContext','getAgendaEvents','getReportData','getHolidayPlanning','getHolidayPlanningAudit','getHolidayPeriods','getHolidayReport','getHolidayConsolidated','getHolidayConsolidatedReport','getStoreOvertimeCheck','getActionPlans','getActionPlanData','getActionPlanDataStatus','getActionPlanReport','getBriefings','getAuditBundle','listStores','listUsers','getRegions','getProfileDirectory','getRMCalendar','getRMHolidayPlanning','getRMHolidayReport','getRMHolidayConsolidated','getRMHolidayConsolidatedReport','getRMOvertime','getRMActionPlans','getRMActionPlanReport','createEvent','updateEvent','deleteEvent','saveHolidayPlanBatch','saveActionPlan']);
function createAgendaApi({endpoint,fetchFn=globalThis.fetch,getToken=()=>'',onSessionExpired=()=>{}}={}){
 const responseCache=new Map(),inflight=new Map(),inflightControllers=new Set(),domainGenerations=new Map(),pendingWrites=new Map(),scheduledRefreshes=new Set(),PERSIST_PREFIX='agenda.dm.fastcache.r29.';let requestEpoch=0;
 /* VELOCITA' 18/12/2026: la copia delle letture resta anche dopo la chiusura
    dell'app (localStorage, legata al token: ESCI o sessione scaduta la cancellano).
    Le sezioni di consultazione si mostrano subito dalla copia anche se vecchia di
    qualche ora e si aggiornano da sole quando arrivano i dati nuovi. */
 const store=(()=>{try{const k='agenda.dm.probe';localStorage.setItem(k,'1');localStorage.removeItem(k);return localStorage}catch(_){try{return sessionStorage}catch(__){return null}}})();
 /* All'avvio: via le copie di altre sessioni (es. utente precedente sullo stesso PC) e quelle scadute. */
 const sweepPersistent=()=>{if(!store)return;try{const mine=PERSIST_PREFIX+tokenScope()+'.',now=Date.now(),drop=[];for(let i=0;i<store.length;i++){const k=store.key(i);if(!k||!k.startsWith('agenda.dm.fastcache.'))continue;if(!k.startsWith(mine)){drop.push(k);continue}try{const x=JSON.parse(store.getItem(k)||'null');if(!x||Number(x.staleUntil||0)<=now)drop.push(k)}catch(_){drop.push(k)}}drop.forEach(k=>store.removeItem(k))}catch(_){}};
 const generation=domain=>domainGenerations.get(domain)||0;
 const bumpGeneration=domain=>domainGenerations.set(domain,generation(domain)+1);
 const trackWrite=(domain,promise)=>{let group=pendingWrites.get(domain);if(!group){group=new Set();pendingWrites.set(domain,group)}group.add(promise)};
 const readActions=new Set(['health','getSession','getBootstrap','getPrefetchBundle','getCalendar','getStoreCalendarContext','getAgendaEvents','getReportData','getAuditLog','getExportLog','getAuditBundle','getHolidayPlanning','getHolidayPlanningAudit','getHolidayPeriods','getHolidayReport','getHolidayConsolidated','getHolidayConsolidatedReport','getStoreOvertimeCheck','getActionPlans','getActionPlanData','getActionPlanDataStatus','getActionPlanReport','getBriefings','listStores','listUsers','getRegions','getStoreMenuConfig','getProfileMenuConfig','getProfileDirectory','getRMCalendar','getDmHolidayPlanning','getRMHolidayPlanning','getRMHolidayReport','getRMHolidayConsolidated','getRMHolidayConsolidatedReport','getRMOvertime','getRMActionPlans','getRMActionPlanReport','getRMMulti','getAccountLinks']);
 const stableValue=value=>Array.isArray(value)?value.map(stableValue):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stableValue(value[k])])):value;
 const stableKey=(action,payload)=>action+'|'+JSON.stringify(stableValue(payload));
 const smallHash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
 const tokenScope=()=>smallHash(String(getToken()||'guest'));
 const persistentKey=key=>PERSIST_PREFIX+tokenScope()+'.'+smallHash(key);
 const domainOf=action=>AGENDA_CACHE_DOMAIN_BY_READ[action]||'misc';
 const readPersistent=key=>{if(!store)return null;try{const raw=store.getItem(persistentKey(key));if(!raw)return null;const x=JSON.parse(raw);if(!x||Number(x.staleUntil||x.expires||0)<=Date.now()){store.removeItem(persistentKey(key));return null}return x}catch(_){return null}};
 const prunePersistent=(max=48)=>{if(!store)return;try{const prefix=PERSIST_PREFIX+tokenScope()+'.',keys=[];for(let i=0;i<store.length;i++){const k=store.key(i);if(k&&k.startsWith(prefix))keys.push(k)}if(keys.length<=max)return;const items=keys.map(k=>{try{const x=JSON.parse(store.getItem(k)||'null');return [k,Number(x?.storedAt)||0]}catch(_){return [k,0]}});items.sort((a,b)=>b[1]-a[1]);items.slice(max).forEach(([k])=>store.removeItem(k))}catch(_){}};
 const writePersistent=(key,action,value,freshUntil,staleUntil)=>{if(!store)return;const raw=JSON.stringify({value,freshUntil,staleUntil,domain:domainOf(action),storedAt:Date.now()});if(raw.length>1200000)return;try{store.setItem(persistentKey(key),raw);prunePersistent()}catch(_){try{prunePersistent(12);store.setItem(persistentKey(key),raw)}catch(__){}}};
 const clearPersistent=domain=>{if(!store)return;try{const prefix=PERSIST_PREFIX+tokenScope()+'.',keys=[];for(let i=0;i<store.length;i++){const k=store.key(i);if(!k||!k.startsWith(prefix))continue;if(!domain){keys.push(k);continue}try{const x=JSON.parse(store.getItem(k)||'null');if(x?.domain===domain)keys.push(k)}catch(_){keys.push(k)}}keys.forEach(k=>store.removeItem(k))}catch(_){}};
 const clearAllPersistent=()=>{if(!store)return;try{const keys=[];for(let i=0;i<store.length;i++){const k=store.key(i);if(k?.startsWith(PERSIST_PREFIX))keys.push(k)}keys.forEach(k=>store.removeItem(k))}catch(_){}};
 const clearCache=domain=>{if(!domain){requestEpoch++;inflightControllers.forEach(c=>c.abort());inflightControllers.clear();inflight.clear();scheduledRefreshes.clear();pendingWrites.clear();responseCache.clear();domainGenerations.clear();clearAllPersistent();return}bumpGeneration(domain);for(const [k,v] of responseCache)if(v?.domain===domain)responseCache.delete(k);clearPersistent(domain)};
 const invalidateForWrite=action=>(AGENDA_CACHE_INVALIDATION_BY_WRITE[action]||[]).forEach(clearCache);
 const refreshStale=(key,action,data)=>{
  if(scheduledRefreshes.has(key)||inflight.has(key+'|forced'))return;
  const scheduledEpoch=requestEpoch,scheduledToken=String(getToken()||''),domain=domainOf(action),scheduledGeneration=generation(domain);
  scheduledRefreshes.add(key);
  setTimeout(()=>{
   scheduledRefreshes.delete(key);
   if(requestEpoch!==scheduledEpoch||String(getToken()||'')!==scheduledToken||generation(domain)!==scheduledGeneration)return;
   request(action,{...data,__silent:true,__force:true,__background:true}).catch(()=>{});
  },0)
 };
 const remember=(action,key,value,ttl)=>{const freshUntil=Date.now()+ttl,staleUntil=freshUntil+(AGENDA_LONG_STALE_ACTIONS.has(action)?AGENDA_LONG_STALE_MS:Math.max(30000,ttl*(AGENDA_CACHE_STALE_FACTOR-1))),entry={value,freshUntil,staleUntil,domain:domainOf(action)};responseCache.set(key,entry);writePersistent(key,action,value,freshUntil,staleUntil);return value};
 async function request(action,data={}){
  if(!endpoint||endpoint.includes('INCOLLA_URL_'))throw new AgendaApiError('API_UNAVAILABLE','Configura AGENDA_API_ENDPOINT nell\'index.html.');
  const silent=!!data.__silent,force=!!data.__force,background=!!data.__background,explicitTtl=Number(data.__cacheTtl),payload={...data},sessionToken=String(getToken()||''),startedEpoch=requestEpoch;
  const assertCurrentSession=()=>{if(startedEpoch!==requestEpoch||String(getToken()||'')!==sessionToken)throw new AgendaApiError('STALE_SESSION','Richiesta della sessione precedente ignorata.')};
  delete payload.__silent;delete payload.__force;delete payload.__background;delete payload.__cacheTtl;delete payload.__timeout;delete payload.__staleRetry;if(window.AgendaAdminContext?.admin_mode){payload.admin_mode=true;payload.target_dm_id=window.AgendaAdminContext.target_dm_id;}
  const isRead=readActions.has(action),domain=domainOf(action),writeDomains=isRead?[]:(AGENDA_CACHE_INVALIDATION_BY_WRITE[action]||[]),ttl=action==='getStoreCalendarContext'?0:Number.isFinite(explicitTtl)?Math.max(0,explicitTtl):(AGENDA_READ_CACHE_TTL[action]||0);
  // Reads wait for pending writes in their own domain, not unrelated actions.
  if(isRead){const pending=pendingWrites.get(domain);if(pending?.size){await Promise.allSettled([...pending]);assertCurrentSession()}}
  else if(action!=='login')writeDomains.forEach(clearCache);
  const readGeneration=generation(domain),key=isRead?smallHash(sessionToken)+'|'+stableKey(action,payload)+'|v'+readGeneration:null,now=Date.now(),inflightKey=isRead?key+(force?'|forced':''):null;
  if(isRead&&force)payload.__server_force=true;
  if(isRead&&!force&&ttl>0){
   const hit=responseCache.get(key);if(hit){if(hit.freshUntil>now)return hit.value;if(hit.staleUntil>now){refreshStale(key,action,data);return hit.value}}
   const disk=readPersistent(key);if(disk){const entry={value:disk.value,freshUntil:Number(disk.freshUntil||disk.expires||0),staleUntil:Number(disk.staleUntil||disk.expires||0),domain:disk.domain||domainOf(action)};responseCache.set(key,entry);if(entry.freshUntil>now)return entry.value;if(entry.staleUntil>now){refreshStale(key,action,data);return entry.value}}
  }
  if(isRead&&inflight.has(inflightKey))return inflight.get(inflightKey);
  const emitBusy=!silent&&!background&&!AGENDA_SOFT_BUSY_ACTIONS.has(action);const emitPageLoad=isRead&&!silent&&!background;
  /* Ogni richiesta ha un tempo massimo: prima una risposta mai arrivata lasciava
     l'app ferma su CARICAMENTO DATI. Le letture riprovano una volta (al secondo
     colpo Apps Script ha di solito la cache pronta); le scritture mai, perche'
     potrebbero essere gia' state registrate. */
  /* anche se fetch o json ignorano l'annullamento, l'attesa termina */
  const raceAbort=(p,signal)=>signal?Promise.race([p,new Promise((_,rej)=>{if(signal.aborted)rej(new Error('aborted'));else signal.addEventListener('abort',()=>rej(new Error('aborted')),{once:true})})]):p;
  const timeoutMs=Number(data.__timeout)||(isRead?AGENDA_READ_TIMEOUT_MS:action==='login'?AGENDA_LOGIN_TIMEOUT_MS:AGENDA_WRITE_TIMEOUT_MS),attempts=isRead?2:1;let controller=null;
  const task=(async()=>{
   if(emitBusy&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('agenda-busy-start',{detail:{action}}));if(emitPageLoad&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('agenda-page-loading-start',{detail:{action}}));
   try{
    let body;
    for(let attempt=1;;attempt++){
     controller=typeof AbortController!=='undefined'?new AbortController():null;if(controller&&isRead)inflightControllers.add(controller);
     let timedOut=false,cancelled=false;const timer=controller?setTimeout(()=>{timedOut=true;controller.abort()},timeoutMs):null;
     if(controller)controller.signal.addEventListener('abort',()=>{if(!timedOut)cancelled=true});
     try{
      let response;try{response=await raceAbort(fetchFn(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token:sessionToken,...payload}),redirect:'follow',...(controller?{signal:controller.signal}:{})}),controller?.signal)}catch(_){assertCurrentSession();if(cancelled)throw new AgendaApiError('STALE_SESSION','Richiesta annullata.');const e=timedOut?new AgendaApiError('API_UNAVAILABLE',isRead?'Il servizio non risponde. Riprova tra qualche istante.':'Il servizio non ha confermato in tempo: aggiorna la sezione per verificare se il salvataggio è avvenuto prima di riprovare.'):new AgendaApiError('API_UNAVAILABLE',AGENDA_NETWORK_ERROR_TEXT);e.timeout=timedOut;e.retryable=true;throw e}
      assertCurrentSession();try{body=await raceAbort(response.json(),controller?.signal)}catch(_){assertCurrentSession();if(cancelled)throw new AgendaApiError('STALE_SESSION','Richiesta annullata.');const e=new AgendaApiError('API_UNAVAILABLE',timedOut?'Il servizio non risponde. Riprova tra qualche istante.':'Risposta API non valida.');e.timeout=timedOut;e.retryable=timedOut;throw e}
      break;
     }catch(e){if(!(e?.retryable&&attempt<attempts))throw e}
     finally{clearTimeout(timer);if(controller)inflightControllers.delete(controller)}
    }
    assertCurrentSession();
    if(!body?.ok){const err=new AgendaApiError(body?.error?.code||'API_ERROR',body?.error?.message||'Errore API.',body?.requestId);if(err.code==='SESSION_EXPIRED'){clearCache();onSessionExpired()}throw err}
    if(isRead&&generation(domain)!==readGeneration){
     if(Number(data.__staleRetry||0)<2)return request(action,{...data,__force:true,__silent:true,__staleRetry:Number(data.__staleRetry||0)+1});
     throw new AgendaApiError('STALE_READ','I dati sono cambiati durante il caricamento. Aggiorna la sezione.');
    }
    if(isRead&&ttl>0){const prev=background?responseCache.get(key):null;remember(action,key,body.data,ttl);if(prev&&typeof window!=='undefined'){let changed=true;try{changed=JSON.stringify(prev.value)!==JSON.stringify(body.data)}catch(_){}if(changed)try{window.dispatchEvent(new CustomEvent('agenda-data-refreshed',{detail:{action,payload}}))}catch(_){}}}
    if(!isRead&&action!=='login')invalidateForWrite(action);
    return body.data;
   }finally{if(emitBusy&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('agenda-busy-end',{detail:{action}}));if(emitPageLoad&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('agenda-page-loading-end',{detail:{action}}))}
  })();
  if(isRead)inflight.set(inflightKey,task);else for(const d of writeDomains)trackWrite(d,task);
  try{return await task}finally{
   if(isRead){if(inflight.get(inflightKey)===task)inflight.delete(inflightKey)}
   else for(const d of writeDomains){const group=pendingWrites.get(d);group?.delete(task);if(group&&!group.size)pendingWrites.delete(d)}
  }
 }
 function prime(action,data,value,ttlOverride,snapshot){if(value===undefined||value===null)return;/* dati presi prima di un salvataggio dello stesso ambito: non metterli in cache */if(snapshot&&(snapshot.get(domainOf(action))||0)!==generation(domainOf(action)))return;const payload={...(data||{})};delete payload.__silent;delete payload.__force;delete payload.__background;delete payload.__cacheTtl;const ttl=Math.max(1000,Number(ttlOverride)||AGENDA_READ_CACHE_TTL[action]||60000),key=tokenScope()+'|'+stableKey(action,payload)+'|v'+generation(domainOf(action));remember(action,key,value,ttl)}
 setTimeout(sweepPersistent,0);
 return{request,prime,generations:()=>new Map(domainGenerations),clearCache,clearDomain:clearCache,login:(username,password,extra)=>request('login',{username,password,client:agendaClientKind(),...(extra&&typeof extra==='object'?extra:{})}),logout:()=>request('logout',{})}
}
const XLSX_CDN_URL='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
let xlsxLoaderPromise=null;
function ensureXlsx(){if(typeof XLSX!=='undefined')return Promise.resolve(XLSX);if(xlsxLoaderPromise)return xlsxLoaderPromise;xlsxLoaderPromise=new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src=XLSX_CDN_URL;sc.async=true;sc.onload=()=>typeof XLSX!=='undefined'?resolve(XLSX):reject(new Error('Motore Excel non disponibile.'));sc.onerror=()=>reject(new Error('Impossibile caricare il motore Excel.'));document.head.appendChild(sc)}).catch(err=>{xlsxLoaderPromise=null;throw err});return xlsxLoaderPromise}
const HEADER_MAP=new Map([['nome negozio','name'],['negozio','name'],['name','name'],['email','email'],['email negozio','email'],['e-mail','email'],['e-mail negozio','email'],['mail negozio','email'],['id','username'],['username','username'],['login','username'],['pw','password'],['password','password'],['regione','region'],['region','region'],['codice negozio','store_code'],['codice','store_code'],['store code','store_code']]);
function cleanHeader(v){return String(v??'').trim().toLocaleLowerCase('it-IT').replace(/\s+/g,' ')}
function normalizeImportHeaders(headers){return headers.map(h=>HEADER_MAP.get(cleanHeader(h))||'')}
function normalizeImportRows(matrix){if(!Array.isArray(matrix)||!matrix.length)throw new Error('File vuoto');const headers=matrix[0],keys=normalizeImportHeaders(headers),idIndex=headers.findIndex(h=>cleanHeader(h)==='id');for(const req of ['name','email','username','password','region'])if(!keys.includes(req))throw new Error(`Colonna obbligatoria mancante: ${req==='name'?'Negozio':req==='username'?'ID':req==='password'?'PW':req==='region'?'Regione':req}`);return matrix.slice(1).filter(r=>r.some(v=>String(v??'').trim()!=='')).map((r,i)=>{const o={row:i+2};keys.forEach((k,j)=>{if(k)o[k]=String(r[j]??'').trim()});if(idIndex>=0){const id=String(r[idIndex]??'').trim();o.username=id;o.store_code=id}return o})}
async function parseStoreWorkbook(file){await ensureXlsx();const data=await file.arrayBuffer(),wb=XLSX.read(data,{type:'array'}),sh=wb.Sheets[wb.SheetNames[0]];return normalizeImportRows(XLSX.utils.sheet_to_json(sh,{header:1,raw:false,defval:''}))}
window.AgendaSession=AgendaSession;window.parseStoreWorkbook=parseStoreWorkbook;window.agendaCloudApi=createAgendaApi({endpoint:AGENDA_API_ENDPOINT,getToken:()=>AgendaSession.getToken(),onSessionExpired:()=>{AgendaSession.clearSession();try{window.dispatchEvent(new CustomEvent('agenda-session-expired'))}catch(_){}}});window.dispatchEvent(new Event('agenda-cloud-ready'));
