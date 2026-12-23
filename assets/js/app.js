
'use strict';
/* VELOCITA' (18/12/2026): toLocaleString/toLocaleDateString creano un formattatore
   Intl a ogni chiamata, e nelle tabelle lunghe (Agenda, report, audit) sono migliaia.
   Qui si riusa lo stesso formattatore per le stesse opzioni: risultato identico
   (stessa specifica ECMA-402), solo i casi equivalenti; tutto il resto passa
   all'implementazione originale. */
(()=>{const nf=new Map(),df=new Map(),N=Number.prototype.toLocaleString,DD=Date.prototype.toLocaleDateString,DS=Date.prototype.toLocaleString;
 const plain=o=>o===undefined||(o!==null&&typeof o==='object'&&!Array.isArray(o)),key=(l,o)=>l+'|'+(o?JSON.stringify(o):'');
 const hasDate=o=>!!o&&('weekday' in o||'year' in o||'month' in o||'day' in o),hasTime=o=>!!o&&('hour' in o||'minute' in o||'second' in o||'dayPeriod' in o||'fractionalSecondDigits' in o),styled=o=>!!o&&('dateStyle' in o||'timeStyle' in o);
 const dtf=(l,o)=>{const k=key(l,o);let f=df.get(k);if(!f){f=new Intl.DateTimeFormat(l,o);df.set(k,f)}return f};
 try{Number.prototype.toLocaleString=function(l,o){if(typeof l==='string'&&plain(o)){const k=key(l,o);let f=nf.get(k);if(!f){try{f=new Intl.NumberFormat(l,o)}catch(_){return N.call(this,l,o)}nf.set(k,f)}return f.format(this)}return N.apply(this,arguments)};
  Date.prototype.toLocaleDateString=function(l,o){if(typeof l==='string'&&plain(o)&&hasDate(o)&&!hasTime(o)&&!styled(o)){try{return dtf(l,o).format(this)}catch(_){}}return DD.apply(this,arguments)};
  Date.prototype.toLocaleString=function(l,o){if(typeof l==='string'&&plain(o)&&(hasDate(o)||hasTime(o))&&!styled(o)){try{return dtf(l,o).format(this)}catch(_){}}return DS.apply(this,arguments)};
 }catch(_){}
})();
const SEED=JSON.parse(document.getElementById('seed-data').textContent);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let calendarRangeFreshUntil=new Map();
// r39 · periodi ferie condivisi dal backend, mai salvati come configurazione locale autoritativa.
const holidayPeriodYears=new Map(),holidayPeriodLoads=new Map();
let holidayPeriodEditingYear=null,holidayPeriodLevel='high',holidayPeriodDirty=false,holidayPeriodSaving=false,holidayPeriodDragging=null;
let storeVisitsVisibleToStores=true,storeVisitsVisibilityReady=false;
let rmCalendarFitActive=false;
let rmAdminOriginalUser=null;let rmAdminSelectedDmId='';let profileMenuConfig=null; let app=null, currentUser=null, anchorMonday=null, sortState={key:'visits',dir:-1}, alertSortState={key:'daysSinceLastVisit',dir:-1}, reportCache=null, calendarLocked=true, calendarZoom=100, calendarAutoFit=false, calendarRegionSelection=new Set(), calendarStoreSelection=new Set(), holidayPlanningCache=null, holidayReportCache=null, holidayConsolidatedCache=null, holidayConsolidatedReportCache=null, overtimeCheckCache=null, holidayPlanQueue=new Map(), holidayPlanTimer=null, actionPlanCache=null, actionPlanReportCache=null, actionPlanDraftObjectives=[], actionPlanDraftStoreId=null, storeCalendarDirectory=[], storeCalendarContract=null, agendaPrefetchStarted=false, calendarStoreStatsYear=null, calendarStoreStatsByStore=new Map(), calendarStoreStatsLoading=null, calendarStoreStatsRefreshTimer=null, calendarInitialTodayFocusPending=true, storeMenuConfig=null, profileDirectory=null, rmSelectedDmId='', rmCalendarDmId='', rmCalendarView='month', rmCalendarAnchorDate='', rmCalendarCache=null, rmHolidayReportCache=null, rmHolidayConsolidatedCache=null, rmHolidayConsolidatedReportCache=null, rmHolidayPlanningCache=null, rmOvertimeCache=null, rmActionPlansCache=null, rmActionReportCache=null;
const PASTEL_COLORS=['#E7DDE7','#DCE7F0','#DDE9DF','#F1E4CC','#EADBD5','#D8E8E5','#E4DEF0','#EFDBDF','#D9E3EA','#E7E3D7','#D4E7E0','#EADCCF','#D9DFE9','#E1E8D4','#EFDDD2','#DCE4D2','#E4D9EB','#D5E5E9','#EDE1C9','#E1DCDD','#D8E7D3','#EFD8D0','#D7E1EF','#E6E1CE','#DAD5E7','#D4E5DC','#EAD9D1','#D9E6F2','#E9E0D4','#DDE0D5','#E8DADF','#D4E0E7'];
const MONTHS=['GENNAIO','FEBBRAIO','MARZO','APRILE','MAGGIO','GIUGNO','LUGLIO','AGOSTO','SETTEMBRE','OTTOBRE','NOVEMBRE','DICEMBRE'];
const DAYS=['DOM','LUN','MAR','MER','GIO','VEN','SAB'];
const typeMeta={STORE_VISIT:{abbr:'SV',cls:'sv',label:'Store Visit'},SM_HOLIDAY:{abbr:'F',cls:'f',label:'Ferie Store Manager'},SM_REST:{abbr:'R',cls:'r',label:'Riposo Store Manager'},SM_TRANSFER:{abbr:'T',cls:'r',label:'Trasferta SM'},DM_HOLIDAY:{abbr:'F',cls:'dm',label:'Ferie District Manager'},DM_OFFICE:{abbr:'<svg class="ev-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8 8 2.8 14 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 7.2V13.5h3V10h2v3.5h3V7.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',text:'SEDE',cls:'dm-office',label:'Sede'},CALL_DISTRICT:{abbr:'<svg class="ev-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 1.8 6.3 4.4c.3.4.3 1-.1 1.4l-1 1c.8 1.6 2.2 3 3.8 3.8l1-1c.4-.4 1-.4 1.4-.1l2.6 2.1c.4.3.5 1 .1 1.4l-1.2 1.3c-.5.5-1.3.7-2 .4C6.6 13.4 2.6 9.4 1.3 5.1c-.2-.7 0-1.5.5-2l1.3-1.2c.3-.4 1-.4 1.1-.1z" fill="currentColor"/></svg>',text:'CALL',cls:'call-district',label:'Call Distretto'},DISTRICT_MEETING:{abbr:'<svg class="ev-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.6S3.4 9.9 3.4 6.4a4.6 4.6 0 0 1 9.2 0c0 3.5-4.6 8.2-4.6 8.2z" fill="currentColor"/><circle cx="8" cy="6.3" r="1.8" fill="#fff"/></svg>',text:'RIUNIONE',cls:'district-meeting',label:'Riunione Distretto'},SMART_WORKING:{abbr:'<svg class="sw-icon" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="3.5" width="10" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M1.5 12h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',text:'SW',cls:'smart-working',label:'Smartworking'},NOTE:{abbr:'N',cls:'note',label:'Nota'}};
function cloneSeed(){return JSON.parse(JSON.stringify(SEED))}
function ensureRegionColors(){if(!app)return;app.regionColors=app.regionColors||{};const regs=[...new Set((app.stores||[]).map(s=>String(s.region||'').trim()).filter(Boolean))].sort();regs.forEach((r,i)=>{if(!app.regionColors[r]){const first=(app.stores||[]).find(s=>s.region===r&&s.color);app.regionColors[r]=first?.color||PASTEL_COLORS[i%PASTEL_COLORS.length]}})}
function regionColor(region){ensureRegionColors();const r=String(region||'').trim();if(!r)return '#ECEFF1';if(!app.regionColors[r])app.regionColors[r]=PASTEL_COLORS[Object.keys(app.regionColors).length%PASTEL_COLORS.length];return app.regionColors[r]}
function storeColor(st){return regionColor(st?.region)}
function colorPickerHtml(id,value,label='Colore regione'){const v=value||PASTEL_COLORS[0];return `<label>${esc(label)}<div class="color-palette">${PASTEL_COLORS.map(c=>`<button type="button" class="color-swatch ${c.toLowerCase()===String(v).toLowerCase()?'selected':''}" data-color="${c}" data-target="${id}" style="background:${c}" title="${c}"></button>`).join('')}</div><div class="color-picker-line"><input id="${id}" type="color" value="${v}"><span class="muted">Scegli un pastello o un colore personalizzato</span></div></label>`}
function wireColorPicker(id){const input=$(`#${id}`);if(!input)return;$$(`.color-swatch[data-target="${id}"]`).forEach(b=>b.onclick=()=>{input.value=b.dataset.color;$$(`.color-swatch[data-target="${id}"]`).forEach(x=>x.classList.toggle('selected',x===b))});input.oninput=()=>$$(`.color-swatch[data-target="${id}"]`).forEach(x=>x.classList.toggle('selected',x.dataset.color.toLowerCase()===input.value.toLowerCase()))}
function updateCalendarLockUI(){const b=$('#calendarLockBtn');if(!b)return;b.textContent=calendarLocked?'🔒 Bloccato':'🔓 Modifica attiva';b.classList.toggle('unlocked',!calendarLocked);b.setAttribute('aria-pressed',String(calendarLocked));$('#calendarCard')?.classList.toggle('calendar-locked',calendarLocked);$('#mobileAgenda')?.classList.toggle('calendar-locked',calendarLocked);if($('#newVisitBtn')){const nv=$('#newVisitBtn');nv.disabled=calendarLocked;nv.title=calendarLocked?'Calendario bloccato: sbloccalo dalla pagina Calendario per creare una Store Visit':'';nv.setAttribute('aria-label',calendarLocked?'Nuova Store Visit (calendario bloccato)':'Nuova Store Visit')}}
function sourceEventSignature(e){return `${e.source_cell||''}|${e.event_date||''}|${e.event_type||''}|${e.store_id??'DM'}|${e.raw_text||''}`}
async function upgradeStateIfNeeded(){const target=Number(SEED.dataRevision||0),cur=Number(app?.dataRevision||0);if(cur>=target)return false;for(const ss of SEED.stores){const st=app.stores.find(x=>x.id===ss.id);if(st&&!st.color)st.color=ss.color}const localEvents=app.events.filter(e=>!e.source_key);const previous=new Map(app.events.filter(e=>e.source_key).map(e=>[sourceEventSignature(e),e]));const used=new Set(localEvents.map(e=>Number(e.id)));let next=Math.max(0,...app.events.map(e=>Number(e.id)||0),...SEED.events.map(e=>Number(e.id)||0))+1;const sourceEvents=SEED.events.map(src=>{const e=JSON.parse(JSON.stringify(src)),old=previous.get(sourceEventSignature(src));if(old&&!used.has(Number(old.id)))e.id=Number(old.id);else if(used.has(Number(e.id)))e.id=next++;used.add(Number(e.id));return e});app.events=[...sourceEvents,...localEvents];app.dataRevision=target;app.migrationReport=JSON.parse(JSON.stringify(SEED.migrationReport));app.nextIds=app.nextIds||{};app.nextIds.event=Math.max(0,...app.events.map(e=>Number(e.id)||0))+1;app.nextIds.store=Math.max(Number(app.nextIds.store)||0,...app.stores.map(x=>Number(x.id)||0))+1;app.nextIds.user=Math.max(Number(app.nextIds.user)||0,...app.users.map(x=>Number(x.id)||0))+1;await dbSet('state',app);return true}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(msg,isError=false){const t=$('#toast');t.textContent=msg;t.className='toast show'+(isError?' error':'');clearTimeout(toast._t);toast._t=setTimeout(()=>t.className='toast',2600)}
function isoDate(d){const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`}
function parseDate(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function mondayOf(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()), day=x.getDay()||7;x.setDate(x.getDate()-day+1);return x}
function isoWeekInfo(date){const d=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()));const day=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-day);const y=d.getUTCFullYear();const start=new Date(Date.UTC(y,0,1));const w=Math.ceil((((d-start)/86400000)+1)/7);return {year:y,week:w}}
const IT_FIXED_HOLIDAYS={'01-01':'Capodanno','01-06':'Epifania','04-25':'Festa della Liberazione','05-01':'Festa del Lavoro','06-02':'Festa della Repubblica','08-15':'Ferragosto','11-01':'Ognissanti','12-08':'Immacolata Concezione','12-25':'Natale','12-26':'Santo Stefano'};
const itEasterCache=new Map();
function itEasterSunday(year){if(itEasterCache.has(year))return itEasterCache.get(year);const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1,date=new Date(year,month-1,day);itEasterCache.set(year,date);return date}
function itHolidayName(date){if(!date||typeof date.getTime!=='function'||isNaN(date.getTime()))return'';const pad=n=>String(n).padStart(2,'0'),key=pad(date.getMonth()+1)+'-'+pad(date.getDate());if(IT_FIXED_HOLIDAYS[key])return IT_FIXED_HOLIDAYS[key];if(key==='10-04'&&date.getFullYear()>=2026)return 'San Francesco d\'Assisi';const easter=itEasterSunday(date.getFullYear());if(date.getMonth()===easter.getMonth()&&date.getDate()===easter.getDate())return'Pasqua';const monday=new Date(easter.getFullYear(),easter.getMonth(),easter.getDate()+1);if(date.getMonth()===monday.getMonth()&&date.getDate()===monday.getDate())return'Lunedì dell\'Angelo';return''}
const IT_HOLIDAY_SHORT={'Festa della Liberazione':'Liberazione','Festa del Lavoro':'Festa Lavoro','Festa della Repubblica':'Repubblica','Immacolata Concezione':'Immacolata','Santo Stefano':'S. Stefano',"Lunedì dell'Angelo":'Lunedì Angelo'};
function itHolidayShort(name){return IT_HOLIDAY_SHORT[name]||name}
window.itHolidayName=itHolidayName;
function isoMonday(year,week){const jan4=new Date(year,0,4);const m=mondayOf(jan4);return addDays(m,(week-1)*7)}
/* Settimana commerciale Miroglio (richiesta 10/12/2026): W01 e' la settimana
   (lunedi-domenica) che contiene il 1 gennaio, poi si conta in avanti. L'ultima
   settimana parziale dell'anno e' la W53, che coincide con la W01 dell'anno dopo
   (es. W53 2026 = W01 2027 = 28/12/2026-03/01/2027). */
function commercialWeekInfo(date){const y=date.getFullYear(),start=mondayOf(new Date(y,0,1)),d=new Date(y,date.getMonth(),date.getDate());return {year:y,week:Math.floor(Math.round((d-start)/86400000)/7)+1}}
function weeksInYear(y){return isoWeekInfo(new Date(y,11,28)).week}
function fmtDate(s){const d=typeof s==='string'?parseDate(s):s;return d.toLocaleDateString('it-IT',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'})}
function uid(){return Math.random().toString(36).slice(2)+Date.now().toString(36)}








const STORE_MENU_ELIGIBLE_PAGES=Object.freeze(['calendar','holidays','holidayconsolidated','overtimecheck','actionplans','briefing']);
const STORE_MENU_PAGE_META=Object.freeze({
 calendar:{label:'Calendario',group:'AGENDA DM',description:'Calendario operativo del negozio'},
 holidays:{label:'Planning Ferie',group:'FERIE NEGOZI',description:'Planning ferie del team'},
 holidayconsolidated:{label:'Ferie Consolidate',group:'FERIE NEGOZI',description:'Consultazione ferie consolidate'},
 overtimecheck:{label:'Check Straordinari Negozi',group:'STRAORDINARI NEGOZI',description:'Straordinari, malattia e infortunio'},
 actionplans:{label:'Action Plan',group:'ACTION PLAN',description:'Gestione Action Plan del negozio'},
 briefing:{label:'Briefing',group:'BRIEFING',description:'Briefing col team: prenotazione e resoconto'}
});
function defaultStoreMenuConfig(){const enabled={};STORE_MENU_ELIGIBLE_PAGES.forEach(k=>enabled[k]=true);return {version:1,eligible_pages:[...STORE_MENU_ELIGIBLE_PAGES],enabled,enabled_pages:[...STORE_MENU_ELIGIBLE_PAGES],updated_at:''}}
function normalizeStoreMenuConfig(raw){const base=defaultStoreMenuConfig(),src=raw?.enabled&&typeof raw.enabled==='object'?raw.enabled:raw?.enabled_pages;if(Array.isArray(src)){const set=new Set(src.map(String));STORE_MENU_ELIGIBLE_PAGES.forEach(k=>base.enabled[k]=set.has(k))}else if(src&&typeof src==='object'){STORE_MENU_ELIGIBLE_PAGES.forEach(k=>{if(Object.prototype.hasOwnProperty.call(src,k))base.enabled[k]=!!src[k]})}base.enabled_pages=STORE_MENU_ELIGIBLE_PAGES.filter(k=>base.enabled[k]);base.updated_at=String(raw?.updated_at||'');return base}
function setStoreMenuConfig(raw){storeMenuConfig=normalizeStoreMenuConfig(raw||null);return storeMenuConfig}
function isSuperAdmin(){return currentUser?.profile_role==='ADMIN'||!!currentUser?.admin_enabled}
/* PERIODI FERIE: ADMIN e DM, ognuno per il proprio distretto. */
function canEditHolidayPeriods(){return isSuperAdmin()||currentUser?.role==='ADMIN'}
function isRetailManager(){return currentUser?.profile_role==='RM'||currentUser?.role==='RM'}
function profileRoleLabel(role){const r=String(role||'').toUpperCase();if(r==='SUPER_ADMIN')return 'ADMIN';if(r==='ADMIN')return 'DM';if(r==='STORE')return 'NEGOZIO';return r||'—'}
function storePageEnabled(page){if(currentUser?.role!=='STORE')return true;const cfg=storeMenuConfig||defaultStoreMenuConfig();return STORE_MENU_ELIGIBLE_PAGES.includes(String(page))&&cfg.enabled[String(page)]!==false}
function firstEnabledStorePage(){return STORE_MENU_ELIGIBLE_PAGES.find(storePageEnabled)||''}
function applyStoreMenuVisibility(){
 if(isRetailManager())return;
 const isStore=currentUser?.role==='STORE';
 $$('[data-store-menu-key]').forEach(el=>el.classList.toggle('hidden',isStore&&!storePageEnabled(el.dataset.storeMenuKey)));
 if(!isStore){
  ['store-overtime','action-plans','briefing'].forEach(name=>$(`.nav-section[data-nav-section="${name}"]`)?.classList.remove('hidden'));
  return
 }
 $$('.nav-section').forEach(section=>{
  if(section.classList.contains('admin-only')||section.classList.contains('super-admin-only')){section.classList.add('hidden');return}
  const visible=[...section.querySelectorAll('.nav-btn[data-page]')].some(btn=>!btn.classList.contains('hidden')&&!btn.classList.contains('admin-only')&&!btn.classList.contains('super-admin-only'));
  section.classList.toggle('hidden',!visible)
 });
}
const PROFILE_MENU_GROUPS={
 RM:[['rm-calendar','RETAIL MANAGER',[['rmcalendar','Overview DM'],['dmholidays','Ferie DM']]],['rm-supervision','SUPERVISIONE',[['rmholidays','Report Ferie'],['rmovertime','Check Straordinari'],['rmactionplans','Action Plan']]],['links','COLLEGAMENTI',[['link-teamsystem','TEAM SYSTEM'],['link-wop','WOP'],['link-stockmonitor','STOCK MONITOR'],['link-sfstool','SFS TOOL'],['link-dmdashboard','DM DASHBOARD'],['link-visualdashboard','VISUAL DASHBOARD'],['link-sfsdashboard','SFS DASHBOARD']]]],
 DM:[['agenda','AGENDA DM',[['calendar','Calendario'],['agenda','Agenda'],['dmoverview','Overview DM'],['dmholidays','Ferie DM'],['report','Report Agenda']]],['store-holidays','FERIE NEGOZI',[['holidays','Planning Ferie'],['holidayperiods','Periodi Negozi'],['holidayconsolidated','Ferie Consolidate'],['holidayreport','Report Ferie']]],['store-overtime','STRAORDINARI NEGOZI',[['overtimecheck','Check Straordinari']]],['action-plans','ACTION PLAN',[['actionplans','Action Plan'],['actionplanreport','Report Action Plan']]],['briefing','BRIEFING',[['briefing','Briefing']]],['settings','IMPOSTAZIONI',[['stores','Negozi'],['users','Account'],['audit','Audit & Export']]],['links','COLLEGAMENTI',[['link-teamsystem','TEAM SYSTEM'],['link-wop','WOP'],['link-stockmonitor','STOCK MONITOR'],['link-sfstool','SFS TOOL'],['link-dmdashboard','DM DASHBOARD'],['link-visualdashboard','VISUAL DASHBOARD'],['link-sfsdashboard','SFS DASHBOARD']]]],
 NEGOZIO:[['agenda','AGENDA DM',[['calendar','Calendario']]],['store-holidays','FERIE NEGOZI',[['holidays','Planning Ferie'],['holidayconsolidated','Ferie Consolidate']]],['store-overtime','STRAORDINARI NEGOZI',[['overtimecheck','Check Straordinari']]],['action-plans','ACTION PLAN',[['actionplans','Action Plan']]],['briefing','BRIEFING',[['briefing','Briefing']]],['links','COLLEGAMENTI',[['link-teamsystem','TEAM SYSTEM'],['link-wopstore','WOP · calendario']]]]
};
/* Voci tecnicamente disponibili ma spente ad oggi: attivabili, non attive. Stessa
   regola del backend; serve anche quando il backend non conosce ancora la voce. */
const PROFILE_MENU_DEFAULT_OFF={RM:{'link-sfsdashboard':true}};
function profileMenuDefaultOn(role,key){return !PROFILE_MENU_DEFAULT_OFF[role]?.[key]}
/* Gestione Profili · cosa vede e cosa fa ogni profilo, sezione per sezione.
   Le frasi descrivono i permessi applicati dal backend, non solo il menu: se un
   permesso cambia nel codice, va cambiata anche la frase corrispondente. */
const PROFILE_INFO={
 RM:{nome:'RETAIL MANAGER',chi:'Supervisiona tutti i District Manager. Consulta i dati di ogni distretto senza modificarli: l’unica scrittura ammessa sono le chiusure aziendali.',
  confronto:['Vede i dati di tutti i DM, mentre ogni DM vede i propri negozi.','Non inserisce eventi, ferie, piani o importazioni: sono funzioni del DM e del negozio.','Con il flag ADMIN può entrare in Modalità ADMIN su un DM; anche lì non modifica le ferie dei DM.'],
  escluse:[['Calendario, Agenda e Report Agenda','li gestisce ogni DM sul proprio calendario'],['Planning Ferie e Action Plan in modifica','li compilano negozio e DM'],['Negozi, Account, Audit & Export','impostazioni del DM e dell’ADMIN']]},
 DM:{nome:'DISTRICT MANAGER',chi:'Gestisce il proprio distretto: calendario, negozi, ferie e straordinari dei negozi, action plan. Vede i negozi a lui abbinati, compresi quelli condivisi con altri DM.',
  confronto:['Modifica solo i propri dati: eventi, ferie DM e piani scritti da altri DM sono in sola lettura.','Rispetto al negozio importa i file (ferie consolidate, straordinari) e consulta i report.','Rispetto al RM opera sul proprio distretto, ma non consulta il registro modifiche di Ferie DM.'],
  escluse:[['Gestione Profili, Parametri','riservati all’ADMIN'],['Registro modifiche Ferie DM','riservato a RM e ADMIN'],['Creazione dei profili DM, RM e SM','riservata all’ADMIN']]},
 NEGOZIO:{nome:'NEGOZIO',chi:'Account del punto vendita. Lavora solo sul proprio negozio e vede le informazioni che i DM abbinati condividono con lui.',
  confronto:['Compila il Planning Ferie dei propri dipendenti: il DM lo consulta e ne vede le modifiche.','Inserisce riposi, ferie e trasferte della SM; le Store Visit le inserisce il DM.','Non importa file e non vede report, altri negozi o impostazioni.'],
  escluse:[['Agenda, Overview DM, Ferie DM, Report Agenda','funzioni dei DM'],['Report Ferie e Report Action Plan','report di distretto'],['Impostazioni','DM e ADMIN']]}
};
const PROFILE_SECTION_INFO={
 'RM|rmcalendar':{vede:'Attività di tutti i DM per giorno, settimana o mese: SV, ferie con le ore, call e note. Filtro per DM.',fa:'Consulta.',nonfa:'Non inserisce né modifica eventi.'},
 'RM|dmholidays':{vede:'Quadro e planning ferie di tutti i DM, chiusure aziendali e registro modifiche.',fa:'Inserisce e rimuove le chiusure aziendali.',nonfa:'Non modifica ore né quadro di alcun DM.'},
 'RM|rmholidays':{vede:'Planning e ferie consolidate dei negozi di tutti i DM, come li caricano i DM.',fa:'Consulta e filtra per DM.',nonfa:'Non modifica il planning dei negozi e non importa file.'},
 'RM|rmovertime':{vede:'Check straordinari dei negozi di tutti i DM, con lo stesso dettaglio del DM.',fa:'Consulta e filtra per DM.',nonfa:'Non importa file.'},
 'RM|rmactionplans':{vede:'Action Plan e OBJ di tutti i DM, filtro Tutti DM.',fa:'Scarica il PDF.',nonfa:'Non apre i piani in modifica e non ne crea.'},
 'DM|calendar':{vede:'SV, note, call e proprie ferie su tutti i propri negozi; SV degli altri DM sui negozi condivisi.',fa:'Inserisce e modifica SV, note, call e ferie (ore obbligatorie).',nonfa:'Non modifica eventi di altri DM; i giustificativi SM li inserisce il negozio.'},
 'DM|agenda':{vede:'Elenco cronologico delle proprie attività.',fa:'Consulta e filtra.',nonfa:'—'},
 'DM|dmoverview':{vede:'Attività di tutti i DM, come il RM.',fa:'Consulta.',nonfa:'Non modifica eventi altrui.'},
 'DM|dmholidays':{vede:'Quadro e planning ferie di tutti i DM e le chiusure aziendali.',fa:'Modifica solo la propria riga (ore e quadro); inserisce e rimuove chiusure.',nonfa:'Non modifica le ferie degli altri DM e non vede il registro modifiche.'},
 'DM|report':{vede:'Report delle attività di agenda per negozio e periodo.',fa:'Consulta.',nonfa:'—'},
 'DM|holidays':{vede:'Planning ferie dei dipendenti di ogni negozio, vista Tutti, registro attività dei negozi.',fa:'Consulta e controlla le modifiche dei negozi.',nonfa:'Non modifica il planning: lo compila il negozio.'},
 'DM|holidayperiods':{vede:'Calendario annuale degli alert ferie del proprio distretto (giallo alto presidio, rosso team completo).',fa:'Assegna e salva gli alert, che i suoi negozi vedono nel Planning Ferie; importa il fatturato settimanale dei propri negozi.',nonfa:'Non modifica gli alert di altri distretti.'},
 'DM|holidayconsolidated':{vede:'Ferie consolidate per negozio e dipendente.',fa:'Importa il file delle ferie consolidate.',nonfa:'—'},
 'DM|holidayreport':{vede:'Report di smaltimento ferie per negozio.',fa:'Consulta.',nonfa:'—'},
 'DM|overtimecheck':{vede:'Check straordinari per negozio e dipendente.',fa:'Importa i file di straordinari e ore lavorate.',nonfa:'—'},
 'DM|actionplans':{vede:'Action Plan dei propri negozi e quelli degli altri DM sui negozi condivisi.',fa:'Crea, modifica ed elimina i propri piani.',nonfa:'Non modifica i piani scritti da altri DM.'},
 'DM|actionplanreport':{vede:'Report degli Action Plan e degli obiettivi.',fa:'Consulta e scarica il PDF.',nonfa:'—'},
 'DM|briefing':{vede:'Calendario annuale dei briefing dei propri negozi (rosso prenotato, verde effettuato), analisi per mese con i negozi mancanti, storico dei resoconti.',fa:'Legge i resoconti, li commenta e scarica il PDF; riapre al negozio la modifica di un resoconto commentato; elimina i briefing.',nonfa:'Non prenota e non compila i briefing: li gestisce il negozio.'},
 'DM|stores':{vede:'I propri negozi, con l’icona dei DM abbinati.',fa:'Crea e modifica negozi; un codice LOGIN già esistente viene abbinato, non duplicato.',nonfa:'—'},
 'DM|users':{vede:'Gli account del distretto.',fa:'Consulta.',nonfa:'La creazione di profili DM, RM e SM è riservata all’ADMIN.'},
 'DM|audit':{vede:'Registro operazioni ed esportazioni del distretto.',fa:'Consulta.',nonfa:'—'},
 'NEGOZIO|calendar':{vede:'Calendario del proprio negozio e info varie; le SV dei DM abbinati, se il DM le rende visibili.',fa:'Inserisce riposi, ferie e trasferte della SM.',nonfa:'Non inserisce SV e non modifica eventi dei DM.'},
 'NEGOZIO|holidays':{vede:'Dipendenti, quadro e planning del proprio negozio, con i periodi di presidio indicati dall’ADMIN.',fa:'Inserisce dipendenti, ore residue e proiettate, ore giornaliere.',nonfa:'Non vede altri negozi.'},
 'NEGOZIO|holidayconsolidated':{vede:'Ferie consolidate del proprio negozio caricate dal DM.',fa:'Consulta.',nonfa:'Non importa file.'},
 'NEGOZIO|overtimecheck':{vede:'Check straordinari del proprio negozio.',fa:'Consulta.',nonfa:'Non importa file.'},
 'NEGOZIO|actionplans':{vede:'Action Plan del proprio negozio.',fa:'Compila gli Action Plan del negozio.',nonfa:'Non vede i piani di altri negozi.'},
 'NEGOZIO|briefing':{vede:'Calendario annuale dei propri briefing, storico dei resoconti e commenti del DM.',fa:'Prenota, sposta e cancella i briefing; compila il resoconto (presenti, temi, note) e scarica il PDF.',nonfa:'Non vede i briefing di altri negozi; non modifica un resoconto commentato dal DM, salvo riapertura del DM.'}
};
const PROFILE_LINK_INFO={'link-teamsystem':'Gestionale TeamSystem','link-wop':'Pianificazione WOP','link-wopstore':'Calendario WOP del negozio, in sola lettura','link-stockmonitor':'Monitor delle giacenze','link-sfstool':'Strumento SFS','link-dmdashboard':'Dashboard del DM','link-visualdashboard':'Dashboard Power BI Visual','link-sfsdashboard':'Dashboard Power BI SFS'};
const PROFILE_ADMIN_INFO={chi:'Ha sempre tutte le funzioni dei DM, che non si possono spegnere, più le funzioni di amministrazione. Un DM o un RM con il flag ADMIN ottiene le stesse funzioni.',
 esclusive:[['Periodi Ferie','fissa i periodi di presidio mostrati ai negozi nel Planning Ferie'],['Gestione Profili','decide le voci attive per RM, DM e NEGOZIO'],['Parametri','configura i parametri dell’applicazione'],['Account','crea i profili DM, RM e SM, reimposta password, attiva e disattiva'],['Registro modifiche Ferie DM','consulta tutte le modifiche alle ferie dei DM, come il RM']]};
function normalizeProfileMenuClient(raw){const result={};for(const [role,groups] of Object.entries(PROFILE_MENU_GROUPS)){result[role]={};groups.forEach(g=>g[2].forEach(([key])=>{const v=raw?.enabled?.[role]?.[key];result[role][key]=v===undefined?profileMenuDefaultOn(role,key):v!==false}))}return result}
function profileMenuAllowed(page){if(isSuperAdmin())return true;const role=isRetailManager()?'RM':currentUser?.role==='STORE'?'NEGOZIO':'DM';const v=profileMenuConfig?.enabled?.[role]?.[page];return v===undefined?profileMenuDefaultOn(role,page):v!==false}
let profileMenuTab='DM';
/* ECCEZIONI PER UTENTE: bozza modificata in pagina e salvata con il pulsante
   della maschera, insieme alle scelte dei profili. Vuota = nessuna eccezione. */
let profileOverridesDraft=null;const profileOverrideUser={};
function profileOverrideLabel(r,u){return r==='NEGOZIO'?`${u.code?u.code+' · ':''}${u.name}${u.dm?' · '+u.dm:''}`:`${u.name}${u.admin?' · flag ADMIN':''}`}
function profileOverrideCount(id){return Object.keys(profileOverridesDraft?.[id]?.items||{}).length}
function profileOverrideProfileOn(r,key){const cb=document.querySelector(`[data-profile-key="${r}|${key}"]`);return cb?cb.checked:!!normalizeProfileMenuClient(profileMenuConfig)[r]?.[key]}
function renderProfileExceptionsBox(r){
 const host=document.querySelector(`[data-override-box="${r}"]`);if(!host)return;
 const dir=profileMenuConfig?.user_directory?.[r]||[],nome=PROFILE_INFO[r]?.nome||r;
 if(!dir.length){host.innerHTML=`<h4>Eccezioni per utente</h4><p class="profile-exc-note">Nessun utente attivo con il profilo ${esc(nome)}.</p>`;return}
 const sel=dir.some(u=>u.id===profileOverrideUser[r])?profileOverrideUser[r]:'',con=dir.filter(u=>profileOverrideCount(u.id));
 let html=`<h4>Eccezioni per utente</h4><p class="profile-exc-note">Accendi o spegni una voce solo per un utente: l’eccezione prevale sulla scelta del profilo ${esc(nome)}, nel menu e nell’accesso.</p>`
  +(con.length?`<div class="profile-exc-chips">${con.map(u=>`<button type="button" class="profile-exc-chip${u.id===sel?' active':''}" data-override-pick="${r}|${esc(u.id)}">${esc(profileOverrideLabel(r,u))}<b>${profileOverrideCount(u.id)}</b></button>`).join('')}</div>`:'<p class="profile-exc-note">Nessuna eccezione per questo profilo.</p>')
  +`<label class="profile-exc-select"><span>Utente</span><select data-override-user="${r}"><option value="">Scegli un utente…</option>${dir.map(u=>`<option value="${esc(u.id)}" ${u.id===sel?'selected':''}>${esc(profileOverrideLabel(r,u))}${profileOverrideCount(u.id)?` (${profileOverrideCount(u.id)} eccez.)`:''}</option>`).join('')}</select></label>`;
 if(sel){
  const u=dir.find(x=>x.id===sel),items=profileOverridesDraft?.[sel]?.items||{};
  if(u.admin)html+=`<p class="profile-exc-warn">Ha il flag ADMIN: vede sempre tutte le sezioni e le eccezioni non gli si applicano.</p>`;
  html+=`<div class="profile-exc-groups">${PROFILE_MENU_GROUPS[r].map(([,label,pages])=>`<div class="profile-exc-group"><strong>${esc(label)}</strong>${pages.map(([k,n])=>{const v=items[k],pOn=profileOverrideProfileOn(r,k),eff=v===undefined?pOn:v;
   return `<div class="profile-exc-row${v!==undefined?' is-exception':''}${eff?'':' is-off'}"><span class="profile-exc-name"><span>${esc(n)}</span><small data-override-profile="${r}|${k}">Profilo: ${pOn?'attiva':'spenta'}</small></span><select data-override-item="${r}|${esc(sel)}|${k}" aria-label="${esc(n)} per ${esc(u.name)}"><option value="" ${v===undefined?'selected':''}>Come profilo</option><option value="on" ${v===true?'selected':''}>Attiva per lui/lei</option><option value="off" ${v===false?'selected':''}>Spenta per lui/lei</option></select></div>`}).join('')}</div>`).join('')}</div>`
   +(Object.keys(items).length?`<button type="button" class="btn small" data-override-clear="${r}|${esc(sel)}">Togli le eccezioni di ${esc(u.name)}</button>`:'');
 }
 host.innerHTML=html;
 host.querySelector('[data-override-user]').onchange=e=>{profileOverrideUser[r]=e.target.value;renderProfileExceptionsBox(r)};
 host.querySelectorAll('[data-override-pick]').forEach(b=>b.onclick=()=>{profileOverrideUser[r]=b.dataset.overridePick.split('|')[1];renderProfileExceptionsBox(r)});
 host.querySelectorAll('[data-override-item]').forEach(el=>el.onchange=()=>{const [role,id,key]=el.dataset.overrideItem.split('|');profileOverridesDraft=profileOverridesDraft||{};const cur=profileOverridesDraft[id]||{profile:role,items:{}};
  if(el.value==='')delete cur.items[key];else cur.items[key]=el.value==='on';
  if(Object.keys(cur.items).length)profileOverridesDraft[id]=cur;else delete profileOverridesDraft[id];renderProfileExceptionsBox(role)});
 const clr=host.querySelector('[data-override-clear]');if(clr)clr.onclick=()=>{const [role,id]=clr.dataset.overrideClear.split('|');delete profileOverridesDraft[id];renderProfileExceptionsBox(role)};
}
function profileMenuItemMarkup(role,key,name,state){
 const link=key.startsWith('link-'),info=link?{vede:PROFILE_LINK_INFO[key]||'',fa:'Apre il collegamento in una nuova scheda.'}:(PROFILE_SECTION_INFO[role+'|'+key]||{});
 const on=!!state[role][key],attivabile=!profileMenuDefaultOn(role,key);
 const righe=[['Vede',info.vede],['Fa',info.fa],['Non fa',info.nonfa]].filter(([,t])=>t&&t!=='—');
 return `<div class="profile-item${on?' is-on':''}" data-profile-item="${role}|${key}"><label class="profile-item-head"><span class="profile-item-name">${esc(name)}${attivabile?'<span class="profile-badge" title="Disponibile per questo profilo ma spenta ad oggi">ATTIVABILE</span>':''}</span><span class="store-menu-switch"><input type="checkbox" data-profile-key="${role}|${key}" ${on?'checked':''} aria-label="${esc(name)} · ${esc(role)}"><span></span></span></label>${righe.length?`<dl class="profile-item-info">${righe.map(([k,t])=>`<dt>${k}</dt><dd>${esc(t)}</dd>`).join('')}</dl>`:''}</div>`;
}
function profileMenuCounts(role,state){const keys=PROFILE_MENU_GROUPS[role].flatMap(g=>g[2].map(x=>x[0]));return {on:keys.filter(k=>state[role][k]).length,tot:keys.length}}
function renderStoreMenuSettings(){
 if(!isSuperAdmin())return;const host=$('#storeMenuSettingsList');if(!host)return;
 const state=normalizeProfileMenuClient(profileMenuConfig),ruoli=[...Object.keys(PROFILE_MENU_GROUPS),'ADMIN'];
 if(profileOverridesDraft===null)profileOverridesDraft=JSON.parse(JSON.stringify(profileMenuConfig?.user_overrides||{}));
 if(!ruoli.includes(profileMenuTab))profileMenuTab='DM';
 const tab=r=>{const c=r==='ADMIN'?null:profileMenuCounts(r,state);return `<button type="button" class="profile-tab${r===profileMenuTab?' active':''}" data-profile-tab="${r}" role="tab" aria-selected="${r===profileMenuTab}">${esc(r==='ADMIN'?'ADMIN':PROFILE_INFO[r].nome)}<small data-profile-count="${r}">${c?`${c.on}/${c.tot} attive`:'tutte le funzioni'}</small></button>`};
 const elenco=(titolo,righe)=>righe.length?`<div class="profile-box"><h4>${titolo}</h4><ul>${righe.map(([a,b])=>`<li>${b?`<strong>${esc(a)}</strong> · ${esc(b)}`:esc(a)}</li>`).join('')}</ul></div>`:'';
 const pannello=r=>{
  if(r==='ADMIN')return `<div class="profile-panel${r===profileMenuTab?'':' hidden'}" data-profile-panel="ADMIN"><div class="profile-intro"><h3>ADMIN</h3><p>${esc(PROFILE_ADMIN_INFO.chi)}</p></div>${elenco('Funzioni esclusive dell’ADMIN',PROFILE_ADMIN_INFO.esclusive)}<div class="store-menu-settings-note">Il profilo ADMIN non è configurabile: le sue sezioni sono sempre attive.</div></div>`;
  const info=PROFILE_INFO[r];
  return `<div class="profile-panel${r===profileMenuTab?'':' hidden'}" data-profile-panel="${r}"><div class="profile-intro"><h3>${esc(info.nome)}</h3><p>${esc(info.chi)}</p></div>`
   +elenco('Rispetto agli altri profili',info.confronto.map(t=>[t,'']))
   +`<div class="profile-groups">${PROFILE_MENU_GROUPS[r].map(([group,label,pages])=>`<section class="profile-section"><label class="store-menu-setting profile-section-head"><span><strong>${esc(label)}</strong><small>Intera sezione</small></span><span class="store-menu-switch"><input type="checkbox" data-profile-section="${r}|${group}" ${pages.every(([k])=>state[r][k])?'checked':''}><span></span></span></label>${pages.map(([k,n])=>profileMenuItemMarkup(r,k,n,state)).join('')}</section>`).join('')}</div>`
   +`<div class="profile-box profile-exc" data-override-box="${r}"></div>`
   +elenco('Non disponibile per questo profilo',info.escluse)+'</div>';
 };
 host.innerHTML=`<div class="profile-tabs" role="tablist">${ruoli.map(tab).join('')}</div>${ruoli.map(pannello).join('')}`;
Object.keys(PROFILE_MENU_GROUPS).forEach(renderProfileExceptionsBox);
 host.querySelectorAll('[data-profile-tab]').forEach(b=>b.onclick=()=>{profileMenuTab=b.dataset.profileTab;host.querySelectorAll('[data-profile-tab]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-selected',String(x===b))});host.querySelectorAll('[data-profile-panel]').forEach(p=>p.classList.toggle('hidden',p.dataset.profilePanel!==profileMenuTab))});
 const aggiorna=role=>{const st={[role]:{}};host.querySelectorAll(`[data-profile-key^="${role}|"]`).forEach(x=>{const k=x.dataset.profileKey.split('|')[1];st[role][k]=x.checked;x.closest('.profile-item')?.classList.toggle('is-on',x.checked)});const c=profileMenuCounts(role,st),el=host.querySelector(`[data-profile-count="${role}"]`);if(el)el.textContent=`${c.on}/${c.tot} attive`;PROFILE_MENU_GROUPS[role].forEach(([g,,pages])=>{const head=host.querySelector(`[data-profile-section="${role}|${g}"]`);if(head)head.checked=pages.every(([k])=>st[role][k])});renderProfileExceptionsBox(role)};
 host.querySelectorAll('[data-profile-section]').forEach(el=>el.onchange=()=>{const [role,group]=el.dataset.profileSection.split('|');PROFILE_MENU_GROUPS[role].find(x=>x[0]===group)[2].forEach(([key])=>{const cb=host.querySelector(`[data-profile-key="${role}|${key}"]`);if(cb)cb.checked=el.checked});aggiorna(role)});
 host.querySelectorAll('[data-profile-key]').forEach(el=>el.onchange=()=>aggiorna(el.dataset.profileKey.split('|')[0]));
}
async function saveStoreMenuSettings(){if(!isSuperAdmin())return;const enabled={};Object.keys(PROFILE_MENU_GROUPS).forEach(role=>enabled[role]={});document.querySelectorAll('[data-profile-key]').forEach(el=>{const [role,key]=el.dataset.profileKey.split('|');enabled[role][key]=el.checked});try{const saved=await window.agendaCloudApi.request('saveProfileMenuConfig',{enabled,user_overrides:profileOverridesDraft||{}});profileMenuConfig=saved;profileOverridesDraft=null;renderStoreMenuSettings();toast('Gestione profili aggiornata')}catch(err){toast(err.message||'Salvataggio non riuscito',true)}}
let appParametersCache=null;
async function loadAppParameters(){
 if(!isSuperAdmin())return;
 const input=$('#overtimeBudgetPct'),status=$('#appParametersStatus');
 if(!input)return;
 if(status)status.textContent='Caricamento parametro…';
 try{
  const data=await window.agendaCloudApi.request('getAppParameters',{__force:true});
  appParametersCache=data;
  input.value=String(data.overtime_budget_pct??2);
  if(status)status.textContent='Budget attuale: '+Number(data.overtime_budget_pct??2).toLocaleString('it-IT',{maximumFractionDigits:2})+'%';
 }catch(err){if(status)status.textContent='Impossibile caricare il parametro: '+(err.message||'Errore');toast(err.message||'Parametro non disponibile',true)}
}
async function saveAppParameters(e){
 e.preventDefault();if(!isSuperAdmin())return;
 const input=$('#overtimeBudgetPct'),btn=$('#saveAppParametersBtn'),status=$('#appParametersStatus');
 const raw=String(input.value||'').trim().replace(',','.'),n=Number(raw);
 if(!raw||!Number.isFinite(n)||n<0||n>100||Math.round(n*100)/100!==n){toast('Inserisci un budget tra 0 e 100, massimo due decimali',true);return}
 btn.disabled=true;if(status)status.textContent='Salvataggio…';
 try{
  const data=await window.agendaCloudApi.request('saveAppParameters',{overtime_budget_pct:n});
  appParametersCache=data;input.value=String(data.overtime_budget_pct);
  if(status)status.textContent='Budget salvato: '+Number(data.overtime_budget_pct).toLocaleString('it-IT',{maximumFractionDigits:2})+'%';
  window.agendaCloudApi?.clearCache?.();
  overtimeCheckCache=null;
  toast('Budget straordinari aggiornato');
 }catch(err){if(status)status.textContent='Salvataggio non riuscito';toast(err.message||'Impossibile salvare il budget',true)}
 finally{btn.disabled=false}
}
/* Una voce riservata resta riservata anche quando la sua sezione serve al
   negozio: Overview DM vive sotto AGENDA DM, e senza questo veniva rimessa
   in chiaro qui, pur portando a una pagina che switchPage gia' rifiutava. */
function applyProfileMenuVisibility(){if(!currentUser||isSuperAdmin())return;$$('.nav-btn[data-page]').forEach(btn=>{if(currentUser.role==='STORE'&&['agenda','report','holidayreport','actionplanreport'].includes(btn.dataset.page)){btn.classList.add('hidden');return}if(btn.classList.contains('super-admin-only'))return;if(currentUser.role==='STORE'&&btn.classList.contains('admin-only')){btn.classList.add('hidden');return}if(currentUser.role==='STORE'||isRetailManager()||currentUser.profile_role==='DM')btn.classList.toggle('hidden',!profileMenuAllowed(btn.dataset.page))});$$('.nav-section').forEach(section=>{if(section.classList.contains('admin-only')&&currentUser.role!=='ADMIN')return;if(section.classList.contains('rm-only')&&!isRetailManager())return;if(section.classList.contains('super-admin-only'))return;const children=[...section.querySelectorAll('.nav-btn[data-page]')];if(children.length&&children.every(el=>el.classList.contains('hidden')))section.classList.add('hidden')});applyProfileLinkVisibility()}
/* Collegamenti in fondo al menu: un collegamento previsto per il profilo e'
   visibile se la sua voce e' attiva in Gestione Profili, nascosto se e' spenta.
   Quelli non previsti per il profilo restano governati dalle regole di ruolo. */
function applyProfileLinkVisibility(){if(!currentUser||isSuperAdmin())return;const role=isRetailManager()?'RM':currentUser.role==='STORE'?'NEGOZIO':'DM';const previsti=new Set((PROFILE_MENU_GROUPS[role]||[]).flatMap(g=>g[2].map(x=>x[0])).filter(k=>k.startsWith('link-')));$$('[data-profile-link]').forEach(b=>{const k=b.dataset.profileLink;if(previsti.has(k))b.classList.toggle('hidden',!profileMenuAllowed(k))})}
function showStoreNoAccessPage(){$$('.page').forEach(x=>x.classList.remove('active'));$('#page-store-noaccess')?.classList.add('active');$$('.nav-btn[data-page]').forEach(x=>x.classList.remove('active'));$('#pageEyebrow').textContent='NEGOZIO';$('#pageTitle').textContent='Nessuna funzione abilitata'}
function emptyCloudCache(){return {version:1,stores:[],users:[],events:[],audit:[],exports:[],regions:[],regionColors:{},migrationReport:{source:'Google Sheets / Apps Script'},nextIds:{store:1,user:1,event:1,audit:1,export:1},dataRevision:1}}
/* DMDASHBOARD: gli account esistenti mantengono l'indirizzo originale, eccetto quattro profili.
   Il timestamp dei nuovi account proviene dal backend, non da cache locali o ID presunti. */
const DM_DASHBOARD_URL_NEW='https://claude.ai/artifact/SXLxWz4S2AZxMYdoyRijNu?sk=wLpBgQwQok2enP0Jgs-xWA';
const DM_DASHBOARD_NEW_ACCOUNTS_FROM='2026-11-03T13:01:00.000Z';
const DM_DASHBOARD_SPECIAL_NAMES=new Set([
 'brunella cucciniello','salvatore salierno','fabio nicosia','veronica giuntini'
]);
function dmDashboardNormalizeName(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('it-IT')}
function dmDashboardTargetUrl(user,original){
 if(!user)return original;
 // Il profilo RM apre sempre il collegamento di base indicato in index.html:
 // il ruolo prevale sulle regole per nome e per data di creazione.
 const role=String(user.profile_role||'').toUpperCase(),legacy=String(user.role||'').toUpperCase();
 if(role==='RM'||legacy==='RM')return original;
 const name=dmDashboardNormalizeName(user.display_name||user.username);
 if(DM_DASHBOARD_SPECIAL_NAMES.has(name))return DM_DASHBOARD_URL_NEW;
 // Un timestamp assente o non valido NON cambia i link degli account già esistenti.
 const created=Date.parse(String(user.created_at||''));
 return Number.isFinite(created)&&created>=Date.parse(DM_DASHBOARD_NEW_ACCOUNTS_FROM)?DM_DASHBOARD_URL_NEW:original;
}
function updateDmDashboardLink(){
 const button=document.querySelector('[data-dm-dashboard]');
 if(!button)return;
 const original=button.dataset.originalExternalUrl||button.dataset.externalUrl;
 button.dataset.originalExternalUrl=original;
 button.dataset.externalUrl=dmDashboardTargetUrl(currentUser,original);
}
/* GESTIONE LINK: link per account assegnati ai tasti dei Collegamenti.
   accountLinks = link dell'account collegato (dal bootstrap); vuoto = predefiniti. */
let accountLinks={},accountLinkDefaults={},linksState=null,linksAccountId='',linksDirty=false;
function canManageLinks(){return !!currentUser&&(currentUser.role==='ADMIN'||isRetailManager())}
function linkAppDefault(b,user){if(!b.dataset.originalExternalUrl)b.dataset.originalExternalUrl=b.dataset.externalUrl;const orig=b.dataset.originalExternalUrl;return b.hasAttribute('data-dm-dashboard')?dmDashboardTargetUrl(user,orig):orig}
/* Predefinito per tutti (impostato dall'ADMIN) > predefinito dell'app. */
function linkButtonDefault(b,user){return accountLinkDefaults?.[b.dataset.profileLink]||linkAppDefault(b,user)}
function applyAccountLinkTo(b){const own=accountLinks&&accountLinks[b.dataset.profileLink];const url=own||linkButtonDefault(b,currentUser);b.dataset.externalUrl=url;return url}
/* Favicon propria per le app che non la espongono su /favicon.ico (WOP: la sua icona "W"). */
const LINK_FAVICON_OVERRIDES=[[/^https:\/\/(madnash00\.github\.io\/wop-app|frofficineai-lang\.github\.io\/wop2)(\/|$|\?)/i,'./assets/img/wop-favicon.svg']];
function linkFaviconOverride(url){const u=String(url||'');const hit=LINK_FAVICON_OVERRIDES.find(([re])=>re.test(u));return hit?new URL(hit[1],location.href).href:''}
function refreshLinkFavicon(b){const img=b.querySelector('.nav-launch-favicon');if(!img)return;try{const own=linkFaviconOverride(b.dataset.externalUrl);if(own){if(img.src!==own){delete img.dataset.faviconFallback;img.hidden=false;img.onerror=()=>{img.hidden=true};img.src=own}return}const site=new URL(b.dataset.externalUrl,location.href),src=site.origin+'/favicon.ico',fb='https://www.google.com/s2/favicons?domain='+encodeURIComponent(site.hostname)+'&sz=32';if(img.src===src||img.src===fb)return;delete img.dataset.faviconFallback;img.hidden=false;img.onerror=()=>{if(!img.dataset.faviconFallback){img.dataset.faviconFallback='1';img.src=fb}else img.hidden=true};img.src=src}catch(_){}}
function applyAccountLinks(){$$('[data-external-url][data-profile-link]').forEach(b=>{applyAccountLinkTo(b);refreshLinkFavicon(b)})}
const linksObj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
function setAccountLinks(v,d){accountLinks=linksObj(v);if(d!==undefined)accountLinkDefaults=linksObj(d);applyAccountLinks()}
function linkButtonLabel(key){const b=document.querySelector(`[data-profile-link="${key}"]`);return (b?.querySelector('span:not(.nav-launch-icon)')?.textContent||key).trim()}
function linksAccount(){return linksState?.accounts?.find(a=>a.user_id===linksAccountId)||null}
function linksValidUrl(v){return /^https?:\/\/[^\s<>"']+$/i.test(v)}
function setLinksStatus(t,bad=false){const el=$('#linksStatus');if(el){el.textContent=t||'';el.classList.toggle('error-text',!!bad)}}
function renderLinksPage(){const host=$('#linksRows');if(!host)return;const acc=linksAccount();if(!acc){host.innerHTML='<div class="empty">Nessun account disponibile.</div>';return}
 const bar=$('#linksAccountBar'),sel=$('#linksAccountSelect');bar.classList.toggle('hidden',!linksState.manage_all);
 if(linksState.manage_all){const grp=r=>linksState.accounts.filter(a=>a.profile_role===r).map(a=>`<option value="${esc(a.user_id)}"${a.user_id===linksAccountId?' selected':''}>${esc(a.display_name)}${a.user_id===linksState.self?' (tu)':''}</option>`).join('');sel.innerHTML=`<optgroup label="DM">${grp('DM')}</optgroup><optgroup label="RM">${grp('RM')}</optgroup>`}
 const keys=(linksState.keys?.[acc.profile_role]||[]).slice().sort((a,b)=>{const all=$$('[data-profile-link]').map(x=>x.dataset.profileLink);return all.indexOf(a)-all.indexOf(b)});
 host.innerHTML=keys.map(k=>{const b=document.querySelector(`[data-profile-link="${k}"]`),def=b?linkButtonDefault(b,acc):'',own=acc.links?.[k]||'',val=own||def;
  const app=b?linkAppDefault(b,acc):'',glob=!!accountLinkDefaults?.[k],admin=!!linksState.manage_all;
  return `<div class="links-row${admin?' links-admin':''}" data-link-key="${esc(k)}" data-link-default="${esc(def)}" data-link-app="${esc(app)}" data-link-global="${glob?'1':''}"><div class="links-name"><strong>${esc(linkButtonLabel(k))}</strong><span class="muted">${esc(PROFILE_LINK_INFO[k]||'')}</span></div><input type="url" inputmode="url" autocomplete="off" spellcheck="false" aria-label="Link ${esc(linkButtonLabel(k))}" value="${esc(val)}" placeholder="${esc(def)}"><span class="links-tag"></span><button type="button" class="btn links-reset" title="Torna al link predefinito">Ripristina</button>${admin?`<div class="links-admin-tools"><label class="links-all"><input type="checkbox" class="links-default-all"> Predefinito per tutti i profili</label>${glob?'<button type="button" class="links-app-reset" title="Torna al link originale dell’app per tutti i profili">Originale app</button>':''}</div>`:''}</div>`}).join('');
 $$('#linksRows .links-row').forEach(linksRowTag);
 linksDirty=false;setLinksStatus(acc.user_id===linksState.self?'Link del tuo account.':`Link dell’account ${acc.display_name}.`)}
function linksRowTag(row){const inp=row.querySelector('input[type=url]'),v=inp.value.trim(),def=row.dataset.linkDefault,all=!!row.querySelector('.links-default-all')?.checked,own=!!v&&v!==def&&!all,tag=row.querySelector('.links-tag');tag.textContent=all?'Nuovo predefinito per tutti':own?'Personalizzato':row.dataset.linkGlobal?'Predefinito per tutti':'Predefinito';tag.classList.toggle('own',own);tag.classList.toggle('all',all);inp.classList.toggle('invalid',!!v&&!linksValidUrl(v))}
async function loadLinksPage(force=false){if(!canManageLinks())return;if(linksDirty&&!force)return;setLinksStatus('Caricamento…');
 try{const r=await window.agendaCloudApi.request('getAccountLinks',force?{__force:true}:{});linksState=r||null;if(r?.defaults){accountLinkDefaults=linksObj(r.defaults);applyAccountLinks()}if(!linksState?.accounts?.some(a=>a.user_id===linksAccountId))linksAccountId=linksState?.self&&linksState.accounts.some(a=>a.user_id===linksState.self)?linksState.self:(linksState?.accounts?.[0]?.user_id||'');renderLinksPage()}
 catch(e){setLinksStatus('Link non caricati. '+(e?.message||'Verificare Code.gs e riprovare.'),true)}}
async function saveLinksPage(){const acc=linksAccount();if(!acc)return;const links={},defaults={},names=[];let bad='';
 $$('#linksRows .links-row').forEach(row=>{const k=row.dataset.linkKey,v=row.querySelector('input[type=url]').value.trim(),all=!!row.querySelector('.links-default-all')?.checked;
  if(all){const val=v||row.dataset.linkApp;if(!linksValidUrl(val)&&!bad)bad=linkButtonLabel(k);defaults[k]=val===row.dataset.linkApp?'':val;names.push(linkButtonLabel(k));return}
  if(!v||v===row.dataset.linkDefault)return;if(!linksValidUrl(v)&&!bad)bad=linkButtonLabel(k);links[k]=v});
 if(bad){setLinksStatus(`Link non valido per ${bad}: deve iniziare con https:// e non contenere spazi.`,true);return}
 if(names.length&&!confirm(`${names.join(', ')}: il link diventerà il predefinito per tutti i profili DM e RM.\nChi ha un link personalizzato lo mantiene.\nConfermi?`))return
 const btn=$('#linksSave');btn.disabled=true;setLinksStatus('Salvataggio…');
 try{const payload={user_id:acc.user_id,links};if(Object.keys(defaults).length)payload.defaults=defaults;const r=await window.agendaCloudApi.request('saveAccountLinks',payload);acc.links=r?.links||links;if(r?.defaults)accountLinkDefaults=linksObj(r.defaults);setAccountLinks(acc.user_id===linksState.self?acc.links:accountLinks);renderLinksPage();setLinksStatus('Link salvati.');toast('Link salvati.')}
 catch(e){setLinksStatus('Link NON salvati. '+(e?.message||'Riprovare.'),true)}finally{btn.disabled=false}}
function wireLinksPage(){const form=$('#linksForm');if(!form)return;form.onsubmit=e=>{e.preventDefault();saveLinksPage()};
 $('#linksReload').onclick=()=>{if(linksDirty&&!confirm('Scartare le modifiche non salvate?'))return;linksDirty=false;loadLinksPage(true)};
 $('#linksAccountSelect').onchange=e=>{if(linksDirty&&!confirm('Scartare le modifiche non salvate?')){e.target.value=linksAccountId;return}linksAccountId=e.target.value;renderLinksPage()};
 $('#linksRows').addEventListener('input',e=>{const row=e.target.closest('.links-row');if(row){linksDirty=true;linksRowTag(row)}});
 $('#linksRows').addEventListener('change',e=>{const row=e.target.closest('.links-row');if(row&&e.target.classList.contains('links-default-all')){linksDirty=true;linksRowTag(row)}});
 $('#linksRows').addEventListener('click',e=>{const ap=e.target.closest('.links-app-reset');if(ap){const row=ap.closest('.links-row');row.querySelector('input[type=url]').value=row.dataset.linkApp;row.querySelector('.links-default-all').checked=true;linksDirty=true;linksRowTag(row);return}const b=e.target.closest('.links-reset');if(!b)return;const row=b.closest('.links-row');row.querySelector('input[type=url]').value=row.dataset.linkDefault;linksDirty=true;linksRowTag(row)})}
function normalizeCurrentUser(u){if(!u)return null;const raw=String(u.role||'').toUpperCase(),provided=String(u.profile_role||'').toUpperCase();let profileRole=provided||(raw==='SUPER_ADMIN'?'ADMIN':raw==='ADMIN'?'DM':raw==='STORE'?'NEGOZIO':raw),role=(profileRole==='DM'||profileRole==='ADMIN')?'ADMIN':(profileRole==='NEGOZIO'||profileRole==='SM')?'STORE':profileRole;return {id:u.user_id,user_id:u.user_id,username:u.username||u.display_name||'',display_name:u.display_name||u.username||'',role,profile_role:profileRole,legacy_role:raw,admin_enabled:u.admin_enabled===true||String(u.admin_enabled)==='true'||String(u.admin_enabled)==='1',admin_id:u.admin_id,store_id:u.store_id||null,store_code:u.store_code||'',store_name:u.store_name||u.display_name||'',created_at:u.created_at||'',active:1,credential_status:'CONFIGURED'}}
/* ============================================================================
   STORE CALENDAR CONTRACT · DISTRETTO DM + PRIVACY ATTIVITÀ NEGOZI
   Stato separato dal resto della Web App: il NEGOZIO vede tutto il distretto, ma sugli
   altri punti vendita riceve esclusivamente attività inserite dal DM / sistema.
   ============================================================================ */
function calendarLegacyStore(st,regionById){return {id:String(st.store_id),store_id:String(st.store_id),admin_id:String(st.admin_id||''),code:st.store_code||null,name:st.name||'',source_name:null,region:regionById.get(String(st.region_id))?.name||'DA ASSEGNARE',region_id:st.region_id,email:st.email||null,username:st.username||'',password:st.password||'',active:st.active===true||String(st.active)==='true'||String(st.active)==='1'?1:0,credential_status:(st.username&&st.password)?'CONFIGURED':'PENDING_CREDENTIALS',linked_dms:Array.isArray(st.linked_dms)?st.linked_dms:[],shared:st.shared===true,hidden_for_me:st.hidden_for_me===true,globally_active:st.globally_active===undefined?(st.active===true||String(st.active)==='true'||String(st.active)==='1'):st.globally_active===true,created_at:st.created_at,updated_at:st.updated_at}}
function setStoreCalendarContract(cal){
 if(currentUser?.role!=='STORE')return;
 if(typeof cal?.store_visits_visible_to_stores!=='boolean')throw new AgendaApiError('STORE_VISIBILITY_CONTRACT_INVALID','Visibilità SV non disponibile: aggiorna il backend Apps Script.');
 const policy=String(cal?.store_calendar_policy||''),scope=String(cal?.calendar_scope||''),view=String(cal?.store_calendar_view||''),serverAdmin=String(cal?.admin_id||''),expectedAdmin=String(currentUser.admin_id||''),own=String(cal?.own_store_id||currentUser.store_id||''),regions=Array.isArray(cal?.regions)?cal.regions:[],regionById=new Map(regions.map(r=>[String(r.region_id),r])),raw=(Array.isArray(cal?.stores)?cal.stores:[]).filter(st=>st.active===true||String(st.active)==='true'||String(st.active)==='1'),dir=raw.map(st=>calendarLegacyStore(st,regionById));
 if(policy!==STORE_CALENDAR_POLICY.id)throw new AgendaApiError('STORE_CALENDAR_POLICY_INVALID',`Policy calendario NEGOZIO non aggiornata (${policy||'assente'}). Pubblica il Code.gs della stessa versione dell'index.html.`);
 if(scope!==STORE_CALENDAR_POLICY.scope)throw new AgendaApiError('STORE_CALENDAR_SCOPE_INVALID','Contratto calendario NEGOZIO non coerente.');
 if(view!==STORE_CALENDAR_POLICY.view)throw new AgendaApiError('STORE_CALENDAR_VIEW_INVALID','Il calendario NEGOZIO non è configurato sulla vista distretto DM prevista.');
 if(Number(cal?.calendar_contract_version)!==STORE_CALENDAR_POLICY.contractVersion)throw new AgendaApiError('STORE_CALENDAR_VERSION_INVALID','Versione contratto calendario NEGOZIO non allineata al backend.');
 if(!serverAdmin||!expectedAdmin||serverAdmin!==expectedAdmin)throw new AgendaApiError('STORE_CALENDAR_ADMIN_INVALID','Associazione DM del negozio non coerente. Effettua logout/login dopo aver pubblicato il backend aggiornato.');
 if(!own||own!==String(currentUser.store_id||''))throw new AgendaApiError('STORE_CALENDAR_OWN_STORE_INVALID','Identità del negozio non coerente nel calendario.');
 if(!dir.length)throw new AgendaApiError('STORE_CALENDAR_SCOPE_EMPTY','Nessun negozio attivo disponibile nel distretto associato.');
 /* Negozio abbinato a piu DM: il perimetro comprende i negozi di tutti i DM abbinati, dichiarati dal backend. */
 const scopeAdmins=new Set([serverAdmin,...(Array.isArray(cal?.scope_admin_ids)?cal.scope_admin_ids:[]),...(Array.isArray(cal?.dm_ids)?cal.dm_ids:[])].map(String).filter(Boolean));
 if(dir.some(st=>!scopeAdmins.has(String(st.admin_id||''))))throw new AgendaApiError('STORE_CALENDAR_SCOPE_INVALID','Il perimetro calendario contiene negozi non appartenenti ai DM associati.');
 if(!dir.some(st=>String(st.id)===own))throw new AgendaApiError('STORE_CALENDAR_SCOPE_INVALID','Il proprio negozio non è presente nel perimetro calendario del DM.');
 const declared=Number(cal?.store_count);if(!Number.isFinite(declared)||declared!==dir.length)throw new AgendaApiError('STORE_CALENDAR_SCOPE_INVALID','Perimetro calendario incompleto: numero negozi non coerente.');
 storeVisitsVisibleToStores=cal.store_visits_visible_to_stores;
 storeVisitsVisibilityReady=true;
 storeCalendarDirectory=dir;storeCalendarContract=Object.freeze({policy,scope,view,adminId:serverAdmin,ownStoreId:own,storeCount:dir.length,ready:true});
 if(app)app.stores=dir.slice();
}
function storeCalendarReady(){return currentUser?.role!=='STORE'||!!(storeCalendarContract?.ready&&storeCalendarDirectory.length&&storeCalendarDirectory.some(st=>String(st.id)===String(currentUser.store_id||'')))}
function enforceStoreCalendarInvariant(){if(currentUser?.role!=='STORE')return;calendarRegionSelection.clear();calendarStoreSelection.clear();if(!storeCalendarReady())throw new AgendaApiError('STORE_CALENDAR_NOT_READY','Il calendario NEGOZIO non è ancora stato inizializzato correttamente.');const own=String(currentUser.store_id||'');if(!storeCalendarDirectory.some(st=>String(st.id)===own))throw new AgendaApiError('STORE_CALENDAR_SCOPE_INVALID','Perimetro negozio non valido.');}
function mapCloudSnapshot(stores,users,regions,calendar,auditRows){const regionById=new Map((regions||[]).map(r=>[String(r.region_id),r]));const legacyStores=(stores||[]).map(st=>({id:String(st.store_id),store_id:String(st.store_id),code:st.store_code||null,name:st.name||'',source_name:null,region:regionById.get(String(st.region_id))?.name||'DA ASSEGNARE',region_id:st.region_id,email:st.email||null,username:st.username||'',password:st.password||'',active:st.active===true||String(st.active)==='true'||String(st.active)==='1'?1:0,credential_status:(st.username&&st.password)?'CONFIGURED':'PENDING_CREDENTIALS',linked_dms:Array.isArray(st.linked_dms)?st.linked_dms:[],shared:st.shared===true,hidden_for_me:st.hidden_for_me===true,globally_active:st.globally_active===undefined?(st.active===true||String(st.active)==='true'||String(st.active)==='1'):st.globally_active===true,created_at:st.created_at,updated_at:st.updated_at}));const legacyUsers=(users||[]).map(u=>({id:String(u.user_id),user_id:String(u.user_id),username:u.username,display_name:u.display_name||'',role:u.role,profile_role:u.profile_role||profileRoleLabel(u.role),parent_admin_id:u.parent_admin_id||'',store_id:u.store_id?String(u.store_id):null,email:u.email||null,password:u.password||'',active:u.active===true||String(u.active)==='true'||String(u.active)==='1'?1:0,credential_status:u.credential_status||'CONFIGURED',admin_enabled:u.admin_enabled===true||String(u.admin_enabled)==='true'||String(u.admin_enabled)==='1',created_at:u.created_at,updated_at:u.updated_at}));const userByStore=new Map(legacyUsers.filter(u=>u.role==='STORE'&&u.store_id).map(u=>[String(u.store_id),u]));legacyStores.forEach(st=>{if(userByStore.has(String(st.id)))return;legacyUsers.push({id:String(st.id),user_id:String(st.id),username:st.username||'',display_name:st.name||'',role:'STORE',profile_role:'NEGOZIO',store_id:String(st.id),email:st.email||null,password:st.password||'',active:st.active?1:0,credential_status:st.credential_status||'PENDING_CREDENTIALS',created_at:st.created_at,updated_at:st.updated_at})});if(currentUser&&currentUser.role==='ADMIN'&&!legacyUsers.some(u=>String(u.id)===String(currentUser.id)))legacyUsers.unshift({...currentUser,role:currentUser.profile_role||'ADMIN'});const legacyEvents=(calendar?.events||[]).filter(e=>e.event_type!=='DELETED').map(e=>({id:String(e.event_id),event_id:String(e.event_id),event_date:String(e.event_date||'').slice(0,10),end_date:e.end_date?String(e.end_date).slice(0,10):null,event_type:e.event_type,store_id:e.store_id?String(e.store_id):null,user_id:e.user_id?String(e.user_id):null,note:e.note||null,raw_text:e.raw_text||null,hours:e.hours===undefined||e.hours===null?'':e.hours,date_precision:e.date_precision||'DAY',editable_by_store:e.editable_by_store===true||String(e.editable_by_store)==='true'||String(e.editable_by_store)==='1'?1:0,source_key:e.source_key||null,source_year:e.source_year||null,source_week:e.source_week||null,source_cell:e.source_cell||null,dm_name:e.dm_name?String(e.dm_name):'',created_at:e.created_at,updated_at:e.updated_at}));const colors={};(regions||[]).forEach(r=>colors[r.name]=r.color||'#E5E7EB');return {...emptyCloudCache(),stores:legacyStores,users:legacyUsers,events:legacyEvents,audit:(auditRows||[]).map(a=>({id:a.audit_id,created_at:a.created_at,username:a.actor_user_id||'',store_id:a.store_id||null,action:a.action,entity_type:a.entity_type,entity_id:a.entity_id,event_type:a.event_type})),regions:regions||[],regionColors:colors}}
function normalizeExportLog(rows){return (rows||[]).map(r=>{let from=null,to=null;try{from=r.period_from?isoWeekInfo(parseDate(r.period_from)):null}catch(_){}try{to=r.period_to?isoWeekInfo(parseDate(r.period_to)):null}catch(_){}return {id:r.export_id||'',exported_at:r.created_at||'',user_id:r.actor_user_id||'',username:r.actor_user_id||'',year:from?.year||'',week_from:from?.week||'',week_to:to?.week||'',only_new:String(r.export_type||'').includes('ONLY_NEW'),event_ids:r.event_ids||[],period_from:r.period_from||'',period_to:r.period_to||'',export_type:r.export_type||''}})}
function prepareCalendarDefaultsForSession(){
 storeVisitsVisibilityReady=false;storeVisitsVisibleToStores=true;
 const cur=isoWeekInfo(new Date()),isAdmin=currentUser?.role==='ADMIN',startWeek=isAdmin?Math.max(1,cur.week-3):cur.week;
 anchorMonday=isoMonday(cur.year,startWeek);
 calendarRegionSelection.clear();calendarStoreSelection.clear();
 calendarAutoFit=false;calendarZoom=isAdmin?20:100;calendarInitialTodayFocusPending=true;
 const view=$('#weeksView');if(view)view.value=isAdmin?'8':'4';
}
function currentCalendarRequestRange(){if(!anchorMonday){const cur=isoWeekInfo(new Date());anchorMonday=isoMonday(cur.year,cur.week)}const mode=$('#weeksView')?.value||'4';if(mode==='all'){const fallback=isoWeekInfo(anchorMonday).year,y=Number($('#yearSelect')?.value)||fallback,start=isoMonday(y,1);return {from:isoDate(start),to:isoDate(addDays(start,weeksInYear(y)*7-1))}}const days=(Number(mode)||4)*7;return {from:isoDate(anchorMonday),to:isoDate(addDays(anchorMonday,days-1))}}
/* VELOCITA' (richiesta 18/12/2026). Apps Script impiega diversi secondi per ogni
   richiesta, quindi l'avvio ne fa il meno possibile:
   - al login il primo caricamento arriva nella stessa risposta (backend V50);
   - alla riapertura l'app mostra subito l'ultimo stato salvato su questo
     dispositivo (stessa sessione, stesso intervallo di settimane) e lo riallinea
     in background; finche' non e' riallineato il calendario resta bloccato.
   La copia locale si cancella con ESCI e a sessione scaduta. */
const AGENDA_BOOT_SNAPSHOT_KEY='agenda.dm.boot.v1';
let agendaBootSeed=null,agendaBootStale=false,agendaBootSilent=false,agendaBootLastFromSeed=false;
function agendaSessionDefaultRange(isAdmin){const cur=isoWeekInfo(new Date()),start=isoMonday(cur.year,isAdmin?Math.max(1,cur.week-3):cur.week);return {from:isoDate(start),to:isoDate(addDays(start,(isAdmin?8:4)*7-1))}}
function agendaBootKey(action,params){return action+'|'+JSON.stringify(params||{})}
function agendaTokenTag(t){let h=2166136261;t=String(t||'');for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+'.'+t.length}
function agendaBootSnapshotSave(key,data){try{const tok=window.AgendaSession.getToken();if(!tok||!currentUser||data==null)return;if(currentUser.role==='STORE'){agendaBootSnapshotClear();return}const raw=JSON.stringify({tag:agendaTokenTag(tok),key,data,at:Date.now()});if(raw.length>1500000){agendaBootSnapshotClear();return}localStorage.setItem(AGENDA_BOOT_SNAPSHOT_KEY,raw)}catch(_){agendaBootSnapshotClear()}}
function agendaBootSnapshotLoad(token){try{const x=JSON.parse(localStorage.getItem(AGENDA_BOOT_SNAPSHOT_KEY)||'null');if(!x||!token||x.tag!==agendaTokenTag(token)||!x.key||x.data==null)return null;const maxAge=(typeof agendaClientKind==='function'&&agendaClientKind()==='mobile')?7*86400000:12*3600000;if(Date.now()-Number(x.at||0)>maxAge){agendaBootSnapshotClear();return null}return x}catch(_){return null}}
function agendaBootSnapshotClear(){try{localStorage.removeItem(AGENDA_BOOT_SNAPSHOT_KEY)}catch(_){}}
async function agendaBootRequest(action,params){const key=agendaBootKey(action,params),seed=agendaBootSeed;agendaBootSeed=null;agendaBootLastFromSeed=false;if(seed&&seed.key===key){agendaBootLastFromSeed=!seed.save;if(seed.save)agendaBootSnapshotSave(key,seed.data);return seed.data}const d=await window.agendaCloudApi.request(action,agendaBootSilent?{...params,__silent:true}:params);agendaBootSnapshotSave(key,d);return d}
function agendaRenderAfterRefresh(){try{updateStoreVisitVisibilityButton()}catch(_){}try{populateCalendarFilters()}catch(_){}try{if(currentUser?.role!=='STORE'||storePageEnabled('calendar'))renderCalendar()}catch(_){}if(currentUser?.role==='ADMIN'){try{renderUsers();renderStoresRegions();populateReportFilters()}catch(_){}}}
async function agendaBootRevalidate(saved,sessionPromise,fromSnapshot,attempt=0){
 const tok=window.AgendaSession.getToken();
 try{
  const sess=await sessionPromise;if(sess&&sess.__err)throw sess.__err;
  if(!currentUser||window.AgendaSession.getToken()!==tok)return;
  const next=normalizeCurrentUser({...saved,...sess}),changed=['role','admin_enabled','admin_id','store_id','profile_role'].some(k=>String(currentUser?.[k]??'')!==String(next?.[k]??''));
  currentUser=next;
  if(changed){agendaBootStale=false;calendarRangeFreshUntil.clear();prepareCalendarDefaultsForSession();await refreshCloudState();if(window.AgendaSession.getToken()===tok)showApp();return}
  if(fromSnapshot){agendaBootSilent=true;try{await refreshCloudState()}finally{agendaBootSilent=false}if(!currentUser||window.AgendaSession.getToken()!==tok)return;agendaBootStale=false;agendaRenderAfterRefresh()}
 }catch(err){if(err?.code==='SESSION_EXPIRED'||err?.code==='STALE_SESSION'||!currentUser||window.AgendaSession.getToken()!==tok){agendaBootStale=false;return}
  /* rete assente o servizio lento: i dati restano quelli dell'ultimo accesso e il calendario resta bloccato; si riprova */
  if(attempt<3){setTimeout(()=>{if(currentUser&&window.AgendaSession.getToken()===tok)void agendaBootRevalidate(saved,window.agendaCloudApi.request('getSession',{__silent:true}).catch(e=>({__err:e})),fromSnapshot,attempt+1)},10000*(attempt+1));if(attempt===0)toast('Mostro i dati dell’ultimo accesso: aggiornamento in corso…');return}
  toast('Dati dell’ultimo accesso: aggiornamento non riuscito ('+(err?.message||'connessione assente')+'). Ricarica la pagina per riprovare.',true)}
}
async function refreshCloudState(){
  if(!window.agendaCloudApi)throw new Error('API cloud non inizializzata.');
  const range=currentCalendarRequestRange();
  if(isRetailManager()){
    const boot=await agendaBootRequest('getBootstrap',{});profileDirectory=boot?.rm_directory||await window.agendaCloudApi.request('getProfileDirectory',{});const serverBuild=String(boot?.backend_build||'');if(serverBuild&&serverBuild!==EXPECTED_BACKEND_BUILD)console.warn('Versione backend diversa dal frontend:',serverBuild,'attesa:',EXPECTED_BACKEND_BUILD);app=emptyCloudCache();setStoreMenuConfig(boot?.store_menu_config);profileMenuConfig=boot?.profile_menu_config||null;setAccountLinks(boot?.account_links,boot?.account_link_defaults);return app;
  }
  if(currentUser?.role==='STORE'){
    const cal=await agendaBootRequest('getStoreCalendarContext',range);
    setStoreMenuConfig(cal?.store_menu_config);profileMenuConfig=cal?.profile_menu_config||null;setAccountLinks({},cal?.account_link_defaults);
    setStoreCalendarContract(cal||{});
    const serverBuild=String(cal?.backend_build||'');if(serverBuild&&serverBuild!==EXPECTED_BACKEND_BUILD)console.warn('Versione backend diversa dal frontend:',serverBuild,'attesa:',EXPECTED_BACKEND_BUILD);
    app=mapCloudSnapshot(cal?.stores||[],[],cal?.regions||[],cal||{events:[]},[]);app.exports=[];calendarRangeFreshUntil.set(`${range.from}|${range.to}`,Date.now()+30000);setStoreCalendarContract(cal||{});ensureRegionColors();enforceStoreCalendarInvariant();return app;
  }
  let boot=null;try{boot=await agendaBootRequest('getBootstrap',{...range,include_users:false})}catch(bootstrapErr){console.warn('Bootstrap non disponibile: recupero dati con API compatibili.',bootstrapErr);const cal=await window.agendaCloudApi.request('getCalendar',range);boot={backend_build:cal?.backend_build||'',calendar:cal,stores:cal?.stores||[],users:[],audit:[],exports:[]}}
  const cal=boot?.calendar||{events:[],stores:[],regions:[]};syncStoreVisitVisibilityState(cal);setStoreMenuConfig(boot?.store_menu_config||cal?.store_menu_config);profileMenuConfig=boot?.profile_menu_config||cal?.profile_menu_config||null;if(boot)setAccountLinks(boot.account_links,boot.account_link_defaults);const serverBuild=String(boot?.backend_build||cal?.backend_build||'');if(serverBuild&&serverBuild!==EXPECTED_BACKEND_BUILD)console.warn('Versione backend diversa dal frontend:',serverBuild,'attesa:',EXPECTED_BACKEND_BUILD);let directoryStores=Array.isArray(boot?.stores)&&boot.stores.length?boot.stores:(Array.isArray(cal.stores)?cal.stores:[]),directoryUsers=Array.isArray(boot?.users)?boot.users:[];app=mapCloudSnapshot(directoryStores,directoryUsers,cal.regions||[],cal,boot?.audit||[]);app.exports=normalizeExportLog(boot?.exports||[]);calendarRangeFreshUntil.set(`${range.from}|${range.to}`,Date.now()+30000);ensureRegionColors();return app
}
async function loadState(){app=emptyCloudCache();return app}
async function saveState(){return true}
function agendaRunWhenIdle(fn,delay=0){const go=()=>{if(typeof requestIdleCallback==='function')requestIdleCallback(()=>fn(),{timeout:1400});else setTimeout(fn,40)};delay?setTimeout(go,delay):go()}
function agendaIdlePrefetch(){
 if(agendaPrefetchStarted||!currentUser||!window.agendaCloudApi)return;agendaPrefetchStarted=true;const prefetchIdentity=window.AgendaSession.getToken(),prefetchContext=currentUser;const prefetchActive=()=>!!prefetchIdentity&&window.AgendaSession.getToken()===prefetchIdentity&&currentUser===prefetchContext;
 const y=new Date().getFullYear(),api=window.agendaCloudApi,cur=isoWeekInfo(new Date()),reportFrom=isoDate(isoMonday(cur.year,1)),reportTo=isoDate(addDays(isoMonday(cur.year,cur.week),6)),referenceDate=isoDate(new Date());if(isRetailManager())return;
 const adminTasks=[
  async()=>{const d=await api.request('getAgendaEvents',{force:false,__silent:true});if(prefetchActive()&&currentUser?.role==='ADMIN')agendaDmCache=d},
  async()=>api.request('getReportData',{from:reportFrom,to:reportTo,reference_date:referenceDate,__silent:true}),
  async()=>{const d=await api.request('getHolidayReport',{year:y,__silent:true});if(prefetchActive()&&currentUser?.role==='ADMIN')holidayReportCache=d},
  async()=>{const d=await api.request('getHolidayConsolidatedReport',{__silent:true});if(prefetchActive()&&currentUser?.role==='ADMIN')holidayConsolidatedReportCache=d},
  async()=>{const d=await api.request('getStoreOvertimeCheck',{store_id:'',__silent:true});if(prefetchActive()&&currentUser?.role==='ADMIN')overtimeCheckCache=d},
  async()=>{const d=await api.request('getActionPlans',{__silent:true});if(prefetchActive()&&currentUser?.role==='ADMIN')actionPlanCache=d},
  async()=>{const d=await api.request('getActionPlanReport',{year:'',fraction:'',region:'',store_id:'',__silent:true});if(prefetchActive()&&currentUser?.role==='ADMIN')actionPlanReportCache=d},
  async()=>api.request('listUsers',{__silent:true}),
  async()=>api.request('getAuditBundle',{audit_limit:500,export_limit:500,__silent:true})
 ];
 const storeTasks=(()=>{const sid=String(currentUser.store_id||''),out=[];
  if(storePageEnabled('holidays'))out.push(async()=>{const d=await api.request('getHolidayPlanning',{store_id:sid,year:y,__silent:true});if(prefetchActive()&&currentUser?.role==='STORE'){holidayPlanningCache=d;indexHolidayPlanningCache()}});
  if(storePageEnabled('holidayconsolidated'))out.push(async()=>{const d=await api.request('getHolidayConsolidated',{store_id:sid,__silent:true});if(prefetchActive()&&currentUser?.role==='STORE')holidayConsolidatedCache=d});
  if(storePageEnabled('overtimecheck'))out.push(async()=>{const d=await api.request('getStoreOvertimeCheck',{store_id:sid,__silent:true});if(prefetchActive()&&currentUser?.role==='STORE')overtimeCheckCache=d});
  if(storePageEnabled('actionplans'))out.push(async()=>{const d=await api.request('getActionPlans',{__silent:true});if(prefetchActive()&&currentUser?.role==='STORE'){actionPlanCache=d;apUpdateAlertBadge()}});
  return out;
 })();
 const tasks=currentUser.role==='ADMIN'?adminTasks:storeTasks;let i=0;
 const pump=()=>{if(!prefetchActive()||i>=tasks.length)return;const task=tasks[i++];Promise.resolve().then(()=>{if(prefetchActive())return task()}).catch(()=>{}).finally(()=>{if(prefetchActive())agendaRunWhenIdle(pump,180)})};
 /* Una sola richiesta (getPrefetchBundle) porta i dati di tutte le sezioni: ogni
    chiamata ad Apps Script costa secondi, quindi una invece di 9 rende le sezioni
    pronte prima. Se il backend non la supporta si torna alle richieste singole. */
 const sid=String(currentUser.store_id||''),isAdmin=currentUser.role==='ADMIN';
 const bundle=async()=>{
  const snap=api.generations?.(),put=(action,data,value)=>{if(value!==undefined&&value!==null)api.prime(action,data,value,undefined,snap)};
  const b=await api.request('getPrefetchBundle',isAdmin?{year:y,report_from:reportFrom,report_to:reportTo,reference_date:referenceDate,__silent:true,__timeout:120000}:{year:y,__silent:true,__timeout:120000});
  if(!prefetchActive()||!b||typeof b!=='object')return;
  if(isAdmin&&currentUser?.role==='ADMIN'){
   put('getAgendaEvents',{force:false},b.agenda);if(b.agenda)agendaDmCache=b.agenda;
   put('getReportData',{from:reportFrom,to:reportTo,reference_date:referenceDate},b.reportData);
   put('getHolidayReport',{year:y},b.holidayReport);if(b.holidayReport)holidayReportCache=b.holidayReport;
   put('getHolidayConsolidatedReport',{},b.holidayConsolidatedReport);if(b.holidayConsolidatedReport)holidayConsolidatedReportCache=b.holidayConsolidatedReport;
   put('getStoreOvertimeCheck',{store_id:''},b.overtimeCheck);if(b.overtimeCheck)overtimeCheckCache=b.overtimeCheck;
   put('getActionPlans',{},b.actionPlans);if(b.actionPlans){actionPlanCache=b.actionPlans;apUpdateAlertBadge()}
   put('getActionPlanReport',{year:'',fraction:'',region:'',store_id:''},b.actionPlanReport);if(b.actionPlanReport)actionPlanReportCache=b.actionPlanReport;
   put('listUsers',{},b.users);put('getAuditBundle',{audit_limit:500,export_limit:500},b.audit);
   /* Sezioni fuori dal pacchetto unico: si preparano in parallelo, in silenzio. */
   const extra=[];
   if(profileMenuAllowed('dmholidays'))extra.push(api.request('getDmHolidayPlanning',{year:Number($('#dmFerieYear')?.value)||y,__silent:true}));
   if(profileMenuAllowed('dmoverview')){const r=rmCalendarRange();extra.push(api.request('getRMCalendar',{from:r.from,to:r.to,__silent:true}))}
   if(profileMenuAllowed('briefing'))extra.push(api.request('getBriefings',{year:new Date().getFullYear(),__silent:true}));
   void Promise.allSettled(extra);
  }else if(!isAdmin&&currentUser?.role==='STORE'){
   if(b.holidayPlanning&&storePageEnabled('holidays')){put('getHolidayPlanning',{store_id:sid,year:y},b.holidayPlanning);holidayPlanningCache=b.holidayPlanning;indexHolidayPlanningCache()}
   if(b.holidayConsolidated&&storePageEnabled('holidayconsolidated')){put('getHolidayConsolidated',{store_id:sid},b.holidayConsolidated);holidayConsolidatedCache=b.holidayConsolidated}
   if(b.overtimeCheck&&storePageEnabled('overtimecheck')){put('getStoreOvertimeCheck',{store_id:sid},b.overtimeCheck);overtimeCheckCache=b.overtimeCheck}
   if(b.actionPlans&&storePageEnabled('actionplans')){put('getActionPlans',{},b.actionPlans);actionPlanCache=b.actionPlans;apUpdateAlertBadge()}
  }
 };
 agendaRunWhenIdle(()=>{if(prefetchActive())bundle().catch(err=>{console.warn('Prefetch unico non disponibile: richieste singole.',err);if(prefetchActive()&&err?.code!=='STALE_SESSION')pump()})},350);
}
function scheduleAgendaPrefetch(){agendaRunWhenIdle(()=>agendaIdlePrefetch(),250)}
function waitForCloud(){if(window.agendaCloudApi)return Promise.resolve();return new Promise(resolve=>window.addEventListener('agenda-cloud-ready',resolve,{once:true}))}
function allowedStoreIds(){if(currentUser?.role==='STORE'&&storeCalendarDirectory.length)return storeCalendarDirectory.filter(s=>s.active).map(s=>String(s.id));return (app?.stores||[]).filter(s=>s.active).map(s=>String(s.id))}


/* STORE CALENDAR POLICY: single source of truth for every NEGOZIO account. */
function isStoreCalendarUser(){return currentUser?.role==='STORE'}
function isOwnStore(storeId){return isStoreCalendarUser()&&String(storeId||'')===String(currentUser.store_id||'')}
function isStoreSmType(type){return ['SM_HOLIDAY','SM_REST','SM_TRANSFER'].includes(String(type||''))}
function storeCanEditCalendarCell(storeId,track){return isStoreCalendarUser()&&isOwnStore(storeId)&&String(track||'')===STORE_CALENDAR_POLICY.editableTrack}
function eventAuthoredByStore(ev){if(!isStoreCalendarUser())return false;const author=String(ev?.user_id||'');return !!author&&allowedStoreIds().includes(author)}
function eventVisibleToCalendarViewer(ev){if(!isStoreCalendarUser())return true;if(ev?.event_type==='STORE_VISIT'&&(!storeVisitsVisibilityReady||!storeVisitsVisibleToStores))return false;const sid=String(ev?.store_id||''),own=String(currentUser.store_id||''),type=String(ev?.event_type||''),storeAuthored=eventAuthoredByStore(ev);if(!sid)return true;if(sid===own){if(isStoreSmType(type))return String(ev?.user_id||'')===own;return (type==='STORE_VISIT'||type==='NOTE')&&!storeAuthored}return (type==='STORE_VISIT'||type==='NOTE')&&!storeAuthored}
function eventTextVisibleToCalendarViewer(ev){return eventVisibleToCalendarViewer(ev)}
function canEditEvent(ev){if(currentUser.role==='ADMIN')return true;if(!isStoreCalendarUser())return false;return isOwnStore(ev.store_id)&&isStoreSmType(ev.event_type)}
function canAddType(type,storeId){if(currentUser.role==='ADMIN')return true;return isOwnStore(storeId)&&isStoreSmType(type)}
function audit(action,entityType,entityId,storeId,eventType,before,after){app.audit.unshift({id:app.nextIds.audit++,created_at:new Date().toISOString(),user_id:currentUser?.id||null,username:currentUser?.username||'SYSTEM',action,entity_type:entityType,entity_id:String(entityId??''),store_id:storeId??null,event_type:eventType??null,before_json:before?JSON.stringify(before):null,after_json:after?JSON.stringify(after):null});if(app.audit.length>2000)app.audit.length=2000}
function storeById(id){const pool=currentUser?.role==='STORE'&&storeCalendarDirectory.length?storeCalendarDirectory:(app?.stores||[]);return pool.find(s=>String(s.id)===String(id))}
function userById(id){return app.users.find(u=>String(u.id)===String(id))}
async function ensureAdminUsers(force=false){if(currentUser?.role!=='ADMIN')return;try{const rows=await window.agendaCloudApi.request('listUsers',{__force:true});app.users=(rows||[]).map(u=>({id:String(u.user_id),user_id:String(u.user_id),username:u.username,display_name:u.display_name||'',role:u.role,profile_role:u.profile_role||profileRoleLabel(u.role),parent_admin_id:u.parent_admin_id||'',store_id:u.store_id?String(u.store_id):null,email:u.email||null,password:u.password||'',active:u.active===true||String(u.active)==='true'||String(u.active)==='1'?1:0,credential_status:u.credential_status||'CONFIGURED',admin_enabled:u.admin_enabled===true||String(u.admin_enabled)==='true'||String(u.admin_enabled)==='1',created_at:u.created_at,updated_at:u.updated_at}));renderUsers()}catch(err){toast(err.message||'Impossibile caricare gli account',true)}}
function syncStoreVisitVisibilityState(cal){
 if(currentUser?.role!=='ADMIN')return;
 if(typeof cal?.store_visits_visible_to_stores==='boolean'){
  storeVisitsVisibleToStores=cal.store_visits_visible_to_stores;
  storeVisitsVisibilityReady=true;
 }
 updateStoreVisitVisibilityButton();
}
function updateStoreVisitVisibilityButton(){
 const btn=$('#storeVisitVisibilityBtn');if(!btn)return;
 const dm=currentUser?.role==='ADMIN'&&(currentUser?.profile_role==='DM'||currentUser?.profile_role==='ADMIN')&&!rmAdminOriginalUser;
 btn.classList.toggle('hidden',!dm);
 btn.disabled=!dm||!storeVisitsVisibilityReady;
 btn.setAttribute('aria-pressed',String(storeVisitsVisibleToStores));
 btn.classList.toggle('is-hidden',!storeVisitsVisibleToStores);
 const icon=btn.querySelector('.sv-visibility-icon'),label=btn.querySelector('.sv-visibility-label');

 if(label)label.textContent=storeVisitsVisibleToStores?'SV VISIBILI':'SV NASCOSTE';
 btn.title=storeVisitsVisibleToStores?'SV visibili ai negozi · clicca per nasconderle':'SV nascoste ai negozi · clicca per mostrarle';
 btn.setAttribute('aria-label',btn.title);
}
async function toggleStoreVisitVisibility(){
 if(currentUser?.role!=='ADMIN'||!storeVisitsVisibilityReady||rmAdminOriginalUser)return;
 const btn=$('#storeVisitVisibilityBtn'),desired=!storeVisitsVisibleToStores;
 btn.disabled=true;
 try{
  const result=await window.agendaCloudApi.request('setStoreVisitVisibility',{visible:desired});
  if(typeof result?.visible!=='boolean'||result.visible!==desired||(result.admin_id&&String(result.admin_id)!==String(currentUser.admin_id)))throw new Error('Impossibile verificare la visibilità delle SV per questo DM.');
  storeVisitsVisibleToStores=result.visible;
  window.agendaCloudApi.clearCache('calendar');
  calendarRangeFreshUntil.clear();
  toast(storeVisitsVisibleToStores?'SV ora visibili agli account NEGOZIO':'SV nascoste agli account NEGOZIO');
 }catch(err){toast(err?.message||'Impossibile aggiornare la visibilità delle SV',true)}
 finally{updateStoreVisitVisibilityButton()}
}
function eventDateKey(storeId,date){return `${storeId??'DM'}|${date}`}








const BUSY_LABELS={login:['Accesso in corso…','Sto preparando la tua agenda'],getSession:['Bentornato…','Sto riallineando i dati'],getBootstrap:['Aggiornamento in corso…','Sincronizzo calendario e anagrafiche'],getStoreCalendarContext:['Calendario negozio…','Carico il distretto e le attività inserite dal DM'],createEvent:['Salvataggio…','Sto aggiornando il calendario'],updateEvent:['Salvataggio…','Applico le modifiche al calendario'],deleteEvent:['Eliminazione…','Aggiorno il calendario'],createStore:['Creazione negozio…','Sto salvando i dati'],updateStore:['Salvataggio negozio…','Aggiorno anagrafica e account'],commitStoreImport:['Importazione…','Sto creando i negozi'],previewStoreImport:['Controllo Excel…','Verifico righe e credenziali'],createAdmin:['Creazione profilo…','Sto preparando il nuovo accesso'],resetStorePassword:['Aggiornamento password…','Sto salvando le nuove credenziali'],updateRegion:['Salvataggio colore…','Aggiorno la regione'],recordExport:['Registrazione export…','Sto aggiornando lo storico'],getExportLog:['Caricamento…','Recupero lo storico export'],getHolidayConsolidated:['Caricamento consolidato…','Recupero ferie consolidate'],getHolidayConsolidatedReport:['Aggiornamento report…','Analizzo il consolidato ferie'],importHolidayConsolidated:['Importazione consolidato…','Aggiorno ferie consolidate'],getStoreOvertimeCheck:['Caricamento…','Analizzo straordinari e assenze'],importStoreOvertimeCheck:['Importazione…','Aggiorno straordinari negozi'],changeOwnPassword:['Aggiornamento password…','Sto salvando la modifica'],getActionPlans:['Caricamento…','Recupero gli Action Plan'],saveActionPlan:['Salvataggio…','Sto aggiornando l Action Plan'],getActionPlanReport:['Aggiornamento…','Calcolo il Report Action Plan'],saveStoreMenuConfig:['Salvataggio accessi…','Aggiorno il profilo NEGOZIO']};let globalBusyCount=0,globalBusyTimer=null,globalBusySafetyTimer=null;function resetGlobalBusy(){globalBusyCount=0;clearTimeout(globalBusyTimer);clearTimeout(globalBusySafetyTimer);$('#globalBusy')?.classList.remove('show')}function showGlobalBusy(action){if(!globalBusyCount){clearTimeout(globalBusySafetyTimer);globalBusySafetyTimer=setTimeout(()=>{console.warn('Indicatore caricamento globale ripristinato dopo attesa eccessiva');resetGlobalBusy()},60000)}globalBusyCount++;clearTimeout(globalBusyTimer);const el=$('#globalBusy'),t=$('#globalBusyTitle'),x=$('#globalBusyText'),copy=BUSY_LABELS[action]||['Caricamento…','Un attimo, sto aggiornando i dati'];if(t)t.textContent=copy[0];if(x)x.textContent=copy[1];globalBusyTimer=setTimeout(()=>{if(globalBusyCount>0)el?.classList.add('show')},450)}function hideGlobalBusy(){globalBusyCount=Math.max(0,globalBusyCount-1);if(!globalBusyCount)resetGlobalBusy()}window.addEventListener('agenda-busy-start',e=>showGlobalBusy(e.detail?.action));window.addEventListener('agenda-busy-end',hideGlobalBusy);
/* Indicatore discreto: sole letture in primo piano, senza ritardare la risposta. */
let agendaPageLoadCount=0,agendaPageLoadTimer=null,agendaPageLoadSafetyTimer=null;
function resetAgendaPageLoading(){
 agendaPageLoadCount=0;
 clearTimeout(agendaPageLoadTimer);clearTimeout(agendaPageLoadSafetyTimer);
 $('#pageLoading')?.classList.remove('show');
}
function agendaPageLoadStart(){
 if(!agendaPageLoadCount){
  clearTimeout(agendaPageLoadSafetyTimer);
  // Solo l'indicatore: le richieste API e i salvataggi proseguono normalmente.
  agendaPageLoadSafetyTimer=setTimeout(()=>{console.warn('Indicatore letture ripristinato dopo attesa eccessiva');resetAgendaPageLoading()},20000);
 }
 agendaPageLoadCount++;
 clearTimeout(agendaPageLoadTimer);
 agendaPageLoadTimer=setTimeout(()=>{
  if(agendaPageLoadCount>0&&!$('#appShell')?.classList.contains('hidden'))$('#pageLoading')?.classList.add('show');
 },220);
}
function agendaPageLoadEnd(){
 agendaPageLoadCount=Math.max(0,agendaPageLoadCount-1);
 if(!agendaPageLoadCount)resetAgendaPageLoading();
}
window.addEventListener('agenda-page-loading-start',agendaPageLoadStart);
window.addEventListener('agenda-page-loading-end',agendaPageLoadEnd);

function savedEventPayload(result){if(result&&typeof result==='object'&&result.event&&typeof result.event==='object')return {...result,...result.event};return result&&typeof result==='object'?result:{}}
function localEventFromServer(e,fallback={}){const src={...(fallback||{}),...savedEventPayload(e)},eventId=src.event_id||src.id||fallback?.event_id||fallback?.id||fallback?.client_key||newClientEventKey(),date=src.event_date||fallback?.event_date||'',storeId=src.store_id??fallback?.store_id??null,userId=src.user_id??fallback?.user_id??currentUser?.id??null;return {id:String(eventId),event_id:String(eventId),event_date:String(date||'').slice(0,10),end_date:src.end_date?String(src.end_date).slice(0,10):null,event_type:src.event_type||fallback?.event_type,store_id:storeId?String(storeId):null,user_id:userId?String(userId):null,note:src.note??fallback?.note??null,raw_text:src.raw_text??fallback?.raw_text??null,hours:src.hours??fallback?.hours??'',date_precision:src.date_precision||fallback?.date_precision||'DAY',editable_by_store:src.editable_by_store===true||String(src.editable_by_store)==='true'||String(src.editable_by_store)==='1'?1:0,client_key:src.client_key||fallback?.client_key||(typeof src.source_key==='string'&&src.source_key.startsWith('app:')?src.source_key:null),source_key:src.source_key||fallback?.source_key||null,source_year:src.source_year||fallback?.source_year||null,source_week:src.source_week||fallback?.source_week||null,source_cell:src.source_cell||fallback?.source_cell||null,dm_name:String(src.dm_name||fallback?.dm_name||''),created_at:src.created_at||fallback?.created_at||new Date().toISOString(),updated_at:src.updated_at||new Date().toISOString()}}
function applySavedEvent(e,fallback={}){const x=localEventFromServer(e,fallback),i=app.events.findIndex(v=>String(v.id)===String(x.id)),old=i>=0?app.events[i]:null;if(i>=0)app.events[i]=x;else app.events.push(x);if(currentUser?.role==='ADMIN'&&(x.event_type==='STORE_VISIT'||old?.event_type==='STORE_VISIT'))scheduleCalendarStoreStatsRefresh();return x}function removeSavedEvent(id){const old=app.events.find(e=>String(e.id)===String(id));app.events=app.events.filter(e=>String(e.id)!==String(id));if(currentUser?.role==='ADMIN'&&old?.event_type==='STORE_VISIT')scheduleCalendarStoreStatsRefresh()}
function optimisticInsertEvent(payload){const tempId='TMP:'+String(payload.client_key||newClientEventKey()),temp=localEventFromServer({...payload,event_id:tempId,created_at:new Date().toISOString(),updated_at:new Date().toISOString()},payload);temp.pending_status='saving';app.events.push(temp);return temp}
function optimisticReplaceEvent(tempId,saved,payload){app.events=app.events.filter(e=>String(e.id)!==String(tempId));return applySavedEvent(saved,payload)}
function confirmedCalendarEventId(saved){
 const value=savedEventPayload(saved),id=String(value.event_id||value.id||'').trim();
 return id&&!id.startsWith('TMP:')?id:''
}
function calendarEventRequiresVerification(error){return ['API_UNAVAILABLE','WRITE_CONFIRMATION_MISSING'].includes(String(error?.code||''))}
function unresolvedCalendarEvents(){return (app.events||[]).filter(e=>String(e.id).startsWith('TMP:'))}
/* FERIE del DM: le ore sono obbligatorie, perche' la stessa giornata compare in
   FERIE DM e ne scala il residuo. Nessuna scelta preimpostata: il DM deve dire
   esplicitamente se e' tutto il giorno o quante ore. Un evento storico senza
   ore vale una giornata intera. */
function ferieHoursLabel(v){const t=String(v??'').trim();if(!t)return 'Tutto il giorno (8h)';const n=holidayHours(t);return n>=8?'Tutto il giorno (8h)':holidayHoursFmt(n)+' h'}
function ferieHoursFieldMarkup(prefix,current,visible){const t=String(current??'').trim(),n=t?holidayHours(t):null,full=current!==null&&current!==undefined&&(!t||n>=8),part=n!==null&&n>0&&n<8;return `<fieldset id="${prefix}FerieHours" class="full ferie-hours-box${visible?'':' hidden'}"><legend>ORE DI FERIE · obbligatorio</legend><label class="ferie-hours-choice"><input type="radio" name="${prefix}FerieMode" value="FULL" ${full?'checked':''}> Tutto il giorno (8h)</label><label class="ferie-hours-choice"><input type="radio" name="${prefix}FerieMode" value="PART" ${part?'checked':''}> Ore</label><input id="${prefix}FerieValue" class="ferie-hours-value" type="text" inputmode="decimal" autocomplete="off" placeholder="es. 4 o 3,5" value="${part?holidayHoursFmt(n):''}" aria-label="Ore di ferie"></fieldset>`}
function ferieHoursRead(prefix){const mode=document.querySelector(`input[name="${prefix}FerieMode"]:checked`)?.value||'';if(mode==='FULL')return {ok:true,hours:8};if(mode!=='PART')return {ok:false,error:'Indica se le ferie sono per tutto il giorno (8h) o il numero di ore.'};const raw=String($(`#${prefix}FerieValue`)?.value||'').trim().replace(',','.'),n=Number(raw);if(!raw||!Number.isFinite(n)||n<=0||n>8||Math.abs(n*4-Math.round(n*4))>1e-9)return {ok:false,error:'Ore di ferie non valide: da 0,25 a 8, a quarti d\'ora.'};return {ok:true,hours:Math.round(n*100)/100}}
function ferieHoursWire(prefix,typeSelector){const box=$(`#${prefix}FerieHours`),type=$(typeSelector);if(!box||!type)return;const sync=()=>box.classList.toggle('hidden',type.value!=='DM_HOLIDAY');type.addEventListener('change',sync);sync();const val=$(`#${prefix}FerieValue`);if(val)val.addEventListener('focus',()=>{const r=box.querySelector('input[value="PART"]');if(r)r.checked=true})}
/* Su un negozio con piu' DM abbinati, una SV senza nome non dice nulla:
   il passaggio del cursore deve riportare la nota e il DM che l'ha scritta. */
function eventHoverTitle(e,label){const parti=[String(label||'')];if(e?.event_type==='DM_HOLIDAY')parti.push(ferieHoursLabel(e.hours));const nota=String(e?.note||e?.raw_text||'').trim();if(nota&&nota!==String(label||''))parti.push(nota);const dm=String(e?.dm_name||'').trim();if(dm)parti.push('DM: '+dm);const inSospeso=calendarPendingLabel(e);if(inSospeso)parti.push(inSospeso);return parti.filter(Boolean).join(' \u00b7 ')}
function calendarPendingLabel(event){return String(event?.id||'').startsWith('TMP:')?(event.pending_status==='unconfirmed'?'CONFERMA DA VERIFICARE':'SALVATAGGIO IN CORSO'):''}
async function submitNewCalendarEvent(payload,temp,successMessage){
 const requestUser=currentUser,requestApp=app,requestToken=String(window.AgendaSession?.getToken?.()||'');
 const stillCurrent=()=>currentUser===requestUser&&app===requestApp&&String(window.AgendaSession?.getToken?.()||'')===requestToken;
 try{
  const saved=await window.agendaCloudApi.request('createEvent',payload);
  // The request may finish after logout/login. Never apply its result to another user's calendar.
  if(!stillCurrent())return;
  if(!confirmedCalendarEventId(saved))throw new AgendaApiError('WRITE_CONFIRMATION_MISSING','Il server non ha confermato l’identificativo dell’evento.');
  optimisticReplaceEvent(temp.id,saved,payload);renderCalendar();toast(successMessage);
 }catch(err){
  if(!stillCurrent())return;
  if(calendarEventRequiresVerification(err)){
   const local=app.events.find(e=>String(e.id)===String(temp.id));
   if(local)local.pending_status='unconfirmed';
   renderCalendar();toast('Conferma non ricevuta. Verifica la presenza dell’evento prima di inserirlo nuovamente.',true);
  }else{
   removeSavedEvent(temp.id);renderCalendar();toast(err?.message||'Evento non salvato',true);
  }
 }
}

function restoreLocalEvent(snapshot){const i=app.events.findIndex(e=>String(e.id)===String(snapshot.id));if(i>=0)app.events[i]=snapshot;else app.events.push(snapshot)}
// Per-date sequencing prevents two overlapping range requests from rolling back newer cells.
const calendarSyncLatestByDate=new Map();
let calendarSyncRevision=0,calendarSyncContractRevision=0;
function calendarSyncDays(from,to){
 const days=[],end=Date.parse(to+'T00:00:00Z');
 for(let time=Date.parse(from+'T00:00:00Z');Number.isFinite(time)&&time<=end;time+=86400000)days.push(new Date(time).toISOString().slice(0,10));
 return days;
}
function calendarSyncInvalidateOverlappingFreshness(from,to){
 for(const key of calendarRangeFreshUntil.keys()){
  const parts=key.split('|');if(parts.length===2&&parts[0]<=to&&parts[1]>=from)calendarRangeFreshUntil.delete(key);
 }
}
async function syncCalendarRangeFromServer(from,to,expectedEventId=null,{force=false,silent=false}={}){
 const rangeKey=from+'|'+to,freshUntil=calendarRangeFreshUntil.get(rangeKey)||0;
 // STORE visibility is authorization-sensitive: do not use the local range shortcut.
 if(currentUser?.role!=='STORE'&&!force&&!expectedEventId&&freshUntil>Date.now())return app.events.filter(e=>e.event_date>=from&&e.event_date<=to);
 const requestUser=currentUser,requestApp=app,requestToken=String(window.AgendaSession?.getToken?.()||'');
 const days=calendarSyncDays(from,to),revision=++calendarSyncRevision;
 for(const day of days)calendarSyncLatestByDate.set(day,revision);
 calendarSyncContractRevision=revision;
 const action=currentUser?.role==='STORE'?'getStoreCalendarContext':'getCalendar';
 try{
 const cal=await window.agendaCloudApi.request(action,{from,to,__silent:silent,__force:force});
 // Never apply a reply from a previous account/session or an obsolete app snapshot.
 if(currentUser!==requestUser||app!==requestApp||String(window.AgendaSession?.getToken?.()||'')!==requestToken)return [];
 // Only the newest response may change visibility and directory policy.
 const currentContract=calendarSyncContractRevision===revision;
 // STORE authorization state is not per-date: an older policy reply must never update the view.
 if(currentUser?.role==='STORE'&&!currentContract)return [];
 if(currentContract){
  if(currentUser?.role==='STORE')setStoreCalendarContract(cal||{});
  syncStoreVisitVisibilityState(cal);
 }
 const visibleSV=currentUser?.role==='STORE'?cal?.store_visits_visible_to_stores===true:true;
 const fresh=(cal?.events||[]).filter(e=>e.event_type!=='DELETED'&&!(currentUser?.role==='STORE'&&!visibleSV&&e.event_type==='STORE_VISIT')).map(e=>localEventFromServer(e));
 if(expectedEventId&&!fresh.some(e=>String(e.id)===String(expectedEventId)))throw new AgendaApiError('WRITE_VERIFY_FAILED',"Il salvataggio è stato eseguito ma l'evento non è stato riletto dal calendario centrale. Riprova senza chiudere la finestra.");
 const currentDays=new Set(days.filter(day=>calendarSyncLatestByDate.get(day)===revision));
 if(!currentDays.size)return fresh;
 const relevantFresh=fresh.filter(e=>currentDays.has(e.event_date));
 // Reconcile only by exact server-returned client_key, not by matching event contents.
 const confirmedKeys=new Set(relevantFresh.filter(e=>e.client_key).map(e=>String(e.client_key)));
 const pending=app.events.filter(e=>currentDays.has(e.event_date)&&String(e.id).startsWith('TMP:')&&!confirmedKeys.has(String(e.client_key||'')));
 app.events=app.events.filter(e=>!currentDays.has(e.event_date)).concat(relevantFresh,pending);
 calendarSyncInvalidateOverlappingFreshness(from,to);
 if(currentDays.size===days.length)calendarRangeFreshUntil.set(rangeKey,Date.now()+30000);
 return fresh
 }catch(err){
  // Fail closed on current STORE request failure or invalid visibility contract.
  // A superseded response must never revoke newer verified permissions.
  if(requestUser?.role==='STORE'&&currentUser===requestUser&&app===requestApp&&String(window.AgendaSession?.getToken?.()||'')===requestToken&&calendarSyncContractRevision===revision){
   const wasReady=storeVisitsVisibilityReady;
   storeVisitsVisibleToStores=false;storeVisitsVisibilityReady=false;
   app.events=app.events.filter(e=>e.event_type!=='STORE_VISIT');
   calendarSyncInvalidateOverlappingFreshness(from,to);
   if(storeCalendarReady())renderCalendar();
   if(wasReady)toast('Visibilità SV non verificabile: le SV sono nascoste fino a un aggiornamento riuscito.',true);
  }
  throw err;
 }
}
async function syncCalendarDateFromServer(date,expectedEventId=null){return syncCalendarRangeFromServer(date,date,expectedEventId,{force:!!expectedEventId})}
async function syncVisibleCalendarFromServer(force=false){if(!anchorMonday||!$('#weeksView'))return [];const dates=calendarDates();if(!dates.length)return [];return syncCalendarRangeFromServer(isoDate(dates[0]),isoDate(dates.at(-1)),null,{force})}
function newClientEventKey(){try{return 'app:'+crypto.randomUUID()}catch(_){return 'app:'+Date.now()+':'+Math.random().toString(36).slice(2)}}
function setLoginProgress(title,detail){const progress=$('#loginProgress');if(!progress)return;const heading=$('#loginProgressTitle'),text=$('#loginProgressText');if(heading)heading.textContent=title;if(text)text.textContent=detail;progress.classList.remove('hidden')}
async function login(e){e.preventDefault();const errorEl=$('#loginError'),progress=$('#loginProgress'),btn=$('#loginSubmitBtn');errorEl.textContent='';errorEl.classList.remove('login-error-fun');progress.classList.add('hidden');btn.disabled=true;btn.textContent='Verifico…';setLoginProgress('Verifica delle credenziali…','Controllo ID e password.');const username=$('#loginUsername').value.trim(),password=$('#loginPassword').value;let authenticated=false;try{const result=await window.agendaCloudApi.login(username,password,{prefetch_ranges:{admin:agendaSessionDefaultRange(true),other:agendaSessionDefaultRange(false)},__timeout:90000});authenticated=true;setLoginProgress('Accesso riuscito','Caricamento del profilo e delle impostazioni…');btn.textContent='Carico agenda…';window.agendaCloudApi.clearCache();window.AgendaSession.setSession(result.token,result.user);agendaBootSnapshotClear();agendaBootStale=false;agendaBootSeed=result.bootstrap&&result.bootstrap.action?{key:agendaBootKey(result.bootstrap.action,result.bootstrap.params),data:result.bootstrap.data,save:true}:null;currentUser=normalizeCurrentUser(result.user);storeCalendarDirectory=[];storeCalendarContract=null;agendaPrefetchStarted=false;calendarRangeFreshUntil.clear();app=emptyCloudCache();prepareCalendarDefaultsForSession();setLoginProgress('Caricamento dati…','Sincronizzazione del calendario e delle informazioni disponibili.');await refreshCloudState();setLoginProgress('Apertura AGENDA DM…','Preparazione della tua area di lavoro.');if(currentUser?.role==='STORE'&&!storeCalendarReady())throw new AgendaApiError('STORE_CALENDAR_NOT_READY','Il calendario del negozio non è stato inizializzato.');showApp()}catch(err){progress.classList.add('hidden');if(authenticated){window.AgendaSession.clearSession();currentUser=null;storeCalendarDirectory=[];storeCalendarContract=null;app=emptyCloudCache();$('#appShell').classList.add('hidden');$('#loginView').classList.remove('hidden')}errorEl.classList.add('login-error-fun');if(!authenticated&&err?.code==='INVALID_CREDENTIALS')errorEl.textContent='Ops! ID e password non si riconoscono 😄 Controllali e riprova.';else errorEl.textContent='Accesso non completato: '+(err?.message||'servizio momentaneamente non disponibile.');console.error('Login/bootstrap error',err)}finally{progress.classList.add('hidden');btn.disabled=false;btn.textContent='Accedi'}}
async function toggleRMAdminMode(){
 if(rmAdminOriginalUser){
  window.AgendaAdminContext=null;currentUser=rmAdminOriginalUser;rmAdminOriginalUser=null;rmAdminSelectedDmId='';window.agendaCloudApi?.clearCache?.();app=emptyCloudCache();prepareCalendarDefaultsForSession();try{await refreshCloudState();showApp()}catch(err){toast(err.message,true)}return;
 }
 if(!isRetailManager()||!isSuperAdmin())return;
 try{await ensureProfileDirectory(true)}catch(err){toast(err.message,true);return}
 const dms=profileDirectory?.dms||[];if(!dms.length){toast('Nessun DM disponibile',true);return}
 showModal('Attiva modalità ADMIN',`<form id="rmAdminModeForm" class="stack"><p>Seleziona il distretto da amministrare. Il tuo profilo RM rimane invariato.</p><label>DM di riferimento<select id="rmAdminModeDm" required>${dms.map(x=>`<option value="${esc(x.dm_id)}">${esc(x.display_name||x.username)}</option>`).join('')}</select></label><button class="btn primary" type="submit">Entra come ADMIN</button></form>`);
 $('#rmAdminModeForm').onsubmit=async e=>{e.preventDefault();const chosen=$('#rmAdminModeDm').value;closeModal();const original={...currentUser};rmAdminOriginalUser=original;rmAdminSelectedDmId=chosen;window.AgendaAdminContext={admin_mode:true,target_dm_id:chosen};currentUser={...currentUser,role:'ADMIN',profile_role:'ADMIN',admin_id:chosen,admin_enabled:true};window.agendaCloudApi?.clearCache?.();app=emptyCloudCache();prepareCalendarDefaultsForSession();try{await refreshCloudState();showApp()}catch(err){window.AgendaAdminContext=null;currentUser=original;rmAdminOriginalUser=null;toast(err.message,true);await refreshCloudState();showApp()}};
}
function applyRoleNavigation(){const rm=isRetailManager();updateDmDashboardLink();$$('.rm-hidden').forEach(x=>x.classList.toggle('hidden',rm));const adminBtn=$('#rmAdminProfileBtn');if(adminBtn){adminBtn.classList.toggle('hidden',!(rm&&isSuperAdmin()||!!rmAdminOriginalUser));adminBtn.textContent=rmAdminOriginalUser?'Torna a RM':'Modalità ADMIN'}$$('.rm-only').forEach(x=>x.classList.toggle('hidden',!rm));if(rm){$$('.nav-section:not(.rm-only)').forEach(x=>x.classList.add('hidden'));$$('.admin-only,.store-only,.super-admin-only').forEach(x=>x.classList.add('hidden'));$$('.nav-launch-btn.rm-launch-access').forEach(x=>x.classList.remove('hidden'));if(isSuperAdmin())$('#page-storemenu')?.classList.remove('hidden')}else{$$('.nav-section.rm-only').forEach(x=>x.classList.add('hidden'))}}
function showApp(){if(!currentUser)return;updateDmDashboardLink();$$('.nav-section:not(.rm-only):not(.admin-only):not(.super-admin-only)').forEach(section=>section.classList.remove('hidden'));document.body.classList.toggle('agenda-store-profile',currentUser.role==='STORE');agendaDmCache=null;if(currentUser.role==='STORE'&&!storeCalendarReady())throw new AgendaApiError('STORE_CALENDAR_NOT_READY','Il calendario NEGOZIO deve essere caricato prima di mostrare la Web App.');calendarLocked=true;updateStoreVisitVisibilityButton();calendarStoreStatsYear=null;calendarStoreStatsByStore=new Map();if(currentUser.role==='STORE'){calendarRegionSelection.clear();calendarStoreSelection.clear()}$('#loginView').classList.add('hidden');$('#appShell').classList.remove('hidden');resetAgendaPageLoading();resetGlobalBusy();const badgeStore=currentUser.role==='STORE'?storeById(currentUser.store_id):null,storeCode=badgeStore?.code||currentUser.store_code||currentUser.username||'',storeName=badgeStore?.name||currentUser.store_name||currentUser.display_name||'',profile=(currentUser.profile_role||'')+(currentUser.admin_enabled?' / ADMIN':'');$('#userBadge').textContent=currentUser.role==='ADMIN'?`${currentUser.display_name||currentUser.username} · ${profile}`:isRetailManager()?`${currentUser.display_name||currentUser.username} · RM`:profile==='SM'?`SM · ${storeCode}${storeCode&&storeName?' · ':''}${storeName}`:`${storeCode}${storeCode&&storeName?' · ':''}${storeName}`;$$('.admin-only').forEach(x=>x.classList.toggle('hidden',currentUser.role!=='ADMIN'));$$('.super-admin-only').forEach(x=>x.classList.toggle('hidden',!isSuperAdmin()));$$('.store-only').forEach(x=>x.classList.toggle('hidden',currentUser.role!=='STORE'));applyStoreMenuVisibility();applyRoleNavigation();applyProfileMenuVisibility();const elencoTelefono=currentUser.role==='ADMIN'||currentUser.role==='STORE';$('#calendarCard').classList.toggle('phone-agenda',elencoTelefono);$('#mobileAgenda').classList.toggle('phone-agenda',elencoTelefono);if($('#phoneViewToggle'))$('#phoneViewToggle').classList.toggle('available',elencoTelefono);if(isRetailManager()){initRM();const firstRm=['rmcalendar','rmholidays','rmovertime','rmactionplans'].find(profileMenuAllowed);if(firstRm)switchPage(firstRm);else if(isSuperAdmin())switchPage('storemenu');return}initSelectors();initHolidayControls();initOvertimeControls();updateCalendarLockUI();if(currentUser.role!=='STORE'||storePageEnabled('calendar'))renderCalendar();if(currentUser.role==='ADMIN'){if(profileMenuAllowed('agenda')){agendaDmFocusTodayPending=true;switchPage('agenda')}populateReportFilters();renderStoresRegions();renderUsers();renderAudit();/* statistiche negozi (solo tooltip): dopo l'avvio, non in concorrenza con il caricamento iniziale */agendaRunWhenIdle(()=>loadCalendarStoreStats(false),4000);if(isSuperAdmin()){renderStoreMenuSettings();ensureProfileDirectory(false).then(()=>renderUsers()).catch(()=>{})}else if(!profileMenuAllowed('calendar')){const first=$$('.nav-btn[data-page]').find(b=>!b.classList.contains('hidden')&&profileMenuAllowed(b.dataset.page));if(first)switchPage(first.dataset.page);else showStoreNoAccessPage()}}else{const first=firstEnabledStorePage();if(first)switchPage(first);else showStoreNoAccessPage()}scheduleAgendaPrefetch()}
async function logout(){
 if(currentUser?.role==='STORE'&&(holidayPlanQueue.size||holidaySaveInFlight)&&!window.confirm('Ci sono modifiche al planning ferie non ancora confermate. Uscendo potrebbero andare perse. Vuoi uscire comunque?'))return;
 if(unresolvedCalendarEvents().length&&!window.confirm('Ci sono eventi del calendario senza conferma server. Verificane prima la presenza: gli avvisi locali andranno persi. Vuoi uscire?'))return;
 const remoteLogout=window.agendaCloudApi.logout().catch(()=>{});resetSessionUi();void remoteLogout}
/* Pulizia completa dello stato dell'utente: la usano il logout e la sessione
   scaduta, cosi' al login successivo non restano dati o modalita' (es. RM in
   modalita ADMIN) dell'utente precedente. */
function resetSessionUi(message=''){
 agendaBootSnapshotClear();agendaBootSeed=null;agendaBootStale=false;
 clearTimeout(holidayPlanTimer);holidayPlanTimer=null;holidayPlanQueue.clear();holidaySaveRetryRequired=false;++holidayPlanningRequestSequence;++actionPlanLoadSequence;holidayPlanningCache=null;
 storeVisitsVisibilityReady=false;storeVisitsVisibleToStores=true;document.body.classList.remove('agenda-store-profile');window.AgendaAdminContext=null;rmAdminOriginalUser=null;rmAdminSelectedDmId='';window.agendaCloudApi.clearCache();window.AgendaSession.clearSession();currentUser=null;storeCalendarDirectory=[];storeCalendarContract=null;storeMenuConfig=null;profileDirectory=null;accountLinks={};accountLinkDefaults={};linksState=null;linksAccountId='';linksDirty=false;rmSelectedDmId='';rmCalendarDmId='';rmCalendarCache=null;rmHolidayReportCache=null;rmHolidayConsolidatedCache=null;rmHolidayConsolidatedReportCache=null;rmHolidayPlanningCache=null;rmOvertimeCache=null;rmActionPlansCache=null;rmActionReportCache=null;agendaPrefetchStarted=false;calendarRangeFreshUntil.clear();calendarStoreStatsYear=null;calendarStoreStatsByStore=new Map();calendarStoreStatsLoading=null;clearTimeout(calendarStoreStatsRefreshTimer);window.agendaCloudApi?.clearCache?.();app=emptyCloudCache();calendarRegionSelection.clear();calendarStoreSelection.clear();resetAgendaPageLoading();resetGlobalBusy();$('#appShell').classList.add('hidden');$('#loginView').classList.remove('hidden');$('#loginPassword').value='';if($('#loginError')){$('#loginError').textContent=message;$('#loginError').classList.remove('login-error-fun')}$('#loginProgress')?.classList.add('hidden')}
function initSelectors(){const cur=isoWeekInfo(new Date()),isAdmin=currentUser?.role==='ADMIN',defaultWeek=isAdmin?Math.max(1,cur.week-3):cur.week;const years=[2024,2025,2026,2027,2028];$('#yearSelect').innerHTML=years.map(y=>`<option ${y===cur.year?'selected':''}>${y}</option>`).join('');fillWeekSelect($('#weekSelect'),cur.year,defaultWeek);$('#weeksView').value=isAdmin?'8':'4';anchorMonday=isoMonday(cur.year,defaultWeek);calendarRegionSelection.clear();calendarStoreSelection.clear();calendarAutoFit=false;calendarZoom=isAdmin?20:100;calendarInitialTodayFocusPending=true;populateCalendarFilters();const reloadVisible=async()=>{try{await syncVisibleCalendarFromServer()}catch(err){console.warn('Aggiornamento calendario non riuscito.',err)}renderCalendar()};$('#yearSelect').onchange=async()=>{const y=Number($('#yearSelect').value);fillWeekSelect($('#weekSelect'),y,1);anchorMonday=isoMonday(y,1);await reloadVisible();if(currentUser?.role==='ADMIN')loadCalendarStoreStats(false)};$('#weekSelect').onchange=async()=>{anchorMonday=isoMonday(Number($('#yearSelect').value),Number($('#weekSelect').value));await reloadVisible()};$('#weeksView').onchange=reloadVisible}
function calendarFilterBaseStores(){if(isStoreCalendarUser())return storeCalendarDirectory.filter(x=>x.active);const active=(app?.stores||[]).filter(x=>x.active),allowed=new Set(allowedStoreIds().map(String));return active.filter(x=>allowed.has(String(x.id)))}
function multiFilterSummary(kind){const set=kind==='region'?calendarRegionSelection:calendarStoreSelection;if(!set.size)return kind==='region'?'Tutte le regioni':'Tutti i negozi';const total=kind==='region'?[...new Set(calendarFilterBaseStores().map(x=>x.region))].length:calendarFilterAvailableStores().length;if(set.size===total)return kind==='region'?'Tutte le regioni':'Tutti i negozi';if(set.size===1){const v=[...set][0];if(kind==='region')return v;const st=storeById(v);return st?st.name:'1 selezionato'}return `${set.size} selezionati`}
function calendarFilterAvailableStores(){const base=calendarFilterBaseStores();return base.filter(x=>!calendarRegionSelection.size||calendarRegionSelection.has(x.region)).sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name))}
function renderMultiFilter(kind){const isRegion=kind==='region', optionsEl=$(isRegion?'#calendarRegionOptions':'#calendarStoreOptions'), button=$(isRegion?'#calendarRegionButton':'#calendarStoreButton');if(!optionsEl||!button)return;const search=(($(isRegion?'#calendarRegionSearch':'#calendarStoreSearch')?.value)||'').trim().toLowerCase();let html='';if(isRegion){const regs=[...new Set(calendarFilterBaseStores().map(x=>x.region))].sort((a,b)=>a.localeCompare(b));html=regs.filter(r=>!search||r.toLowerCase().includes(search)).map(r=>`<label class="multi-filter-option"><input type="checkbox" value="${esc(r)}" ${calendarRegionSelection.has(r)?'checked':''}><span class="filter-color" style="background:${esc(regionColor(r))}"></span><span>${esc(r)}</span></label>`).join('')}else{const stores=calendarFilterAvailableStores();html=stores.filter(s=>!search||`${s.name} ${s.code||''} ${s.region}`.toLowerCase().includes(search)).map(s=>`<label class="multi-filter-option"><input type="checkbox" value="${s.id}" ${calendarStoreSelection.has(String(s.id))?'checked':''}><span class="filter-color" style="background:${esc(regionColor(s.region))}"></span><span><strong>${esc(s.name)}</strong><small>${esc(s.code||'—')} · ${esc(s.region)}</small></span></label>`).join('')}optionsEl.innerHTML=html||'<div class="multi-filter-empty">Nessun risultato</div>';button.textContent=multiFilterSummary(kind);optionsEl.querySelectorAll('input[type=checkbox]').forEach(cb=>cb.onchange=()=>{const set=isRegion?calendarRegionSelection:calendarStoreSelection;if(cb.checked)set.add(cb.value);else set.delete(cb.value);if(isRegion){const valid=new Set(calendarFilterAvailableStores().map(s=>String(s.id)));calendarStoreSelection=new Set([...calendarStoreSelection].filter(id=>valid.has(String(id))));renderMultiFilter('store')}renderMultiFilter(kind);renderCalendar()})}
function positionMultiFilterMenu(menu,button){if(!menu||!button)return;const r=button.getBoundingClientRect(),w=Math.max(245,Math.min(330,window.innerWidth-20));let left=Math.min(r.left,window.innerWidth-w-10);left=Math.max(10,left);let top=r.bottom+4;const maxH=Math.min(390,window.innerHeight-top-10);if(maxH<190){top=Math.max(10,r.top-394)}menu.style.left=left+'px';menu.style.top=top+'px';menu.style.width=w+'px';menu.style.maxHeight=Math.max(180,Math.min(390,window.innerHeight-top-10))+'px'}
function openMultiFilter(kind){const isRegion=kind==='region',menu=$(isRegion?'#calendarRegionMenu':'#calendarStoreMenu'),button=$(isRegion?'#calendarRegionButton':'#calendarStoreButton'),other=$(isRegion?'#calendarStoreMenu':'#calendarRegionMenu');if(!menu)return;if(other)other.classList.add('hidden');const willOpen=menu.classList.contains('hidden');menu.classList.toggle('hidden',!willOpen);button?.setAttribute('aria-expanded',String(willOpen));if(willOpen){renderMultiFilter(kind);positionMultiFilterMenu(menu,button);setTimeout(()=>$(isRegion?'#calendarRegionSearch':'#calendarStoreSearch')?.focus(),0)}}
function applyMultiFilterAction(kind,action){const isRegion=kind==='region';if(action==='clear'){if(isRegion)calendarRegionSelection.clear();else calendarStoreSelection.clear()}else if(action==='all'){if(isRegion)calendarRegionSelection=new Set([...new Set(calendarFilterBaseStores().map(x=>x.region))]);else calendarStoreSelection=new Set(calendarFilterAvailableStores().map(x=>String(x.id)))}if(isRegion){const valid=new Set(calendarFilterAvailableStores().map(s=>String(s.id)));calendarStoreSelection=new Set([...calendarStoreSelection].filter(id=>valid.has(String(id))));renderMultiFilter('store')}renderMultiFilter(kind);renderCalendar()}
function populateCalendarFilters(){if(!$('#calendarRegionFilter')||!$('#calendarStoreFilter'))return;const validRegions=new Set(calendarFilterBaseStores().map(s=>s.region));calendarRegionSelection=new Set([...calendarRegionSelection].filter(x=>validRegions.has(x)));const validStores=new Set(calendarFilterAvailableStores().map(s=>String(s.id)));calendarStoreSelection=new Set([...calendarStoreSelection].filter(x=>validStores.has(String(x))));renderMultiFilter('region');renderMultiFilter('store');$('#calendarRegionButton').onclick=()=>openMultiFilter('region');$('#calendarStoreButton').onclick=()=>openMultiFilter('store');$('#calendarRegionSearch').oninput=()=>renderMultiFilter('region');$('#calendarStoreSearch').oninput=()=>renderMultiFilter('store');$$('[data-filter-action]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();applyMultiFilterAction(b.dataset.filterKind,b.dataset.filterAction)});if(!document.body.dataset.multiFilterCloseBound){document.body.dataset.multiFilterCloseBound='1';document.addEventListener('click',e=>{if(!e.target.closest('.multi-filter')){$('#calendarRegionMenu')?.classList.add('hidden');$('#calendarStoreMenu')?.classList.add('hidden');$('#calendarRegionButton')?.setAttribute('aria-expanded','false');$('#calendarStoreButton')?.setAttribute('aria-expanded','false')}})}}
function refreshCalendarStores(){renderMultiFilter('store')}
function calendarFilteredStores(){const base=calendarFilterBaseStores().sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name));if(isStoreCalendarUser())return base;return base.filter(x=>(!calendarRegionSelection.size||calendarRegionSelection.has(x.region))&&(!calendarStoreSelection.size||calendarStoreSelection.has(String(x.id))))}
function fillWeekSelect(sel,year,selected){const n=weeksInYear(year);sel.innerHTML=Array.from({length:n},(_,i)=>`<option value="${i+1}" ${i+1===selected?'selected':''}>W${String(i+1).padStart(2,'0')}</option>`).join('')}
function syncAnchor(d){anchorMonday=mondayOf(d);const inf=isoWeekInfo(anchorMonday),ys=$('#yearSelect'),ws=$('#weekSelect');if(ys){if(![...ys.options].some(o=>Number(o.value||o.textContent)===inf.year)){const o=document.createElement('option');o.value=String(inf.year);o.textContent=String(inf.year);ys.appendChild(o)}ys.value=String(inf.year)}if(ws)fillWeekSelect(ws,inf.year,inf.week)}
function focusCurrentCalendarWeek(force=false){const wrap=$('#calendarWrap');if(!wrap)return false;if(!wrap.offsetParent&&!wrap.offsetHeight)return false;const monday=isoDate(mondayOf(new Date())),row=wrap.querySelector(`tr.day-start[data-date="${monday}"]`)||wrap.querySelector('tr.today-group.day-start');if(!row)return false;const head=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cal-head'))||0;wrap.scrollTop=Math.max(0,row.offsetTop-head-4);if(!force)calendarInitialTodayFocusPending=false;return true}
function calendarDefaultMonday(){const cur=isoWeekInfo(new Date());return isoMonday(cur.year,currentUser?.role==='ADMIN'?Math.max(1,cur.week-3):cur.week)}
/* All'apertura il calendario deve mostrare la settimana di oggi. Se l'intervallo
   visibile non la contiene piu', si torna all'intervallo predefinito del ruolo;
   altrimenti basta riportare lo scorrimento sulla riga di oggi. */
async function openCalendarOnCurrentWeek(){ if(!$('#calendarWrap'))return; const today=isoDate(new Date()); let dates=anchorMonday?calendarDates():[]; const dentro=dates.length&&isoDate(dates[0])<=today&&today<=isoDate(dates.at(-1)); if(!dentro){ syncAnchor(calendarDefaultMonday()); try{await syncVisibleCalendarFromServer()}catch(err){console.warn('Aggiornamento calendario non riuscito.',err)} renderCalendar() } calendarInitialTodayFocusPending=true; /* In modalita elenco non c'e' una tabella da scorrere: ci si porta sul giorno di oggi. */ requestAnimationFrame(()=>requestAnimationFrame(()=>{ const elenco=$('#mobileAgenda'); if(elenco&&elenco.offsetParent){ const oggi=elenco.querySelector('.agenda-day.today'); if(oggi)oggi.scrollIntoView({block:'center'}); return } if(!focusCurrentCalendarWeek(false))requestAnimationFrame(()=>focusCurrentCalendarWeek(false)) })) }
function goToToday(){const now=new Date();syncAnchor(now);calendarInitialTodayFocusPending=true;renderCalendar();requestAnimationFrame(()=>requestAnimationFrame(()=>focusCurrentCalendarWeek(false)))}
function calendarDates(){const mode=$('#weeksView').value||'4';if(mode==='all'){const y=Number($('#yearSelect').value||isoWeekInfo(anchorMonday).year),start=isoMonday(y,1),n=weeksInYear(y)*7;return Array.from({length:n},(_,i)=>addDays(start,i))}const n=Number(mode)*7;return Array.from({length:n},(_,i)=>addDays(anchorMonday,i))}
function groupedSpans(dates,keyFn,labelFn){const out=[];let start=0;for(let i=1;i<=dates.length;i++){if(i===dates.length||keyFn(dates[i])!==keyFn(dates[start])){out.push({label:labelFn(dates[start]),span:i-start});start=i}}return out}
function visibleEvents(){const ids=new Set(allowedStoreIds());return (app?.events||[]).filter(e=>(e.store_id==null||ids.has(String(e.store_id)))&&eventVisibleToCalendarViewer(e))}
let calendarClickDelegationReady=false;
function ensureCalendarClickDelegation(){if(calendarClickDelegationReady)return;const wrap=$('#calendarWrap');if(!wrap)return;wrap.addEventListener('click',e=>{const flag=e.target.closest?.('[data-info-flag]');if(flag&&wrap.contains(flag)){e.stopPropagation();openCell(null,flag.dataset.date,null,'NOTE');return}const chip=e.target.closest?.('.event-chip[data-event]');if(chip&&wrap.contains(chip)){e.stopPropagation();openCell(chip.dataset.store==='DM'?null:String(chip.dataset.store),chip.dataset.date,String(chip.dataset.event),chip.dataset.track||null);return}const cell=e.target.closest?.('[data-cell]');if(cell&&wrap.contains(cell))openCell(cell.dataset.store==='DM'?null:String(cell.dataset.store),cell.dataset.date,null,cell.dataset.track||null)});calendarClickDelegationReady=true}
function renderCalendar(){
  if(!anchorMonday)return;
  enforceStoreCalendarInvariant();
  const dates=calendarDates(),today=isoDate(new Date());
  const start=isoDate(dates[0]),end=isoDate(dates.at(-1));
  const evs=visibleEvents().filter(e=>e.event_date>=start&&e.event_date<=end);
  const idx=new Map();
  for(const e of evs){const k=eventDateKey(e.store_id,e.event_date);if(!idx.has(k))idx.set(k,[]);idx.get(k).push(e)}
  const stores=calendarFilteredStores();
  const regionSpans=[];
  for(const st of stores){const last=regionSpans.at(-1);if(last&&last.region===st.region)last.span++;else regionSpans.push({region:st.region,span:1,color:regionColor(st.region)})}
  const monthRuns=[],weekRuns=[];
  dates.forEach((d,i)=>{
    const mk=`${d.getFullYear()}-${d.getMonth()}`,ml=`${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const wk=isoWeekInfo(d),wkey=`${wk.year}-${wk.week}`,wl=`W${String(wk.week).padStart(2,'0')}`;
    const lm=monthRuns.at(-1);if(lm&&lm.key===mk)lm.days++;else monthRuns.push({key:mk,label:ml,start:i,days:1});
    const lw=weekRuns.at(-1);if(lw&&lw.key===wkey)lw.days++;else weekRuns.push({key:wkey,label:wl,start:i,days:1});
  });
  const monthForDay=new Map(),weekForDay=new Map();
  monthRuns.forEach((run,ri)=>{run.centerRow=run.start*3+Math.floor(run.days*3/2);for(let i=run.start;i<run.start+run.days;i++)monthForDay.set(i,{...run,index:ri})});
  weekRuns.forEach((run,ri)=>{run.centerRow=run.start*3+Math.floor(run.days*3/2);for(let i=run.start;i<run.start+run.days;i++)weekForDay.set(i,{...run,index:ri})});
  const regionStartIds=new Set(stores.filter((st,i)=>i===0||stores[i-1].region!==st.region).map(st=>st.id));
  let h=`<table class="calendar transposed ${currentUser.role==='STORE'?'store-view':''}"><thead>`;
  h+='<tr><th class="date-month-head" rowspan="2"><span class="axis-head-vertical">MESE</span></th><th class="date-week-head" rowspan="2"><span class="axis-head-vertical">SETTIMANA</span></th><th class="date-day-head" rowspan="2"><span class="axis-head-vertical">GIORNO</span></th><th class="key-point-head" rowspan="2"><span class="axis-head-vertical">KEY POINT</span></th>';
  h+='<th class="dm-absence-head" rowspan="2"><span class="store-name-vertical info-varie-vertical">INFO VARIE</span></th>';
  h+=regionSpans.map((x,i)=>`<th class="region-band band-${i%2?'b':'a'}" colspan="${x.span}" style="--region-tint:${esc(x.color)}">${esc(x.region||'—')}</th>`).join('')+'</tr>';
  h+='<tr>'+stores.map(st=>{const own=currentUser.role==='STORE'&&String(st.id)===String(currentUser.store_id);return `<th class="store-head store-tint ${regionStartIds.has(st.id)?'region-edge':''} ${own?'own-store-col':''}" style="--region-tint:${esc(regionColor(st.region))}" ${currentUser.role==='ADMIN'?`data-store-stats-id="${esc(st.id)}"`:`title="${esc(st.name)}${own?' · Il tuo negozio':' · Attività DM'}"`}><span class="store-name-vertical">${esc(st.name)}</span></th>`}).join('')+'</tr></thead><tbody>';
  dates.forEach((d,di)=>{
    const ds=isoDate(d),isWeekend=[0,6].includes(d.getDay()),isSunday=d.getDay()===0,isToday=ds===today,dayMeta={ds,isWeekend,isSunday,isToday},holidayName=itHolidayName(d);
    const monthRun=monthForDay.get(di),weekRun=weekForDay.get(di),isWeekStart=di===weekRun.start;
    const tracks=[['DM','dm'],['SM','sm'],['NOTE','note']];
    tracks.forEach(([track,cls],ti)=>{
      const globalRow=di*3+ti;
      const rowClasses=[`track-${cls}`,isWeekend?'weekend-row':'',isSunday?'sunday-row':'',holidayName?'holiday-row':'',isToday?'today-group':'',ti===0?'day-start':'',ti===2?'day-end':'',isWeekStart&&ti===0?'week-start-row':''].filter(Boolean).join(' ');
      h+=`<tr class="${rowClasses}" data-date="${ds}" data-track="${track}">`;
      const monthLabel=globalRow===monthRun.centerRow?`<span class="group-label-vertical">${esc(monthRun.label)}</span>`:'';
      const isMonthEnd=di===monthRun.start+monthRun.days-1&&ti===2;
      const weekLabel=globalRow===weekRun.centerRow?`<span class="group-label-vertical">${esc(weekRun.label)}</span>`:'';
      const dayLabel=ti===1?`<strong>${DAYS[d.getDay()]}</strong><span>${d.getDate()}</span>`:'';
      h+=`<td class="date-month band-${monthRun.index%2?'b':'a'} ${monthLabel?'has-group-label':''} ${isMonthEnd?'month-end':''}">${monthLabel}</td>`;
      h+=`<td class="date-week band-${weekRun.index%2?'b':'a'} ${weekLabel?'has-group-label':''}">${weekLabel}</td>`;
      h+=`<td class="date-day ${isWeekend?'weekend':''} ${isSunday?'sunday':''} ${holidayName?'holiday':''} ${isToday?'today':''}"${holidayName?` title="${esc(holidayName)}"`:''}>${dayLabel}</td>`;
      h+=`<td class="key-point-cell"><span class="track-label ${cls}">${track==='NOTE'?'NOTE':track}</span></td>`;
      h+=renderTransposedDmCell(d,idx,track,dayMeta);
      for(const st of stores)h+=renderTransposedStoreCell(st,d,idx,track,regionStartIds.has(st.id),dayMeta);
      h+='</tr>';
    });
  });
  h+='</tbody></table>';
  $('#calendarWrap').innerHTML=h;
  ensureCalendarClickDelegation();
  renderMobileAgenda(dates,idx);
  requestAnimationFrame(()=>{calendarAutoFit?fitCalendarVisual(false):applyCalendarZoom();if(calendarInitialTodayFocusPending)requestAnimationFrame(()=>focusCurrentCalendarWeek(false))})
}
function eventsForTrack(events,track){if(track==='DM')return events.filter(e=>e.event_type==='STORE_VISIT');if(track==='SM')return events.filter(e=>['SM_HOLIDAY','SM_REST','SM_TRANSFER'].includes(e.event_type));if(track==='NOTE')return events.filter(e=>e.event_type==='NOTE');return events}
function renderTransposedStoreCell(st,d,idx,track,regionEdge=false,dayMeta){
  const ds=dayMeta.ds,events=idx.get(eventDateKey(st.id,ds))||[],filtered=eventsForTrack(events,track),tip=calendarEventNoteTooltip(filtered);
  let chips='';
  if(track==='NOTE')chips=filtered.length?`<button class="event-chip note ${calendarPendingLabel(filtered[0])?'calendar-pending-event':''}" data-event="${filtered[0].id}" data-store="${st.id}" data-date="${ds}" data-track="NOTE" title="${esc(eventHoverTitle(filtered[0],'Nota'))}" aria-label="${esc(eventHoverTitle(filtered[0],'Nota'))}">N</button>`:'';
  else chips=filtered.map(e=>{const m=typeMeta[e.event_type]||typeMeta.NOTE;return `<button class="event-chip ${m.cls} ${calendarPendingLabel(e)?'calendar-pending-event':''}" data-event="${e.id}" data-store="${st.id}" data-date="${ds}" data-track="${track}" title="${esc(eventHoverTitle(e,m.label))}" aria-label="${esc(eventHoverTitle(e,m.label))}">${m.abbr}</button>`}).join('');
  const weekend=dayMeta.isWeekend,sunday=dayMeta.isSunday,today=dayMeta.isToday;
  const own=currentUser.role==='STORE'&&String(st.id)===String(currentUser.store_id);
  return `<td class="store-cell cell-click ${regionEdge?'region-edge':''} ${own?'own-store-col':''} ${weekend?'weekend':''} ${sunday?'sunday':''} ${today?'today':''} ${track==='NOTE'&&filtered.length?'has-note':''}" data-cell data-store="${st.id}" data-date="${ds}" data-track="${track}" data-has-events="${filtered.length?'1':'0'}" ${tip?`data-tooltip="${esc(tip)}"`:''}><div class="day-cell">${chips}</div></td>`
}
function renderTransposedDmCell(d,idx,track,dayMeta){
  const ds=dayMeta.ds,events=idx.get(eventDateKey(null,ds))||[];
  let filtered=[];
  if(track==='DM')filtered=events.filter(e=>e.event_type==='DM_HOLIDAY'||e.event_type==='SMART_WORKING'||e.event_type==='DM_OFFICE');
  else if(track==='SM')filtered=events.filter(e=>e.event_type==='CALL_DISTRICT'||e.event_type==='DISTRICT_MEETING');
  else if(track==='NOTE')filtered=events.filter(e=>e.event_type==='NOTE');
  const tip=calendarEventNoteTooltip(filtered);
  const holidays=filtered.filter(e=>e.event_type==='DM_HOLIDAY'),calls=filtered.filter(e=>e.event_type==='CALL_DISTRICT'),notes=filtered.filter(e=>e.event_type==='NOTE');
  let chips=holidays.concat(filtered.filter(e=>e.event_type==='SMART_WORKING'),filtered.filter(e=>e.event_type==='DM_OFFICE')).map(e=>{const m=typeMeta[e.event_type];return `<button class="event-chip ${m.cls} ${calendarPendingLabel(e)?'calendar-pending-event':''}" data-event="${e.id}" data-store="DM" data-date="${ds}" data-track="${track}" title="${esc(eventHoverTitle(e,m.label))}" aria-label="${esc(eventHoverTitle(e,m.label))}">${m.abbr}</button>`}).join('');
  if(track==='SM'&&calls.length)chips+=calls.map(e=>`<button class="event-chip call-district ${calendarPendingLabel(e)?'calendar-pending-event':''}" data-event="${e.id}" data-store="DM" data-date="${ds}" data-track="SM" aria-label="${esc('Call Distretto'+(calendarPendingLabel(e)?' · '+calendarPendingLabel(e):''))}" ${e.note?`data-tooltip="${esc(tooltipTextForEvents([e],'SM'))}"`:''}>${typeMeta.CALL_DISTRICT.abbr}</button>`).join('');
  const meetings=filtered.filter(e=>e.event_type==='DISTRICT_MEETING');
  if(track==='SM'&&meetings.length)chips+=meetings.map(e=>`<button class="event-chip district-meeting ${calendarPendingLabel(e)?'calendar-pending-event':''}" data-event="${e.id}" data-store="DM" data-date="${ds}" data-track="SM" aria-label="${esc('Riunione Distretto'+(calendarPendingLabel(e)?' · '+calendarPendingLabel(e):''))}" ${e.note?`data-tooltip="${esc(tooltipTextForEvents([e],'SM'))}"`:''}>${typeMeta.DISTRICT_MEETING.abbr}</button>`).join('');
  if(track==='NOTE'&&notes.length)chips+=`<button class="info-flag ${notes.some(e=>calendarPendingLabel(e))?'calendar-pending-event':''}" data-info-flag data-store="DM" data-date="${ds}" data-track="NOTE" aria-label="${esc('Info varie'+(notes.some(e=>calendarPendingLabel(e))?' · CONFERMA DA VERIFICARE':''))}" data-tooltip="${esc(tooltipTextForEvents(notes,'NOTE'))}">⚑</button>`;
  const weekend=dayMeta.isWeekend,sunday=dayMeta.isSunday,today=dayMeta.isToday;
  return `<td class="dm-absence-cell cell-click ${weekend?'weekend':''} ${sunday?'sunday':''} ${today?'today':''}" data-cell data-store="DM" data-date="${ds}" data-track="${track}" data-has-events="${filtered.length?'1':'0'}" ${tip?`data-tooltip="${esc(tip)}"`:''}><div class="day-cell">${chips}</div></td>`
}








let mobileAgendaClickDelegationReady=false;
function ensureMobileAgendaClickDelegation(){
 if(mobileAgendaClickDelegationReady)return;
 const host=$('#mobileAgenda');if(!host)return;
 host.addEventListener('click',e=>{
  const piu=e.target.closest?.('[data-mobile-add]');
  if(piu&&host.contains(piu)){ if(calendarLocked){toast('Calendario in sola consultazione. Tocca il lucchetto nella barra in alto per modificare.');return} mobileAgendaOpenPicker(piu.dataset.date);return }
  const voce=e.target.closest?.('[data-mobile-entry]');
  if(voce&&host.contains(voce)&&voce.dataset.store){openCell(voce.dataset.store,voce.dataset.date);return}
  const day=e.target.closest?.('[data-mobile-cell]');
  if(day&&host.contains(day)&&currentUser?.role==='STORE')openCell(currentUser.store_id,day.dataset.date);
 });
 mobileAgendaClickDelegationReady=true;
}
/* Sul telefono la griglia giorni per negozi resta leggibile solo a 8px. Per il DM
   il calendario diventa un elenco per giorno: ogni voce dice negozio e nota, e
   aprendola si arriva alla stessa cella della griglia. */
function mobileAgendaEntry(e,dove,storeId,ds){ const m=(!storeId&&e.event_type==='NOTE')?{abbr:'⚑',cls:'info-general',label:'Nota generale'}:(typeMeta[e.event_type]||typeMeta.NOTE),inSospeso=calendarPendingLabel(e);
 return `<button type="button" class="agenda-entry${inSospeso?' calendar-pending-event':''}" data-mobile-entry data-store="${esc(storeId||'')}" data-date="${esc(ds)}">`
  +`<span class="event-chip ${m.cls}">${m.abbr}</span>`
  +`<span class="agenda-entry-where">${esc(dove)}</span>`
  +`<span class="agenda-entry-note">${esc(e.note||e.raw_text||m.label)}${inSospeso?` \u00b7 ${esc(inSospeso)}`:''}</span></button>` }
/* Sul telefono un giorno contiene piu' negozi: prima si sceglie dove inserire,
   poi si apre lo stesso editor del desktop. Per il distretto serve la traccia
   NOTE, altrimenti openCell non offre alcun modulo di inserimento. */
function mobileAgendaOpenPicker(ds){ const stores=calendarFilteredStores();
 const voci=[`<button type="button" class="btn agenda-pick" data-pick-store="">INFO VARIE \u00b7 Distretto</button>`]
  .concat(stores.map(st=>`<button type="button" class="btn agenda-pick" data-pick-store="${esc(st.id)}">${st.code?esc(st.code)+' \u00b7 ':''}${esc(st.name)}</button>`));
 showModal(`Nuovo inserimento \u00b7 ${fmtDate(parseDate(ds))}`,`<p class="muted" style="margin:0 0 10px">Scegli dove inserire.</p><div class="agenda-pick-list">${voci.join('')}</div>`);
 $$('.agenda-pick').forEach(b=>b.onclick=()=>{ const id=b.dataset.pickStore; id?openCell(id,ds):openCell(null,ds,null,'NOTE') }) }
function mobileAgendaDmMarkup(dates,idx){ const stores=calendarFilteredStores(),today=isoDate(new Date()); let h='';
 for(let w=0;w<dates.length;w+=7){ const wi=isoWeekInfo(dates[w]);
  h+=`<div class="agenda-week card"><h4>W${String(wi.week).padStart(2,'0')} \u00b7 ${fmtDate(dates[w])} \u2013 ${fmtDate(dates[Math.min(w+6,dates.length-1)])}</h4>`;
  for(let i=w;i<Math.min(w+7,dates.length);i++){ const d=dates[i],ds=isoDate(d),voci=[];
   for(const e of (idx.get(eventDateKey(null,ds))||[]))voci.push(mobileAgendaEntry(e,'Distretto','',ds));
   for(const st of stores)for(const e of (idx.get(eventDateKey(st.id,ds))||[]))voci.push(mobileAgendaEntry(e,st.name,st.id,ds));
   h+=`<div class="agenda-day ${ds===today?'today':''}" data-mobile-cell data-date="${ds}"><strong>${DAYS[d.getDay()]} ${d.getDate()}</strong>`
    +`<div class="agenda-events">${voci.length?voci.join(''):'<span class="muted">\u2014</span>'}</div><button type="button" class="agenda-add" data-mobile-add data-date="${ds}" title="Aggiungi" aria-label="Aggiungi">+</button></div>`;
  } h+='</div>'; }
 return h||'<div class="empty">Nessuna settimana da mostrare.</div>' }
function renderMobileAgenda(dates,idx){if(currentUser.role==='ADMIN'){ $('#mobileAgenda').innerHTML=mobileAgendaDmMarkup(dates,idx);ensureMobileAgendaClickDelegation();return}const st=storeById(currentUser.store_id);if(!st){$('#mobileAgenda').innerHTML='<div class="empty">Calendario negozio in caricamento…</div>';return}const today=isoDate(new Date());let h='';for(let w=0;w<dates.length;w+=7){const wi=isoWeekInfo(dates[w]);h+=`<div class="agenda-week card"><h4>W${String(wi.week).padStart(2,'0')} · ${fmtDate(dates[w])} – ${fmtDate(dates[Math.min(w+6,dates.length-1)])}</h4>`;for(let i=w;i<Math.min(w+7,dates.length);i++){const d=dates[i],ds=isoDate(d),ev=idx.get(eventDateKey(st.id,ds))||[];h+=`<div class="agenda-day ${ds===today?'today':''}" data-mobile-cell data-date="${ds}"><strong>${DAYS[d.getDay()]} ${d.getDate()}</strong><div class="agenda-events">${ev.length?ev.map(e=>{const m=typeMeta[e.event_type]||typeMeta.NOTE;return `<span class="event-chip ${m.cls} ${calendarPendingLabel(e)?'calendar-pending-event':''}">${m.abbr}</span><span style="font-size:11px">${esc(e.note||e.raw_text||m.label)}${calendarPendingLabel(e)?` · ${esc(calendarPendingLabel(e))}`:''}</span>`}).join(''):'<span class="muted">—</span>'}</div></div>`}h+='</div>'}$('#mobileAgenda').innerHTML=h;ensureMobileAgendaClickDelegation()}








function clampNum(v,min,max){return Math.max(min,Math.min(max,v))}
function updateCalendarDimensions(){
 const wrap=$('#calendarWrap'),table=$('#calendarWrap .calendar');if(!wrap||!table)return;
 table.style.zoom='';
 const z=clampNum(calendarZoom,20,250)/100,stores=calendarFilteredStores(),n=Math.max(1,stores.length);
 const measure=document.createElement('canvas').getContext('2d');
 const headFont=clampNum(9.2+(z-1)*3.2,8.2,14),calFont=clampNum(9.3+(z-1)*3.2,8.3,14);
 measure.font=`800 ${headFont}px Inter, Segoe UI, Arial`;
 const widthOf=x=>measure.measureText(String(x||'')).width;
 const maxNamePx=Math.max(78,...stores.map(st=>widthOf(st.name)));
 let monthW=Math.round(clampNum(31+(z-1)*18,25,58));
 let weekW=Math.round(clampNum(43+(z-1)*24,36,80));
 let dateW=Math.round(clampNum(47+(z-1)*28,40,90));
 let trackW=Math.round(clampNum(36+(z-1)*20,31,68));
 let dmW=Math.round(clampNum(27+(z-1)*16,23,55));
 let storeW=Math.round(clampNum(35+(z-1)*30,27,82));
 if(calendarAutoFit){
   monthW=25;weekW=34;dateW=38;trackW=30;dmW=24;
   const usable=Math.max(240,wrap.clientWidth-8),fixed=monthW+weekW+dateW+trackW+dmW;
   storeW=Math.floor((usable-fixed)/n);
   storeW=clampNum(storeW,18,38);
 }
 const rowH=Math.round(clampNum(13+(z-1)*8,10,25));
 const chipW=Math.round(clampNum(calendarAutoFit?Math.min(21,storeW-2):22+(z-1)*12,16,40));
 const chipH=Math.round(clampNum(13+(z-1)*7,11,24));
 const head1=Math.round(clampNum(21+(z-1)*5,21,30)),head2=Math.round(clampNum(maxNamePx+12,100,245));
 table.dataset.density=(calendarZoom<=40||calendarAutoFit)?'compact':'normal';
 table.style.setProperty('--dyn-month-w',monthW+'px');table.style.setProperty('--dyn-week-w',weekW+'px');table.style.setProperty('--dyn-date-w',dateW+'px');table.style.setProperty('--dyn-track-w',trackW+'px');table.style.setProperty('--dyn-dm-w',dmW+'px');table.style.setProperty('--dyn-store-col-w',storeW+'px');table.style.setProperty('--dyn-row-h',rowH+'px');table.style.setProperty('--dyn-chip-w',chipW+'px');table.style.setProperty('--dyn-chip-h',chipH+'px');table.style.setProperty('--dyn-cal-font',calFont+'px');table.style.setProperty('--dyn-head-font',headFont+'px');table.style.setProperty('--dyn-head1',head1+'px');table.style.setProperty('--dyn-head2',head2+'px');table.style.setProperty('--dyn-head-total',(head1+head2)+'px');document.documentElement.style.setProperty('--cal-head',(head1+head2)+'px')
}
function applyCalendarZoom(){const table=$('#calendarWrap .calendar');if(!table)return;if($('#calendarZoom'))$('#calendarZoom').value=String(calendarZoom);if($('#calendarZoomValue'))$('#calendarZoomValue').textContent=`${calendarZoom}%`;$('#calendarWrap').classList.toggle('calendar-fit',calendarAutoFit);$('#fitCalendarBtn')?.classList.toggle('fit-active',calendarAutoFit);updateCalendarDimensions()}
function fitCalendarVisual(showToast=true){const wrap=$('#calendarWrap'),table=$('#calendarWrap .calendar');if(!wrap||!table)return;calendarAutoFit=true;wrap.style.maxHeight='';applyCalendarZoom();requestAnimationFrame(()=>{wrap.scrollLeft=0;if(showToast)toast('Visuale adattata per mostrare tutti i negozi')})}
function setCalendarZoom(value){calendarAutoFit=false;calendarZoom=clampNum(Number(value)||100,20,250);const wrap=$('#calendarWrap');if(wrap)wrap.style.maxHeight='';applyCalendarZoom()}








function fmtShortDate(s){if(!s)return '—';try{return parseDate(s).toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'})}catch(_){return String(s)}}
function calendarStoreStatsHtml(storeId){
 const st=storeById(storeId),year=calendarStoreStatsYear||Number($('#yearSelect')?.value)||new Date().getFullYear(),x=calendarStoreStatsByStore.get(String(storeId));
 const head=`<div class="store-stats-head"><strong>${esc(st?.name||'Negozio')}</strong><span>${esc(st?.code||'—')} · ${esc(st?.region||'')}</span></div>`;
 if(!x)return head+'<div class="store-stats-loading">Caricamento dati visite…</div>';
 return head+`<div class="store-stats-grid"><span>VISITE TOTALI ANNO ${year}</span><strong>${x.visitsYear}</strong><span>GG ULTIMA VISITA</span><strong>${x.daysSinceLastVisit==null?'—':x.daysSinceLastVisit}</strong><span>DATA DA ULTIMA VISITA</span><strong>${fmtShortDate(x.lastVisit)}</strong><span>DATA ULTIMA SV PROGRAMMATA</span><strong>${fmtShortDate(x.latestScheduledVisit)}</strong></div>`;
}
async function loadCalendarStoreStats(force=false){
 if(currentUser?.role!=='ADMIN'||!window.agendaCloudApi)return null;
 const year=Number($('#yearSelect')?.value)||new Date().getFullYear();
 if(!force&&calendarStoreStatsYear===year&&calendarStoreStatsByStore.size)return calendarStoreStatsByStore;
 if(calendarStoreStatsLoading)return calendarStoreStatsLoading;
 const today=isoDate(new Date()),from=`${year}-01-01`;
 calendarStoreStatsLoading=(async()=>{
  try{
   const payload=await window.agendaCloudApi.request('getReportData',{from,to:'9999-12-31',reference_date:today,__silent:true,__force:force,__cacheTtl:60000}),events=payload?.calendar?.events||[],last=payload?.last_visits||{},map=new Map();
   (app?.stores||[]).filter(s=>s.active).forEach(st=>map.set(String(st.id),{visitsYear:0,lastVisit:last[String(st.id)]||null,daysSinceLastVisit:last[String(st.id)]?Math.max(0,Math.floor((parseDate(today)-parseDate(last[String(st.id)]))/86400000)):null,latestScheduledVisit:null}));
   events.forEach(e=>{const id=String(e.store_id||''),x=map.get(id);if(!x||e.event_type!=='STORE_VISIT')return;const d=String(e.event_date||'').slice(0,10);if(d.startsWith(String(year)+'-'))x.visitsYear++;if(d>today&&(!x.latestScheduledVisit||d>x.latestScheduledVisit))x.latestScheduledVisit=d});
   calendarStoreStatsYear=year;calendarStoreStatsByStore=map;
   const tip=$('#hoverTooltip');if(tip?.classList.contains('show')&&tip.dataset.storeStatsId){tip.innerHTML=calendarStoreStatsHtml(tip.dataset.storeStatsId)}
   return map;
  }catch(err){console.warn('Statistiche calendario negozi non disponibili',err);return null}
  finally{calendarStoreStatsLoading=null}
 })();
 return calendarStoreStatsLoading;
}
function scheduleCalendarStoreStatsRefresh(){if(currentUser?.role!=='ADMIN')return;clearTimeout(calendarStoreStatsRefreshTimer);calendarStoreStatsRefreshTimer=setTimeout(()=>loadCalendarStoreStats(true),500)}
function tooltipTextForEvents(events,track){if(!events.length)return '';return events.map(e=>{const m=typeMeta[e.event_type]||typeMeta.NOTE;if(!eventTextVisibleToCalendarViewer(e))return m.label;const current=(e.note||'').trim(),original=(e.raw_text||'').trim();let txt=m.label;if(calendarPendingLabel(e))txt+=' · '+calendarPendingLabel(e);if(current)txt+=`\n${current}`;else if(original)txt+=`\n${original}`;if(e.source_key&&original&&current&&original!==current)txt+=`\nOrigine Excel: ${original}`;return txt}).join('\n\n')}
function calendarEventNoteTooltip(events){
  return (events||[]).filter(eventTextVisibleToCalendarViewer).map(e=>String(e.note||e.raw_text||'').trim()).filter(Boolean).join('\n\n');
}
function calendarCellHoverText(cell){
 const ds=cell?.dataset?.date,track=String(cell?.dataset?.track||'').toUpperCase();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(ds||'')||!['DM','SM','NOTE'].includes(track))return '';
 const d=new Date(ds+'T12:00:00'),day=DAYS[d.getDay()]+' '+d.getDate();
 const id=String(cell.dataset.store||''),st=id==='DM'?null:storeById(id);
 const storeLabel=st?[st.code,st.name].filter(Boolean).join(' · '):id==='DM'?'DISTRETTO':(id||'NEGOZIO');
 return track+' · '+day+'\n'+storeLabel;
}
function wireHoverTooltip(){
 if($('#hoverTooltip'))return;
 const tip=document.createElement('div');tip.id='hoverTooltip';tip.className='hover-tooltip';document.body.appendChild(tip);
 const place=e=>{
  const pad=12,w=tip.offsetWidth||260,h=tip.offsetHeight||60;
  let x=e.clientX+12,y=e.clientY+14;
  if(x+w>window.innerWidth-pad)x=e.clientX-w-12;
  if(y+h>window.innerHeight-pad)y=e.clientY-h-12;
  tip.style.left=Math.max(pad,x)+'px';tip.style.top=Math.max(pad,y)+'px';
 };
 const hide=()=>{tip.classList.remove('show','store-stats','calendar-cell-tip');delete tip.dataset.storeStatsId};
 document.addEventListener('mouseover',e=>{
  const statsEl=e.target.closest?.('[data-store-stats-id]');
  if(statsEl&&currentUser?.role==='ADMIN'){
   const id=statsEl.dataset.storeStatsId;tip.dataset.storeStatsId=id;tip.classList.add('store-stats');tip.classList.remove('calendar-cell-tip');tip.innerHTML=calendarStoreStatsHtml(id);tip.classList.add('show');place(e);loadCalendarStoreStats(false);return;
  }
  const cell=e.target.closest?.('#calendarWrap .calendar tbody [data-cell]');
  if(cell){
   // Una casella occupata non mostra mai la posizione, solo la nota se accessibile.
   const occupied=cell.dataset.hasEvents==='1'||!!cell.querySelector?.('[data-event],[data-info-flag]');
   const message=occupied?String(cell.dataset.tooltip||'').trim():calendarCellHoverText(cell);
   if(!message){hide();return}
   delete tip.dataset.storeStatsId;tip.classList.remove('store-stats');tip.classList.add('calendar-cell-tip');tip.textContent=message;tip.classList.add('show');place(e);return;
  }
  const ownTooltip=e.target.closest?.('[data-tooltip]');
  if(!ownTooltip?.dataset.tooltip){hide();return}
  delete tip.dataset.storeStatsId;tip.classList.remove('store-stats','calendar-cell-tip');
  tip.textContent=ownTooltip.dataset.tooltip;tip.classList.add('show');place(e);
 });
 document.addEventListener('mousemove',e=>{if(tip.classList.contains('show'))place(e)});
 document.addEventListener('mouseout',e=>{
  const cell=e.target.closest?.('#calendarWrap .calendar tbody [data-cell]');
  if(cell&&e.relatedTarget?.closest?.('#calendarWrap .calendar tbody [data-cell]')===cell)return;
  const el=e.target.closest?.('[data-store-stats-id],[data-tooltip],#calendarWrap .calendar tbody [data-cell]');
  if(el&&!el.contains(e.relatedTarget))hide();
 });
}
function eventSummary(e){const m=typeMeta[e.event_type]||typeMeta.NOTE;const raw=e.note||e.raw_text||'';return {m,raw}}
function eventSummaryForViewer(e,track){const out=eventSummary(e);if(!eventTextVisibleToCalendarViewer(e))return {m:out.m,raw:''};return out}
function openCell(storeId,date,focusId=null,track=null){if(currentUser?.role==='ADMIN'&&storeId!=null&&track==='SM'&&!window.confirm('ATTENZIONE: stai per accedere a un campo riservato alle SM. Vuoi procedere?'))return;const all=app.events.filter(e=>String(e.store_id??'')===String(storeId??'')&&e.event_date===date&&eventVisibleToCalendarViewer(e));const events=track?(storeId!=null?eventsForTrack(all,track):all.filter(e=>e.event_type==='DM_HOLIDAY'||e.event_type==='SMART_WORKING'||e.event_type==='DM_OFFICE'?track==='DM':e.event_type==='CALL_DISTRICT'||e.event_type==='DISTRICT_MEETING'?track==='SM':e.event_type==='NOTE'?track==='NOTE':false)):all;let list=events.length?events.map(e=>{const {m,raw}=eventSummaryForViewer(e,track);const original=raw&&e.source_key&&e.raw_text&&e.note&&e.raw_text!==e.note?`<p><em>Origine Excel: ${esc(e.raw_text)}</em></p>`:'';const pendingNote=calendarPendingLabel(e)?`<p class="calendar-pending-note">${esc(calendarPendingLabel(e))}. Verificare sul calendario prima di reinserire.</p>`:'';return `<div class="event-row"><span class="chip ${m.cls}">${m.abbr}</span><div><strong>${esc(m.label)}${e.event_type==='DM_HOLIDAY'?' · '+esc(ferieHoursLabel(e.hours)):''}</strong>${raw?`<p>${esc(raw)}</p>`:''}${original}${pendingNote}${e.date_precision==='WEEK'?'<p><em>Informazione storica a precisione settimanale</em></p>':''}</div><div>${!calendarLocked&&!String(e.id).startsWith('TMP:')&&canEditEvent(e)?`<button class="btn small edit-event" data-id="${e.id}">Modifica</button>`:''}</div></div>`}).join(''):'<div class="empty" style="padding:8px">Nessun evento presente.</div>';const isInfoVarie=storeId==null&&(track==='NOTE'||track==='DM'||track==='SM');let add='';if(isInfoVarie){if(currentUser.role!=='ADMIN')add='<div class="notice" style="margin-top:10px">👁️ INFO VARIE è modificabile solo dal District Manager.</div>';else if(calendarLocked)add='<div class="notice" style="margin-top:10px">🔒 Calendario in sola consultazione. Sblocca il lucchetto nella barra filtri per inserire un evento.</div>';else add=`<hr style="border:0;border-top:1px solid var(--line);margin:10px 0"><form id="infoVarieForm" class="form-grid"><label>Tipo<select id="infoVarieType"><option value="NOTE" ${track==='NOTE'?'selected':''}>NOTE</option><option value="DM_HOLIDAY" ${track==='DM'?'selected':''}>FERIE</option><option value="CALL_DISTRICT" ${track==='SM'?'selected':''}>CALL DISTRETTO</option><option value="SMART_WORKING">SMARTWORKING</option><option value="DM_OFFICE">SEDE</option><option value="DISTRICT_MEETING">RIUNIONE DISTRETTO</option></select></label><label class="full">Nota<textarea id="infoVarieNote" rows="4" placeholder="Nota / dettaglio (facoltativo per le ferie)"></textarea></label>${ferieHoursFieldMarkup('infoVarie',null,track==='DM')}<div class="full" style="display:flex;justify-content:flex-end"><button class="btn primary">Salva</button></div></form>`}else{let types;if(storeId==null)types=[];else if(track==='DM')types=['STORE_VISIT'];else if(track==='SM')types=['SM_REST','SM_HOLIDAY','SM_TRANSFER'];else if(track==='NOTE')types=['NOTE'];else types=currentUser.role==='ADMIN'?['STORE_VISIT','SM_REST','SM_HOLIDAY','SM_TRANSFER','NOTE']:['SM_REST','SM_HOLIDAY','SM_TRANSFER'];types=types.filter(t=>canAddType(t,storeId));const storeReadOnly=isStoreCalendarUser()&&!storeCanEditCalendarCell(storeId,track);if(storeReadOnly)add='<div class="notice" style="margin-top:10px">👁️ Sola consultazione: puoi visualizzare queste informazioni, ma non modificarle.</div>';else if(!calendarLocked&&types.length)add=`<hr style="border:0;border-top:1px solid var(--line);margin:10px 0"><h4 style="margin-bottom:7px">Aggiungi</h4><form id="quickEventForm" class="form-grid"><label>Tipo<select id="qeType">${types.map(t=>`<option value="${t}">${typeMeta[t].label}</option>`).join('')}</select></label><label>Data<input id="qeDate" type="date" value="${date}" required></label><label class="full">Nota<textarea id="qeNote" rows="3" placeholder="Commento facoltativo"></textarea></label><div class="full" style="display:flex;justify-content:flex-end"><button class="btn primary">Salva</button></div></form>`;else if(calendarLocked)add='<div class="notice" style="margin-top:10px">🔒 Calendario in sola consultazione. Sblocca il lucchetto nella barra filtri per modificare.</div>'}const title=(storeId==null?'INFO VARIE':storeById(storeId)?.name||'Negozio')+(track?` · ${track==='NOTE'?'Note':track}`:'');showModal(`${title} · ${fmtDate(date)}`,`<div class="events-list">${list}</div>${add}`);$$('.edit-event').forEach(b=>b.onclick=()=>openEditEvent(String(b.dataset.id)));if($('#quickEventForm'))$('#quickEventForm').onsubmit=e=>createEventFromQuick(e,storeId,track);if($('#infoVarieForm')){$('#infoVarieForm').onsubmit=e=>saveInfoVarieEvent(e,date);ferieHoursWire('infoVarie','#infoVarieType')}if(focusId&&!calendarLocked&&currentUser.role==='ADMIN'){setTimeout(()=>{const b=$(`.edit-event[data-id="${focusId}"]`);if(b)b.click()},0)}}
async function saveInfoVarieEvent(e,date){e.preventDefault();if(currentUser.role!=='ADMIN'){toast('Operazione non autorizzata',true);return}const type=$('#infoVarieType').value,note=$('#infoVarieNote').value.trim();if(type==='NOTE'&&!note){toast('Inserisci una nota',true);return}const ferieOre=type==='DM_HOLIDAY'?ferieHoursRead('infoVarie'):null;if(ferieOre&&!ferieOre.ok){toast(ferieOre.error,true);return}const form=e.currentTarget,clientKey=form?.dataset?.clientKey||newClientEventKey();if(form?.dataset)form.dataset.clientKey=clientKey;const payload={store_id:'',event_date:date,event_type:type,note:note,raw_text:note,date_precision:'DAY',editable_by_store:false,client_key:clientKey,user_id:currentUser.id};if(ferieOre)payload.hours=ferieOre.hours;const temp=optimisticInsertEvent(payload);closeModal();renderCalendar();toast('Salvataggio…');await submitNewCalendarEvent(payload,temp,type==='DM_HOLIDAY'?'Ferie salvate':type==='CALL_DISTRICT'?'Call Distretto salvata':type==='SMART_WORKING'?'Smartworking salvato':type==='DM_OFFICE'?'Sede salvata':type==='DISTRICT_MEETING'?'Riunione Distretto salvata':'Nota INFO VARIE salvata')}
async function createEventFromQuick(e,storeId,infoTrack=null){if(calendarLocked){toast('Calendario bloccato: sblocca il lucchetto per modificare',true);return}e.preventDefault();const type=$('#qeType').value,date=$('#qeDate').value,note=($('#qeNote')?.value||'').trim();if(!date)return;if(!canAddType(type,storeId)){toast('Operazione non autorizzata',true);return}const form=e.currentTarget,clientKey=form?.dataset?.clientKey||newClientEventKey();if(form?.dataset)form.dataset.clientKey=clientKey;const payload={store_id:storeId||'',event_date:date,event_type:type,note:note,raw_text:note,date_precision:'DAY',editable_by_store:!(type==='STORE_VISIT'||type==='DM_HOLIDAY'),client_key:clientKey,user_id:currentUser.id},temp=optimisticInsertEvent(payload);closeModal();renderCalendar();toast('Salvataggio…');await submitNewCalendarEvent(payload,temp,'Evento salvato')}
function openEditEvent(id){if(String(id).startsWith('TMP:')){toast('Evento non ancora confermato. Verificane prima la presenza sul calendario centrale.',true);return}if(calendarLocked){toast('Calendario bloccato: sblocca il lucchetto per modificare',true);return}const ev=app.events.find(e=>String(e.id)===String(id));if(!ev||!canEditEvent(ev)){toast('Evento non modificabile',true);return}const store=ev.store_id==null?'INFO VARIE':storeById(ev.store_id)?.name;const typeOpts=(ev.store_id==null?['DM_HOLIDAY','CALL_DISTRICT','SMART_WORKING','NOTE','DM_OFFICE','DISTRICT_MEETING']:currentUser.role==='ADMIN'?['STORE_VISIT','SM_REST','SM_HOLIDAY','SM_TRANSFER','NOTE']:['SM_REST','SM_HOLIDAY','SM_TRANSFER']).map(t=>`<option value="${t}" ${t===ev.event_type?'selected':''}>${typeMeta[t].label}</option>`).join('');const noteField=`<label class="full">Nota<textarea id="eeNote" rows="4">${esc(ev.note||ev.raw_text||'')}</textarea></label>`+(ev.store_id==null?ferieHoursFieldMarkup('ee',ev.event_type==='DM_HOLIDAY'?ev.hours:null,ev.event_type==='DM_HOLIDAY'):'');showModal(`Modifica · ${store}`,`<form id="editEventForm" class="form-grid"><label>Data<input id="eeDate" type="date" value="${ev.event_date}" required></label><label>Tipo<select id="eeType">${typeOpts}</select></label>${noteField}<div class="full" style="display:flex;gap:8px"><button id="deleteEvent" type="button" class="btn danger">Elimina</button><span class="spacer"></span><button class="btn primary">Salva</button></div></form>`);if(ev.store_id==null)ferieHoursWire('ee','#eeType');$('#editEventForm').onsubmit=async e=>{e.preventDefault();const before={...ev},updatePayload={event_id:ev.id,event_date:$('#eeDate').value,event_type:$('#eeType').value,note:($('#eeNote')?.value||'').trim()};if(updatePayload.event_type==='DM_HOLIDAY'&&ev.store_id==null){const fo=ferieHoursRead('ee');if(!fo.ok){toast(fo.error,true);return}updatePayload.hours=fo.hours}updatePayload.raw_text=updatePayload.note;Object.assign(ev,localEventFromServer({...ev,...updatePayload,event_id:ev.id},ev));closeModal();renderCalendar();toast('Salvataggio…');try{const saved=await window.agendaCloudApi.request('updateEvent',updatePayload);applySavedEvent(saved,{...before,...updatePayload});renderCalendar();toast('Evento aggiornato')}catch(err){restoreLocalEvent(before);renderCalendar();toast(err.message,true)}};$('#deleteEvent').onclick=async()=>{if(!confirm('Eliminare questo evento?'))return;const before={...ev};removeSavedEvent(ev.id);closeModal();renderCalendar();toast('Eliminazione…');try{await window.agendaCloudApi.request('deleteEvent',{event_id:ev.id});toast('Evento eliminato')}catch(err){restoreLocalEvent(before);renderCalendar();toast(err.message,true)}}}
let actionPlanStoreDirty=false,actionPlanStoreSaving=false,actionPlanStoreRevision=0,actionPlanEditorPlan=null,actionPlanPendingMonitoring=false;
function actionPlanStoreModalActive(){return currentUser?.role==='STORE'&&!!$('#actionPlanForm')}
function requestCloseActionPlanStore(){if(!actionPlanStoreModalActive())return closeModal();if(actionPlanStoreSaving)return;if(actionPlanStoreDirty&&!window.confirm('Ci sono modifiche all’Action Plan non salvate. Vuoi davvero uscire e perderle?'))return;closeModal(true)}
function showModal(title,body,wide=false){if(actionPlanStoreModalActive())return;$('#modalRoot').innerHTML=`<div class="modal-backdrop"><div class="modal ${wide?'wide':''}"><div class="modal-head"><h3>${esc(title)}</h3><button id="modalClose" class="icon-btn">×</button></div><div class="modal-body">${body}</div></div></div>`;$('#modalClose').onclick=()=>actionPlanStoreModalActive()?requestCloseActionPlanStore():closeModal();$('.modal-backdrop').onclick=e=>{if(e.target.classList.contains('modal-backdrop')&&!actionPlanStoreModalActive())closeModal()}}
function closeModal(force=false){if(actionPlanStoreModalActive()&&!force)return;$('#modalRoot').innerHTML='';actionPlanStoreDirty=false;agendaFlushPendingRefresh()}
window.addEventListener('beforeunload',e=>{if((actionPlanStoreModalActive()&&actionPlanStoreDirty)||unresolvedCalendarEvents().length){e.preventDefault();e.returnValue=''}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&actionPlanStoreModalActive()){e.preventDefault();e.stopImmediatePropagation()}},true);








function populateReportFilters(){const cur=isoWeekInfo(new Date()), years=[2024,2025,2026,2027,2028];$('#reportYear').innerHTML=years.map(y=>`<option ${y===cur.year?'selected':''}>${y}</option>`).join('');fillReportWeeks(cur.year);const regs=[...new Set(app.stores.filter(s=>s.active).map(s=>s.region))].sort();$('#reportRegion').innerHTML='<option value="">Tutte</option>'+regs.map(r=>`<option>${esc(r)}</option>`).join('');refreshReportStores();$('#reportYear').onchange=()=>fillReportWeeks(Number($('#reportYear').value));$('#reportRegion').onchange=refreshReportStores;$('#trendGranularity').onchange=()=>reportCache&&renderTrend(reportCache.visits,reportCache.start,reportCache.end)}
function fillReportWeeks(y){const n=weeksInYear(y),cur=isoWeekInfo(new Date()),to=y===cur.year?Math.min(cur.week,n):n;fillWeekSelect($('#reportWeekFrom'),y,1);fillWeekSelect($('#reportWeekTo'),y,to)}
function refreshReportStores(){const r=$('#reportRegion').value;const list=app.stores.filter(s=>s.active&&(!r||s.region===r)).sort((a,b)=>a.name.localeCompare(b.name));const val=$('#reportStore').value;$('#reportStore').innerHTML='<option value="">Tutti</option>'+list.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');if(list.some(s=>String(s.id)===val))$('#reportStore').value=val}
function distinctWeeksBetween(start,end){const set=new Set();for(let d=new Date(start);d<=end;d=addDays(d,1)){const x=isoWeekInfo(d);set.add(`${x.year}-${x.week}`)}return set.size}
function longestNoVisitGap(storeId,start,end,storeVisits){const visited=new Set(storeVisits.map(v=>{const w=isoWeekInfo(parseDate(v.event_date));return `${w.year}-${w.week}`}));let best=0,cur=0,bestStart=null,bestEnd=null,curStart=null;for(let d=new Date(start);d<=end;d=addDays(d,7)){const w=isoWeekInfo(d),key=`${w.year}-${w.week}`;if(!visited.has(key)){if(cur===0)curStart=new Date(d);cur++;if(cur>best){best=cur;bestStart=new Date(curStart);bestEnd=addDays(d,6)}}else{cur=0;curStart=null}}return {weeks:best,from:bestStart?isoDate(bestStart):null,to:bestEnd?isoDate(bestEnd):null}}
function reportData(sourceEvents=app.events,lastVisits={}){const y=Number($('#reportYear').value),wf=Number($('#reportWeekFrom').value),wt=Number($('#reportWeekTo').value);if(wf>wt){toast('Intervallo settimane non valido',true);return null}const start=isoMonday(y,wf),end=addDays(isoMonday(y,wt),6),startS=isoDate(start),endS=isoDate(end),region=$('#reportRegion').value,storeId=$('#reportStore').value||null;let stores=app.stores.filter(s=>s.active&&(!region||s.region===region)&&(!storeId||String(s.id)===String(storeId)));const ids=new Set(stores.map(s=>String(s.id)));const visits=(sourceEvents||[]).filter(e=>e.event_type==='STORE_VISIT'&&ids.has(String(e.store_id))&&e.event_date>=startS&&e.event_date<=endS);const useful=distinctWeeksBetween(start,end),total=visits.length,avgPerStore=stores.length?total/stores.length:0,referenceDate=isoDate(new Date());const byStore=stores.map(s=>{const sv=visits.filter(v=>String(v.store_id)===String(s.id)).sort((a,b)=>a.event_date.localeCompare(b.event_date)),n=sv.length,gap=longestNoVisitGap(s.id,start,end,sv),lastVisitAll=lastVisits?.[String(s.id)]||null,daysSinceLastVisit=lastVisitAll?Math.max(0,Math.floor((parseDate(referenceDate)-parseDate(lastVisitAll))/86400000)):null;return {id:s.id,region:s.region,code:s.code||'—',name:s.name,visits:n,pct:total?n/total*100:0,weeks:useful,avg:useful?n/useful:0,monthly:useful?n/useful*4.3:0,maxNoVisitWeeks:gap.weeks,gapFrom:gap.from,gapTo:gap.to,lastVisit:sv.length?sv.at(-1).event_date:null,lastVisitAll,daysSinceLastVisit,belowAvg:avgPerStore>0&&n<avgPerStore,signal:n===0?'Senza visite':avgPerStore>0&&n<avgPerStore?'Sotto media':''}});const regs=[...new Set(stores.map(s=>s.region))].map(r=>{const ss=stores.filter(s=>s.region===r),n=visits.filter(v=>storeById(v.store_id)?.region===r).length;return {region:r,stores:ss.length,visits:n,pct:total?n/total*100:0,avgStore:ss.length?n/ss.length:0,avgWeek:useful?n/useful:0}}).sort((a,b)=>b.visits-a.visits);return {year:y,wf,wt,start,end,startS,endS,useful,total,stores,visits,byStore,regs,avgPerStore,referenceDate}}
function alertSortValue(x,key){if(key==='daysSinceLastVisit')return x.daysSinceLastVisit==null?Number.POSITIVE_INFINITY:x.daysSinceLastVisit;if(key==='period')return x.gapFrom||'';if(key==='signal')return x.signal==='Senza visite'?2:x.signal==='Sotto media'?1:0;return x[key]??''}
function renderVisitAlerts(d){const rows=d.byStore.slice().sort((a,b)=>{const av=alertSortValue(a,alertSortState.key),bv=alertSortValue(b,alertSortState.key);let cmp=0;if(typeof av==='number'&&typeof bv==='number')cmp=av-bv;else cmp=String(av).localeCompare(String(bv),'it',{numeric:true,sensitivity:'base'});return alertSortState.dir*cmp||a.name.localeCompare(b.name,'it')});const zero=rows.filter(x=>x.visits===0).length,low=rows.filter(x=>x.visits>0&&x.belowAvg).length,maxGap=Math.max(0,...rows.map(x=>x.maxNoVisitWeeks));$('#alertSummary').innerHTML=`<span class="alert-pill zero">Senza visite <strong>${zero}</strong></span><span class="alert-pill low">Sotto media <strong>${low}</strong></span><span class="alert-pill gap">Gap max <strong>${maxGap} sett.</strong></span>`;const heads=[['region','Regione'],['code','Codice'],['name','Negozio'],['daysSinceLastVisit','GG Ultima Visita'],['visits','Visite'],['maxNoVisitWeeks','Max settimane senza visita'],['period','Periodo di assenza più lungo'],['lastVisit','Ultima visita nel periodo'],['signal','Segnale']];$('#visitAlerts').innerHTML=`<table class="data-table"><thead><tr>${heads.map(([k,l])=>`<th data-alert-sort="${k}">${l}${alertSortState.key===k?`<span class="sort-arrow">${alertSortState.dir>0?'▲':'▼'}</span>`:''}</th>`).join('')}</tr></thead><tbody>${rows.map(x=>{const signal=x.signal?`<span class="alert-label ${x.visits===0?'zero':'low'}">${x.signal}</span>`:'—',period=x.gapFrom?`${fmtDate(x.gapFrom)} – ${fmtDate(x.gapTo)}`:'—',gg=x.daysSinceLastVisit==null?'Mai':String(x.daysSinceLastVisit);return `<tr class="${x.visits===0?'zero':x.belowAvg?'low':''}"><td>${esc(x.region)}</td><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td class="gg-last-visit ${x.daysSinceLastVisit==null?'never':''}" title="${x.lastVisitAll?`Ultima visita: ${esc(fmtDate(x.lastVisitAll))}`:'Nessuna visita registrata'}">${gg}</td><td>${x.visits}</td><td class="alert-gap">${x.maxNoVisitWeeks}</td><td>${period}</td><td>${x.lastVisit?fmtDate(x.lastVisit):'—'}</td><td>${signal}</td></tr>`}).join('')}</tbody></table>`;$$('[data-alert-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.alertSort;if(alertSortState.key===k)alertSortState.dir*=-1;else{alertSortState.key=k;alertSortState.dir=k==='daysSinceLastVisit'?-1:1}renderVisitAlerts(d)})}
let reportRequestSequence=0;
async function loadReport(force=false){const requestSequence=++reportRequestSequence,y=Number($('#reportYear').value),wf=Number($('#reportWeekFrom').value),wt=Number($('#reportWeekTo').value);if(wf>wt){toast('Intervallo settimane non valido',true);return}const start=isoMonday(y,wf),end=addDays(isoMonday(y,wt),6),startS=isoDate(start),endS=isoDate(end);try{const payload=await window.agendaCloudApi.request('getReportData',{from:startS,to:endS,reference_date:isoDate(new Date()),__force:force});if(requestSequence!==reportRequestSequence)return;const cal=payload?.calendar||payload||{events:[]},d=reportData(cal.events||[],payload?.last_visits||{});if(!d)return;reportCache=d;const visited=d.byStore.filter(x=>x.visits>0).length;$('#reportKpis').innerHTML=[['Visite totali',d.total],['Negozi visitati',visited],['Negozi senza visite',d.byStore.length-visited],['Media visite/settimana',d.useful?(d.total/d.useful).toFixed(2):'—'],['Settimane utili',d.useful]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');renderVisitAlerts(d);renderStoreChart(d.byStore);renderRegionChart(d.regs);renderTrend(d.visits,d.start,d.end);renderStoreTable(d);renderRegionTable(d)}catch(err){if(requestSequence===reportRequestSequence)toast(err.message||'Impossibile caricare il report',true)}}
function renderStoreChart(rows){const m=Math.max(1,...rows.map(x=>x.visits));$('#storeChart').innerHTML=rows.slice().sort((a,b)=>b.visits-a.visits).map(x=>`<div class="bar-row"><span title="${esc(x.name)}">${esc(x.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${x.visits/m*100}%"></div></div><strong>${x.visits}</strong></div>`).join('')}
function renderRegionChart(rows){
 const total=rows.reduce((s,x)=>s+x.visits,0),host=$('#regionChart');
 if(!total){host.innerHTML='<div class="empty">Nessuna visita nel periodo selezionato.</div>';return}
 const data=rows.filter(x=>x.visits>0).slice().sort((a,b)=>b.visits-a.visits||a.region.localeCompare(b.region));
 const W=280,H=230,cx=140,cy=115,r=100;let angle=-Math.PI/2;
 const point=a=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
 const paths=data.map((x,i)=>{const frac=x.visits/total,start=angle,end=angle+frac*Math.PI*2;angle=end;const color=regionColor(x.region),pct=frac*100,tip=`${x.region}\nVisite: ${x.visits}\nPeso sul totale: ${pct.toFixed(1)}%\nNegozi nel filtro: ${x.stores}`;if(data.length===1)return `<circle class="pie-slice" cx="${cx}" cy="${cy}" r="${r}" fill="${esc(color)}" data-tooltip="${esc(tip)}"></circle>`;const [x1,y1]=point(start),[x2,y2]=point(end),large=(end-start)>Math.PI?1:0;return `<path class="pie-slice" d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${esc(color)}" data-tooltip="${esc(tip)}"></path>`}).join('');
 const legend=data.map(x=>{const pct=x.visits/total*100,color=regionColor(x.region);return `<div class="region-legend-row" data-tooltip="${esc(`${x.region}\nVisite: ${x.visits}\nPeso: ${pct.toFixed(1)}%`)}"><span class="region-legend-dot" style="background:${esc(color)}"></span><span class="region-legend-name">${esc(x.region)}</span><span class="region-legend-value">${x.visits} · ${pct.toFixed(1)}%</span></div>`}).join('');
 host.innerHTML=`<div class="region-pie-layout"><div class="report-chart-wrap"><svg class="report-chart-svg region-pie-svg" viewBox="0 0 ${W} ${H}" aria-label="Distribuzione visite per regione">${paths}</svg></div><div class="region-pie-legend">${legend}</div></div>`
}
function renderTrend(visits,start,end){
 const gran=$('#trendGranularity').value,buckets=new Map();
 for(const v of visits){const d=parseDate(v.event_date);let k;if(gran==='week'){const w=isoWeekInfo(d);k=`${w.year}-${String(w.week).padStart(2,'0')}`}else{k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`}let b=buckets.get(k);if(!b){b={n:0,regions:new Map()};buckets.set(k,b)}b.n++;const reg=storeById(v.store_id)?.region||'';if(reg)b.regions.set(reg,(b.regions.get(reg)||0)+1)}
 const bucketInfo=k=>{const b=buckets.get(k)||{n:0,regions:new Map()},leader=[...b.regions.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'it'))[0];return {n:b.n,leaderRegion:leader?.[0]||null,leaderVisits:leader?.[1]||0,leaderColor:leader?regionColor(leader[0]):null}};
 let arr=[];
 if(gran==='week'){
   for(let d=mondayOf(start);d<=end;d=addDays(d,7)){const w=isoWeekInfo(d),k=`${w.year}-${String(w.week).padStart(2,'0')}`;arr.push({label:`W${String(w.week).padStart(2,'0')}`,full:`W${String(w.week).padStart(2,'0')} ${w.year}`,...bucketInfo(k)})}
 }else{
   let d=new Date(start.getFullYear(),start.getMonth(),1);while(d<=end){const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;arr.push({label:`${MONTHS[d.getMonth()].slice(0,3)} ${String(d.getFullYear()).slice(2)}`,full:`${MONTHS[d.getMonth()]} ${d.getFullYear()}`,...bucketInfo(k)});d=new Date(d.getFullYear(),d.getMonth()+1,1)}
 }
 const host=$('#trendChart');if(!arr.length){host.innerHTML='<div class="empty">Nessun intervallo disponibile.</div>';return}
 const W=980,H=250,L=45,R=18,T=15,B=36,plotW=W-L-R,plotH=H-T-B,total=arr.reduce((s,x)=>s+x.n,0),avg=arr.length?total/arr.length:0,maxVal=Math.max(1,...arr.map(x=>x.n)),yMax=Math.max(4,Math.ceil(maxVal/4)*4),steps=4;
 const xAt=i=>arr.length===1?L+plotW/2:L+i*(plotW/(arr.length-1)),yAt=v=>T+plotH-(v/yMax)*plotH;
 const pts=arr.map((x,i)=>({x:xAt(i),y:yAt(x.n),...x})),poly=pts.map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' '),area=`${L},${T+plotH} ${poly} ${L+plotW},${T+plotH}`;
 const grid=Array.from({length:steps+1},(_,i)=>{const v=yMax-(yMax/steps)*i,y=T+(plotH/steps)*i;return `<line class="trend-grid" x1="${L}" y1="${y}" x2="${L+plotW}" y2="${y}"></line><text class="trend-label" x="${L-8}" y="${y+3}" text-anchor="end">${Number.isInteger(v)?v:v.toFixed(1)}</text>`}).join('');
 const tickEvery=Math.max(1,Math.ceil(arr.length/10));
 const ticks=pts.map((p,i)=>(i%tickEvery===0||i===pts.length-1)?`<text class="trend-label" x="${p.x}" y="${H-10}" text-anchor="middle">${esc(p.label)}</text>`:'').join('');
 const nodes=pts.map((p,i)=>{const prev=i?arr[i-1].n:null,delta=prev==null?'—':`${p.n-prev>=0?'+':''}${p.n-prev}`,share=total?p.n/total*100:0,regionLine=p.leaderRegion?`\nRegione più visitata: ${p.leaderRegion} (${p.leaderVisits})`:'' ,tip=`${p.full}\nVisite: ${p.n}\nPeso sul periodo: ${share.toFixed(1)}%\nΔ vs intervallo precedente: ${delta}\nMedia intervalli: ${avg.toFixed(2)}${regionLine}`,color=p.leaderColor||'#ffffff',stroke=p.leaderColor||'#28343b';return `<g class="trend-node" data-tooltip="${esc(tip)}"><circle class="trend-point" cx="${p.x}" cy="${p.y}" r="4" style="fill:${esc(color)};stroke:${esc(stroke)}"></circle><circle class="trend-hit" cx="${p.x}" cy="${p.y}" r="12"></circle></g>`}).join('');
 const peak=arr.reduce((best,x)=>x.n>best.n?x:best,arr[0]);
 host.innerHTML=`<div class="report-chart-wrap"><svg class="report-chart-svg" viewBox="0 0 ${W} ${H}" aria-label="Andamento visite"><defs><linearGradient id="trendAreaGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#596570" stop-opacity=".48"></stop><stop offset="100%" stop-color="#596570" stop-opacity="0"></stop></linearGradient></defs>${grid}<line class="trend-axis" x1="${L}" y1="${T+plotH}" x2="${L+plotW}" y2="${T+plotH}"></line><polygon class="trend-area" points="${area}" fill="url(#trendAreaGradient)"></polygon><polyline class="trend-line" points="${poly}"></polyline>${nodes}${ticks}</svg><div class="trend-summary"><span>Totale <strong>${total}</strong></span><span>Media/intervallo <strong>${avg.toFixed(2)}</strong></span><span>Picco <strong>${esc(peak.full)} · ${peak.n}</strong></span></div></div>`
}
function renderStoreTable(d){let rows=d.byStore.slice().sort((a,b)=>sortState.dir*((a[sortState.key]??'')>(b[sortState.key]??'')?1:(a[sortState.key]??'')<(b[sortState.key]??'')?-1:0));const heads=[['region','Regione'],['code','Codice'],['name','Negozio'],['visits','N. visite'],['pct','% totale'],['weeks','Settimane utili'],['avg','Media/settimana'],['monthly','Visite medie/mese']];$('#storeReportTable').innerHTML=`<table class="data-table"><thead><tr>${heads.map(([k,l])=>`<th data-sort="${k}">${l}${sortState.key===k?(sortState.dir>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>${rows.map(x=>`<tr class="${x.visits===0?'zero':x.visits<d.avgPerStore?'low':''}"><td>${esc(x.region)}</td><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td>${x.visits}</td><td>${x.pct.toFixed(1)}%</td><td>${x.weeks}</td><td>${x.avg.toFixed(2)}</td><td>${x.monthly.toFixed(2)}</td></tr>`).join('')}</tbody></table>`;$$('[data-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.sort;if(sortState.key===k)sortState.dir*=-1;else{sortState.key=k;sortState.dir=-1}renderStoreTable(d)})}
function renderRegionTable(d){$('#regionReportTable').innerHTML=`<table class="data-table"><thead><tr><th>Regione</th><th>N. negozi</th><th>N. visite</th><th>% totale</th><th>Media visite/negozio</th><th>Media visite/settimana</th></tr></thead><tbody>${d.regs.map(x=>`<tr><td>${esc(x.region)}</td><td>${x.stores}</td><td>${x.visits}</td><td>${x.pct.toFixed(1)}%</td><td>${x.avgStore.toFixed(2)}</td><td>${x.avgWeek.toFixed(2)}</td></tr>`).join('')}</tbody></table>`}








function canCreateAdmins(){return currentUser?.role==='ADMIN'&&isSuperAdmin()}
async function ensureProfileDirectory(force=false){if(!canCreateAdmins()&&!isRetailManager())return null;if(profileDirectory&&!force)return profileDirectory;profileDirectory=await window.agendaCloudApi.request('getProfileDirectory',{__force:force});return profileDirectory}
/* Colonna STATO di Account: per i NEGOZI lo stato del negozio (ATTIVO verde, DISATTIVATO rosso,
   DISATTIVATO PER ME grigio), come nell'elenco Negozi; per gli altri account ATTIVO / DISATTIVATO. */
function accountStatusBadge(u,role,pending){const st=u.store_id&&role!=='SM'&&typeof storeById==='function'?storeById(u.store_id):null;
 if(st&&(!st.globally_active||st.hidden_for_me))return storeStatusBadge(st);
 if(!st&&!u.active)return '<span class="status red">DISATTIVATO</span>';
 return pending?'<span class="status pending">CREDENZIALI DA CONFIGURARE</span>':'<span class="status ok">ATTIVO</span>'}
function renderUsers(){if(currentUser?.role!=='ADMIN')return;const adminBtn=$('#createAdminBtn');if(adminBtn)adminBtn.classList.toggle('hidden',!canCreateAdmins());const userRows=app.users.map(u=>{const dmRec=u.parent_admin_id?(profileDirectory?.dms||[]).find(d=>String(d.dm_id)===String(u.parent_admin_id)):null,dirStore=u.store_id?(dmRec?.stores||[]).find(st=>String(st.store_id)===String(u.store_id)):null,st=u.store_id?(storeById(u.store_id)||dirStore):null,pending=u.credential_status!=='CONFIGURED'||!u.username,role=profileRoleLabel(u.profile_role||u.role),dmName=dmRec?.display_name||'';const subject=role==='SM'?[u.display_name,st?.name||'',dmName?`DM ${dmName}`:''].filter(Boolean).join(' · '):(st?.name||u.display_name||'—');return `<tr><td>${esc(role)}</td><td>${['DM','RM'].includes(role)?`<label class="checkbox"><input type="checkbox" data-admin-flag="${esc(u.id)}" ${u.admin_enabled?'checked':''} ${!isSuperAdmin()?'disabled':''}> ADMIN</label>`:'—'}</td><td>${accountStatusBadge(u,role,pending)}</td><td>${esc(u.username||'—')}</td><td>${esc(subject)}</td><td>${esc(u.email||'—')}</td><td><button class="btn small edit-user" data-id="${u.id}">Account</button> ${u.role==='STORE'?`<button class="btn small reset-pw" data-id="${u.id}">Password</button>`:''}</td></tr>`}).join('');$('#usersTable').innerHTML=`<table class="data-table"><thead><tr><th>Profilo</th><th>ADMIN</th><th>Stato</th><th>Login</th><th>Utente / Ambito</th><th>Email</th><th>Azioni</th></tr></thead><tbody>${userRows}</tbody></table>`;$$('.edit-user').forEach(b=>b.onclick=()=>editUser(b.dataset.id));$$('.reset-pw').forEach(b=>b.onclick=()=>resetPassword(b.dataset.id));$$('[data-admin-flag]').forEach(cb=>cb.onchange=async()=>{const before=!cb.checked;cb.disabled=true;try{await window.agendaCloudApi.request('setProfileAdminFlag',{user_id:cb.dataset.adminFlag,enabled:cb.checked});await ensureAdminUsers(true);toast('Flag ADMIN aggiornato')}catch(err){cb.checked=before;toast(err.message,true)}finally{cb.disabled=false}})}
/* Il riquadro Account era in sola lettura. I profili DM, RM e SM non compaiono
   fra i negozi, quindi non c'era alcun modo di disattivarli, e una password
   sbagliata non era correggibile da nessuna parte dell'interfaccia. */
function accountActionError(err){return String(err&&err.code)==='UNKNOWN_ACTION'?'Il servizio non espone ancora questa operazione sui profili: aggiorna il backend Apps Script.':(err&&err.message)||'Operazione non riuscita.'}
function editUser(id){ const u=userById(id); if(!u){toast('Profilo non disponibile.',true);return}
 const role=profileRoleLabel(u.profile_role||u.role),gestibile=canCreateAdmins(),negozio=!!u.store_id,negSt=negozio&&typeof storeById==='function'?storeById(u.store_id):null,
  proprio=String(u.user_id||u.id)===String(currentUser?.user_id||currentUser?.id||'');
 const sola=v=>`<label>${v[0]}<input value="${esc(v[1]||'')}" readonly></label>`;
 showModal('Account',`<div class="stack">`
  +[['Profilo',role],['Login',u.username],['Utente',u.display_name],['Email',u.email]].map(sola).join('')
  +`<label>Password<input id="acPw" type="text" value="${esc(u.password==null?'':String(u.password))}" ${gestibile?'':'readonly'}></label>`
  +(gestibile?`<div style="display:flex;justify-content:flex-end"><button id="acPwSave" class="btn" type="button">Salva password</button></div>`:'')
  +(negSt?storeStatusActionsHtml(negSt):`<label class="checkbox"><input id="acActive" type="checkbox" ${u.active?'checked':''} ${gestibile&&!proprio?'':'disabled'}> Account attivo</label>`)
  +(proprio?`<p class="muted">Non puoi disattivare il profilo con cui stai operando.</p>`:'')
  +(gestibile?'':`<p class="muted">Operazione riservata al profilo ADMIN.</p>`)
  +`<p class="muted">Le credenziali sono salvate nel database del distretto.</p>`
  +`<div style="display:flex;justify-content:flex-end"><button class="btn" type="button" id="acClose">Chiudi</button></div></div>`);
 if($('#acClose'))$('#acClose').onclick=()=>closeModal();
 if(negSt)wireStoreStatusActions(negSt,$('#modalRoot')||document);
 const ricarica=async()=>{await refreshCloudState();await ensureAdminUsers(true);renderUsers()};
 if($('#acPwSave'))$('#acPwSave').onclick=async()=>{ const pw=String($('#acPw').value||'').trim();
  if(!pw){toast('Inserisci una password.',true);return}
  try{ if(negozio)await window.agendaCloudApi.request('resetStorePassword',{store_id:u.store_id,password:pw});
   else await window.agendaCloudApi.request('resetProfilePassword',{user_id:u.user_id||u.id,password:pw});
   await ricarica(); closeModal(); toast('Password aggiornata') }catch(err){toast(accountActionError(err),true)} };
 if($('#acActive'))$('#acActive').onchange=async e=>{ const attivo=!!e.target.checked;
  try{ if(negozio)await window.agendaCloudApi.request('updateStore',{store_id:u.store_id,active:attivo});
   else await window.agendaCloudApi.request('setProfileActive',{user_id:u.user_id||u.id,active:attivo});
   await ricarica(); toast(attivo?'Account attivato':'Account disattivato') }
  catch(err){ e.target.checked=!attivo; toast(accountActionError(err),true) } } }
async function createAdmin(mode){if(!canCreateAdmins()){toast('Operazione riservata al profilo ADMIN.',true);return}try{await ensureProfileDirectory()}catch(err){toast(err.message||'Impossibile caricare i DM',true);return}const dms=profileDirectory?.dms||[],dmRmOnly=mode==='dm-rm',roleOptions=dmRmOnly?'<option value="DM">DM</option><option value="RM">RM</option>':'<option value="DM">DM</option><option value="ADMIN">ADMIN</option><option value="RM">RM</option><option value="SM">SM</option>';showModal(dmRmOnly?'Aggiungi account':'Nuovo account',`<form id="adminForm" class="stack"><label>Tipo profilo<select id="adRole">${roleOptions}</select></label><div id="adSmScope" class="stack hidden"><label>DM di riferimento<select id="adDm"><option value="">Seleziona DM</option>${dms.map(d=>`<option value="${esc(d.dm_id)}">${esc(d.display_name||d.username)}</option>`).join('')}</select></label><label>Negozio<select id="adStore"><option value="">Seleziona prima il DM</option></select></label></div><label>Nome e cognome<input id="adName" required></label><label>Email<input id="adEmail" type="email"></label><label>ID / Login<input id="adLogin" required></label><label>Password iniziale<input id="adPw" type="password" required></label><div style="display:flex;justify-content:flex-end"><button class="btn primary">Crea account</button></div></form>`);const roleEl=$('#adRole'),scope=$('#adSmScope'),dmEl=$('#adDm'),storeEl=$('#adStore');const fillStores=()=>{const dm=dms.find(x=>String(x.dm_id)===String(dmEl.value));storeEl.innerHTML='<option value="">Seleziona negozio</option>'+((dm?.stores||[]).map(st=>`<option value="${esc(st.store_id)}">${esc([st.store_code,st.name].filter(Boolean).join(' · '))}</option>`).join(''))};const sync=()=>{scope.classList.toggle('hidden',roleEl.value!=='SM');if(roleEl.value==='SM')fillStores()};roleEl.onchange=sync;dmEl.onchange=fillStores;sync();$('#adminForm').onsubmit=async e=>{e.preventDefault();const role=roleEl.value,payload={role,display_name:$('#adName').value.trim(),email:$('#adEmail').value.trim(),username:$('#adLogin').value.trim(),password:$('#adPw').value};if(role==='SM'){payload.parent_admin_id=dmEl.value;payload.store_id=storeEl.value}try{await window.agendaCloudApi.request('createAdmin',payload);profileDirectory=null;await ensureProfileDirectory(true);await refreshCloudState();await ensureAdminUsers(true);closeModal();renderUsers();toast(`Nuovo profilo ${role} creato`)}catch(err){toast(err.message,true)}}}
/* Un profilo DM, RM o SM che non riesce ad accedere non era recuperabile:
   il cambio password serve solo a se stessi e richiede di essere gia' dentro.
   I negozi passano da resetStorePassword, i profili da resetProfilePassword. */
function resetPassword(id){const u=userById(id);if(!u){toast('Profilo non disponibile.',true);return}showModal('Reimposta password',`<form id="pwForm" class="stack"><p class="muted">Account: <strong>${esc(u.username||'')}</strong></p><label>Nuova password<input id="pwNew" type="password" minlength="4" required></label><div style="display:flex;justify-content:flex-end"><button class="btn primary">Reimposta</button></div></form>`);$('#pwForm').onsubmit=async e=>{e.preventDefault();const pw=$('#pwNew').value;try{if(u.store_id)await window.agendaCloudApi.request('resetStorePassword',{store_id:u.store_id,password:pw});else await window.agendaCloudApi.request('resetProfilePassword',{user_id:u.user_id||u.id,password:pw});closeModal();await ensureAdminUsers(true);renderUsers();toast('Password reimpostata')}catch(err){toast(String(err&&err.code)==='UNKNOWN_ACTION'?'Il servizio non espone ancora la reimpostazione password per i profili: aggiorna il backend.':err.message,true)}}}
/* Account e Negozi · DISATTIVA (per tutti, conferma scritta) e DISATTIVA PER ME
   (solo per il DM che lo chiede, il negozio resta attivo per gli altri DM). */
function storeIsShared(st){return Array.isArray(st?.linked_dms)&&st.linked_dms.length>1}
function storeStatusBadge(st){return !st?.globally_active?'<span class="status red">DISATTIVATO</span>':st.hidden_for_me?'<span class="status off">DISATTIVATO PER ME</span>':'<span class="status ok">ATTIVO</span>'}
function storeStatusActionsHtml(st){if(!st)return '';if(!st.globally_active)return `<div class="store-off-box">${storeStatusBadge(st)}<button type="button" class="btn small" data-store-on>RIATTIVA</button></div><p class="muted store-off-help">Disattivato per tutti: resta nella tua lista con il suo storico. RIATTIVA lo rende di nuovo attivo per tutti i DM${st.hidden_for_me?' (per te resterà DISATTIVATO PER ME finché non usi RIATTIVA PER ME)':''}.</p>`;if(st.hidden_for_me)return `<div class="store-off-box">${storeStatusBadge(st)}<button type="button" class="btn small primary" data-store-on-me>RIATTIVA PER ME</button><button type="button" class="btn small danger" data-store-off="all">DISATTIVA</button></div><p class="muted store-off-help">Disattivato solo per te: resta nella tua lista con il suo storico ed è fuori dai tuoi prospetti. RIATTIVA PER ME lo rimette operativo.</p>`;const multi=storeIsShared(st);return `<div class="store-off-box"><button type="button" class="btn small danger" data-store-off="all">DISATTIVA</button><button type="button" class="btn small" data-store-off="me" title="Toglie il negozio solo dalla tua lista: resta attivo per gli altri DM o per un’associazione futura">DISATTIVA PER ME</button></div><p class="muted store-off-help"><b>DISATTIVA</b>: il negozio non sarà più operativo per nessun utente o DM (resta nelle liste come DISATTIVATO, con il suo storico). <b>DISATTIVA PER ME</b>: ${multi?'resta nella tua lista come DISATTIVATO PER ME (con il suo storico) e attivo per '+esc(st.linked_dms.filter(d=>String(d.admin_id)!==String(currentUser?.admin_id||currentUser?.id)).map(d=>d.display_name||d.admin_id).join(', ')||'gli altri DM')+'.':'resta nella tua lista come DISATTIVATO PER ME (con il suo storico) ed è disponibile per essere associato da un altro DM; finché nessun DM lo usa, il negozio non accede all’app.'}</p>`}
function storeConfirmDisattiva(st,onOk){document.querySelector('.ap-confirm-backdrop')?.remove();const box=document.createElement('div');box.className='ap-confirm-backdrop';
 box.innerHTML='<div class="ap-confirm" role="dialog" aria-modal="true" aria-labelledby="stConfirmTitle"><h3 id="stConfirmTitle">Disattivare il negozio per tutti?</h3><p class="ap-confirm-obj">'+esc([st.code,st.name].filter(Boolean).join(' · '))+'</p>'
  +'<ul><li><b>Il negozio non sarà più operativo per nessun utente o DM</b>'+(storeIsShared(st)?', compresi gli altri DM con cui è condiviso':'')+'.</li><li>Il negozio non potrà più accedere all’app.</li><li>Resta nella lista dei DM come <b>DISATTIVATO</b>, con il suo storico, e si può riattivare.</li>'+(storeIsShared(st)?'<li>Per toglierlo solo dal tuo distretto usa invece <b>DISATTIVA PER ME</b>.</li>':'')+'</ul>'
  +'<label><span>Per confermare scrivi <b>DISATTIVA</b></span><input type="text" id="stConfirmInput" autocomplete="off" spellcheck="false"></label><div class="ap-confirm-foot"><button type="button" class="btn small" id="stConfirmCancel">ANNULLA</button><button type="button" class="btn small danger" id="stConfirmOk" disabled>DISATTIVA</button></div></div>';
 document.body.appendChild(box);const input=box.querySelector('#stConfirmInput'),ok=box.querySelector('#stConfirmOk'),close=()=>box.remove();
 input.oninput=()=>{ok.disabled=input.value.trim()!=='DISATTIVA'};input.onkeydown=e=>{if(e.key==='Enter'&&!ok.disabled)ok.click();if(e.key==='Escape')close()};
 box.querySelector('#stConfirmCancel').onclick=close;box.onclick=e=>{if(e.target===box)close()};ok.onclick=()=>{if(input.value.trim()!=='DISATTIVA')return;close();onOk()};input.focus()}
function wireStoreStatusActions(st,root=document){const after=async msg=>{await refreshCloudState();try{await ensureAdminUsers(true)}catch(_){}closeModal();renderUsers();renderStoresRegions();populateCalendarFilters();renderCalendar();populateReportFilters();toast(msg)};
 const run=async(btn,fn,msg)=>{const b=[...root.querySelectorAll('[data-store-off],[data-store-on],[data-store-on-me]')];b.forEach(x=>x.disabled=true);try{await fn();await after(msg)}catch(err){toast(accountActionError(err),true);b.forEach(x=>x.disabled=false)}};
 const all=root.querySelector('[data-store-off="all"]'),me=root.querySelector('[data-store-off="me"]'),on=root.querySelector('[data-store-on]'),onMe=root.querySelector('[data-store-on-me]');
 if(onMe)onMe.onclick=()=>run(onMe,()=>window.agendaCloudApi.request('unhideStoreForMe',{store_id:st.id}),'Negozio riattivato per te');
 if(all)all.onclick=()=>storeConfirmDisattiva(st,()=>run(all,()=>window.agendaCloudApi.request('updateStore',{store_id:st.id,active:false}),'Negozio disattivato per tutti'));
 if(me)me.onclick=()=>run(me,()=>window.agendaCloudApi.request('hideStoreForMe',{store_id:st.id}),storeIsShared(st)?'Negozio disattivato per te: resta in lista, attivo per gli altri DM':'Negozio disattivato per te: resta in lista con il suo storico');
 if(on)on.onclick=()=>run(on,()=>window.agendaCloudApi.request('updateStore',{store_id:st.id,active:true}),'Negozio riattivato')}
function editStore(id){const st=storeById(id);if(!st)return;showModal('Modifica negozio',`<form id="storeForm" class="stack"><label>Codice<input id="sfCode" value="${esc(st.code||'')}"></label><label>Nome<input id="sfName" value="${esc(st.name)}" required></label><label>Regione<input id="sfRegion" value="${esc(st.region)}" required></label><label>Email<input id="sfEmail" value="${esc(st.email||'')}"></label><label>Login<input id="sfLogin" value="${esc(st.username||'')}"></label><label>Password<input id="sfPassword" value="${esc(st.password||'')}"></label>${storeStatusActionsHtml(st)}<div style="display:flex;justify-content:flex-end"><button class="btn primary">Salva</button></div></form>`);wireStoreStatusActions(st,$('#storeForm'));$('#storeForm').onsubmit=async e=>{e.preventDefault();try{await window.agendaCloudApi.request('updateStore',{store_id:st.id,store_code:$('#sfCode').value.trim(),name:$('#sfName').value.trim(),region:$('#sfRegion').value.trim(),email:$('#sfEmail').value.trim(),username:$('#sfLogin').value.trim(),password:$('#sfPassword').value});await refreshCloudState();closeModal();renderUsers();renderStoresRegions();populateCalendarFilters();renderCalendar();populateReportFilters();toast('Negozio aggiornato')}catch(err){toast(err.message,true)}}}
/* NEGOZIO UNICO: stessa EMAIL, NOME o LOGIN di un negozio esistente = stesso negozio.
   Non se ne crea un altro: si annulla oppure si aggiunge alla propria lista quello esistente. */
function storeMatchRowsHtml(matches,pick){return matches.map((m,i)=>`<label class="store-match${m.mine?' is-mine':''}">${pick&&!m.mine?`<input type="radio" name="storeMatchPick" value="${esc(m.store_id)}" ${i===matches.findIndex(x=>!x.mine)?'checked':''}>`:'<span class="store-match-dot"></span>'}<span><strong>${esc([m.store_code,m.name].filter(Boolean).join(' · '))}</strong><small>${esc([m.email,m.username?'Login '+m.username:''].filter(Boolean).join(' · '))}</small><small>Stesso ${esc((m.why||[]).join(', '))} · ${m.mine?'già nella tua lista':'DM: '+esc((m.dms||[]).join(', ')||'—')}${m.active===false?' · oggi disattivato per tutti':''}</small></span></label>`).join('')}
const STORE_IMPORT_NOTE='Lavorerete sullo stesso negozio: planning ferie, ore e straordinari sono condivisi. Le attività già inserite con altri DM (calendario, action plan, briefing, conferme e commenti ferie) non vengono importate.';
/* ARCHIVIO COMUNE (V59): tutti i negozi gia' presenti, di qualunque DM. In NUOVO NEGOZIO si cerca
   qui oppure si scrive l'email: se il negozio esiste si importa, senza creare un doppione. */
async function storeImportFromArchive(st,region,btn){if(btn)btn.disabled=true;try{const r=await window.agendaCloudApi.request('createStore',{link_store_id:st.store_id,store_code:st.store_code,name:st.name,email:st.email,username:st.username,region:region||''});await refreshCloudState();closeModal();renderUsers();renderStoresRegions();populateCalendarFilters();renderCalendar();populateReportFilters();toast(r?.message||'Negozio importato nella tua lista')}catch(err){if(btn)btn.disabled=false;toast(err.message,true)}}
function storeArchiveRowHtml(st){return `<div class="store-archive-row"><span><strong>${esc([st.store_code,st.name].filter(Boolean).join(' · '))}</strong><small>${esc([st.email,st.region].filter(Boolean).join(' · '))}</small><small>${st.mine?'Già nella tua lista':'DM: '+esc((st.dms||[]).join(', ')||'nessuno')}${st.active===false?' · oggi disattivato per tutti':''}</small></span>${st.mine?'':`<button type="button" class="btn small primary" data-archive-import="${esc(st.store_id)}">IMPORTA</button>`}</div>`}
async function wireStoreArchive(){const box=$('#asArchive'),inp=$('#asArchiveSearch'),hint=$('#asEmailHint'),mail=$('#asEmail');if(!box||!inp)return;let all=[];
 try{all=(await window.agendaCloudApi.request('getStoreArchive',{}))?.stores||[]}catch(_){box.closest('.store-archive')?.classList.add('hidden');return}
 if(!inp.isConnected)return;const key=v=>String(v||'').trim().toLowerCase();
 const click=e=>{const b=e.target.closest('[data-archive-import]');if(!b)return;const st=all.find(x=>x.store_id===b.dataset.archiveImport);if(st)void storeImportFromArchive(st,$('#asRegionTouched')?.value==='1'?$('#asRegion').value.trim():'',b)};
 box.addEventListener('click',click);hint?.addEventListener('click',click);
 inp.oninput=()=>{const q=key(inp.value);if(q.length<2){box.innerHTML='';return}const hit=all.filter(x=>key([x.store_code,x.name,x.email].join(' ')).includes(q)).slice(0,8);box.innerHTML=hit.length?hit.map(storeArchiveRowHtml).join(''):'<p class="muted">Nessun negozio trovato: compila i dati qui sotto per crearlo.</p>'};
 const check=()=>{const v=key(mail.value),hit=v?all.filter(x=>key(x.email)===v):[];hint.innerHTML=hit.length?`<p><b>Questa email è già in archivio.</b> ${hit.some(x=>!x.mine)?'Importa il negozio con la sua anagrafica invece di crearne un altro.':''}</p>${hit.map(storeArchiveRowHtml).join('')}`:'';hint.classList.toggle('hidden',!hit.length)};
 mail.addEventListener('input',check);check()}
function storeMatchDialog(matches,dati={}){const linkable=matches.filter(m=>!m.mine);
 showModal('Negozio già esistente',`<div class="stack store-match-box"><p>${linkable.length?'Esiste già un negozio con gli stessi dati: non se ne può creare un altro. Puoi <b>importarlo nella tua lista</b> con la sua anagrafica. '+STORE_IMPORT_NOTE:'Il negozio è <b>già nella tua lista</b>: non se ne può creare un altro con gli stessi dati.'}</p><div class="store-match-list">${storeMatchRowsHtml(matches,true)}</div><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn" id="storeMatchCancel">Annulla</button>${linkable.length?'<button type="button" class="btn primary" id="storeMatchLink">IMPORTA NEGOZIO</button>':''}</div></div>`);
 $('#storeMatchCancel').onclick=()=>closeModal();
 if($('#storeMatchLink'))$('#storeMatchLink').onclick=async()=>{const id=document.querySelector('input[name="storeMatchPick"]:checked')?.value;if(!id)return;const b=$('#storeMatchLink');b.disabled=true;
  try{const r=await window.agendaCloudApi.request('createStore',{...dati,link_store_id:id});await refreshCloudState();closeModal();renderUsers();renderStoresRegions();populateCalendarFilters();renderCalendar();populateReportFilters();toast(r?.message||'Negozio aggiunto alla tua lista')}catch(err){b.disabled=false;toast(err.message,true)}}}
/* Unione dei negozi doppi gia' presenti (solo ADMIN): anteprima, scelta dei gruppi, conferma scritta UNISCI. */
async function openDuplicateStores(){if(!isSuperAdmin()){toast('Operazione riservata al profilo ADMIN.',true);return}
 let pv;try{pv=await window.agendaCloudApi.request('mergeDuplicateStores',{})}catch(err){toast(err.message,true);return}
 const groups=pv?.details||[];
 const row=g=>`<div class="dup-group${g.conflict?' is-conflict':''}"><label class="dup-head">${g.conflict?'<span class="status pending">DA VERIFICARE</span>':`<input type="checkbox" data-dup-pick value="${esc(g.store_id)}" data-dup-members="${esc(g.members||'')}">`}<span><strong>${esc([g.code,g.name].filter(Boolean).join(' · '))}</strong> <small>resta · Login ${esc(g.username||g.login||'—')} · DM ${esc(g.owner||'—')}</small></span></label><ul>${(g.merged||[]).map(m=>`<li><b>${esc(m.name||'—')}</b> · Login ${esc(m.username||'—')}${m.email?' · '+esc(m.email):''} · DM ${esc(m.dm||'—')} <span class="muted">(stesso ${esc((m.why||[]).join(', ')||'dato')})</span></li>`).join('')}</ul>${g.conflict?`<p class="muted">${g.conflict_reason==='COLLEGAMENTO_INDIRETTO'?'Un negozio è collegato solo attraverso un altro (nessun dato in comune con quello che resta): non viene unito in automatico. Verifica i dati e correggi a mano.':'Due negozi già nella lista dello stesso DM (es. email condivisa): non vengono uniti in automatico. Verifica i dati e correggi a mano.'}</p>`:''}</div>`;
 showModal('Negozi doppi',groups.length?`<div class="stack"><p class="muted">Negozi con la stessa EMAIL, lo stesso NOME, lo stesso LOGIN o lo stesso codice. Unendo un gruppo resta il primo negozio: i DM dei doppioni lo condividono, i loro dati passano al negozio che resta e i doppioni vengono disattivati (i loro login non accedono più). <b>L’operazione non si può annullare.</b></p><div class="dup-list">${groups.map(row).join('')}</div><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn" id="dupCancel">Chiudi</button><button type="button" class="btn danger" id="dupApply">UNISCI SELEZIONATI</button></div></div>`:'<div class="stack"><p>Nessun negozio doppio: ogni negozio è già unico.</p><div style="display:flex;justify-content:flex-end"><button type="button" class="btn" id="dupCancel">Chiudi</button></div></div>',true);
 $('#dupCancel').onclick=()=>closeModal();
 if($('#dupApply'))$('#dupApply').onclick=()=>{const picked=[...document.querySelectorAll('[data-dup-pick]:checked')],sel=picked.map(x=>x.value),expect=Object.fromEntries(picked.map(x=>[x.value,x.dataset.dupMembers||'']));if(!sel.length){toast('Seleziona almeno un gruppo.',true);return}
  document.querySelector('.ap-confirm-backdrop')?.remove();const box=document.createElement('div');box.className='ap-confirm-backdrop';
  box.innerHTML=`<div class="ap-confirm" role="dialog" aria-modal="true"><h3>Unire ${sel.length} ${sel.length===1?'gruppo':'gruppi'} di negozi?</h3><ul><li>Per ogni gruppo resta un solo negozio, condiviso dai DM coinvolti.</li><li>I doppioni vengono disattivati e i loro login non accedono più.</li><li><b>Non si può annullare.</b></li></ul><label><span>Per confermare scrivi <b>UNISCI</b></span><input type="text" id="dupConfirmInput" autocomplete="off" spellcheck="false"></label><div class="ap-confirm-foot"><button type="button" class="btn small" id="dupConfirmCancel">ANNULLA</button><button type="button" class="btn small danger" id="dupConfirmOk" disabled>UNISCI</button></div></div>`;
  document.body.appendChild(box);const input=box.querySelector('#dupConfirmInput'),ok=box.querySelector('#dupConfirmOk'),close=()=>box.remove();input.oninput=()=>{ok.disabled=input.value.trim()!=='UNISCI'};box.querySelector('#dupConfirmCancel').onclick=close;input.focus();
  ok.onclick=async()=>{if(input.value.trim()!=='UNISCI')return;ok.disabled=true;try{const r=await window.agendaCloudApi.request('mergeDuplicateStores',{apply:true,select:sel,expect});close();await refreshCloudState();try{await ensureAdminUsers(true)}catch(_){}closeModal();renderUsers();renderStoresRegions();populateCalendarFilters();renderCalendar();populateReportFilters();const n=r?.merged_groups??0,stale=(r?.details||[]).filter(d=>d.stale).length;toast(`Negozi uniti: ${n} ${n===1?'gruppo':'gruppi'}`+(stale?` · ${stale} non uniti perché cambiati dopo l’anteprima: riapri NEGOZI DOPPI`:''),!!stale)}catch(err){ok.disabled=false;toast(err.message,true)}}}}
function addStore(){ensureRegionColors();const regs=Object.keys(app.regionColors).sort(),defaultRegion=regs[0]||'';showModal('Nuovo negozio',`<form id="addStoreForm" class="stack"><div class="store-archive"><label>Cerca nell’archivio comune dei negozi<input id="asArchiveSearch" type="search" autocomplete="off" placeholder="Codice, nome o email"></label><div id="asArchive"></div><p class="muted">Se il negozio esiste già, importalo: ${STORE_IMPORT_NOTE.charAt(0).toLowerCase()+STORE_IMPORT_NOTE.slice(1)}</p></div><label>Codice negozio<input id="asCode"></label><label>Nome negozio<input id="asName" required></label><label>Regione<input id="asRegion" list="asRegionList" value="${esc(defaultRegion)}"><datalist id="asRegionList">${regs.map(r=>`<option value="${esc(r)}"></option>`).join('')}</datalist></label><label>Email<input id="asEmail" type="email"></label><div id="asEmailHint" class="store-archive-hint hidden"></div><input type="hidden" id="asRegionTouched" value=""><label>ID / login<input id="asLogin" required></label><label>Password iniziale<input id="asPw" type="password" required></label><div style="display:flex;justify-content:flex-end"><button class="btn primary">Crea</button></div></form>`);$('#asRegion').addEventListener('input',()=>{$('#asRegionTouched').value='1'});void wireStoreArchive();$('#addStoreForm').onsubmit=async e=>{e.preventDefault();try{const dati={store_code:$('#asCode').value.trim(),name:$('#asName').value.trim(),email:$('#asEmail').value.trim(),username:$('#asLogin').value.trim(),region:$('#asRegionTouched').value==='1'?$('#asRegion').value.trim():''};const created=await window.agendaCloudApi.request('createStore',{...dati,region:$('#asRegion').value.trim(),password:$('#asPw').value,confirm_flow:true});if(created?.needs_confirmation){storeMatchDialog(created.matches||[],dati);return}await refreshCloudState();closeModal();renderUsers();renderStoresRegions();populateCalendarFilters();renderCalendar();populateReportFilters();toast(created.linked_to_existing?(created.message||'Negozio gia esistente: collegato al tuo distretto.'):(created.login_adjusted?`Negozio creato · Login assegnato: ${created.user?.username||''}`:'Negozio creato'))}catch(err){toast(err.message,true)}}}
/* Un negozio puo' essere abbinato a piu' DM: l'icona lo segnala e il titolo
   elenca i nomi, perche' dalla sola riga non si capirebbe con chi si condivide. */
function storeSharedBadge(st){const dms=Array.isArray(st?.linked_dms)?st.linked_dms:[];if(dms.length<2)return '';const nomi=dms.map(d=>String(d?.display_name||d?.admin_id||'')).filter(Boolean);return `<span class="multi-dm-badge" title="${esc('DM abbinati: '+nomi.join(', '))}" aria-label="${esc('DM abbinati: '+nomi.join(', '))}">\u{1F465}<span class="multi-dm-count">${dms.length}</span></span>`}
function renderStoresRegions(){if(currentUser?.role!=='ADMIN'||!$('#regionsManager'))return;ensureRegionColors();const regs=Object.keys(app.regionColors).sort((a,b)=>a.localeCompare(b));$('#regionsManager').innerHTML=regs.map(r=>{const n=app.stores.filter(s=>s.region===r&&s.active).length;return `<div class="region-row"><span class="region-color-preview" style="background:${esc(regionColor(r))}"></span><div><strong>${esc(r)}</strong><small>${n} ${n===1?'negozio':'negozi'}</small></div><button class="btn small edit-region-color" data-region="${esc(r)}">Colore</button></div>`}).join('')||'<div class="empty">Nessuna regione configurata.</div>';const rows=app.stores.slice().sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name)).map(st=>`<tr><td><span class="region-color-preview small" style="background:${esc(regionColor(st.region))}"></span></td><td>${esc(st.region)}</td><td>${esc(st.code||'—')}</td><td>${esc(st.name)}</td><td>${storeStatusBadge(st)}</td><td><button class="btn small edit-store-page" data-id="${st.id}">Modifica</button></td><td>${storeSharedBadge(st)}</td></tr>`).join('');$('#storesManager').innerHTML=`<table class="data-table"><thead><tr><th>Colore</th><th>Regione</th><th>Codice</th><th>Negozio</th><th>Stato</th><th>Azioni</th><th>Multi-DM</th></tr></thead><tbody>${rows}</tbody></table>`;$$('.edit-region-color').forEach(b=>b.onclick=()=>editRegionColor(b.dataset.region));$$('.edit-store-page').forEach(b=>b.onclick=()=>editStore(b.dataset.id))}
function editRegionColor(region){const current=regionColor(region);const rec=(app.regions||[]).find(r=>r.name===region);if(!rec){toast('Regione non disponibile',true);return}showModal(`Colore regione · ${region}`,`<form id="regionColorForm" class="stack">${colorPickerHtml('regionColorInput',current,'Colore regione')}<div style="display:flex;justify-content:flex-end"><button class="btn primary">Salva</button></div></form>`);wireColorPicker('regionColorInput');$('#regionColorForm').onsubmit=async e=>{e.preventDefault();try{await window.agendaCloudApi.request('updateRegion',{region_id:rec.region_id,color:$('#regionColorInput').value});await refreshCloudState();closeModal();renderStoresRegions();renderUsers();renderCalendar();toast('Colore regione aggiornato')}catch(err){toast(err.message,true)}}}
/* Date nello stesso formato in tutte le sezioni: gg/mm/aaaa (con ora se c'e'). */
function fmtDmy(v){const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);return m?m[3]+'/'+m[2]+'/'+m[1]+(m[4]?' '+m[4]+':'+m[5]:''):String(v||'')}
/* AUDIT in chiaro: nomi al posto dei codici utente e azioni in italiano. */
const AUDIT_ACTION_LABELS={ADD_COMPANY_CLOSURE:'Chiusura aziendale aggiunta',REMOVE_COMPANY_CLOSURE:'Chiusura aziendale rimossa',CHANGE_OWN_PASSWORD:'Cambio password',RESET_PASSWORD:'Password reimpostata',CREATE_EVENT:'Evento creato',UPDATE_EVENT:'Evento modificato',DELETE_EVENT:'Evento eliminato',CREATE_ACTION_PLAN:'Action Plan creato',UPDATE_ACTION_PLAN:'Action Plan modificato',DELETE_ACTION_PLAN:'Action Plan eliminato',CREATE_HOLIDAY_EMPLOYEE:'Dipendente aggiunto',UPDATE_HOLIDAY_EMPLOYEE:'Dipendente modificato',DELETE_HOLIDAY_EMPLOYEE:'Dipendente eliminato',REORDER_HOLIDAY_EMPLOYEES:'Ordine dipendenti modificato',SAVE_HOLIDAY_PLAN:'Planning ferie salvato',UPDATE_HOLIDAY_PLAN_CELL:'Ore ferie modificate',DELETE_HOLIDAY_PLAN_CELL:'Ore ferie cancellate',UPDATE_HOLIDAY_PERIODS:'Periodi ferie aggiornati',UPDATE_DM_HOLIDAY_QUADRO:'Quadro Ferie DM aggiornato',CREATE_PROFILE:'Profilo creato',UPDATE_PROFILE_ACTIVE:'Profilo attivato/disattivato',UPDATE_ADMIN_FLAG:'Permesso ADMIN modificato',UPDATE_PROFILE_MENU:'Gestione profili aggiornata',UPDATE_PROFILE_MENU_USER_OVERRIDES:'Eccezioni profilo aggiornate',UPDATE_STORE_MENU_VISIBILITY:'Menu negozi aggiornato',UPDATE_STORE_VISIT_VISIBILITY:'Visibilità Store Visit modificata',CREATE_STORE:'Negozio creato',UPDATE_STORE:'Negozio modificato',LINK_STORE:'Negozio collegato a un DM',MERGE_STORES:'Negozi doppi uniti',IMPORT_STORES:'Import negozi',IMPORT_HOLIDAY_CONSOLIDATED_CHAIN:'Import ferie consolidate',IMPORT_PERSONNEL_HOURS_CHAIN:'Import ore lavorate',IMPORT_STORE_OVERTIME_CHAIN:'Import straordinari',IMPORT_STORE_MANAGER_OVERTIME:'Import straordinari SM',IMPORT_STORE_WEEKLY_REVENUE:'Import fatturato settimanale',UPDATE_OVERTIME_BUDGET:'Budget straordinari modificato',EXPORT_OUTLOOK:'Export Outlook'};
const AUDIT_ENTITY_LABELS={ACCOUNT:'Account',ACTION_PLAN:'Action Plan',APP_PARAMETERS:'Parametri app',CALENDAR:'Calendario',EVENT:'Evento',EXPORT:'Export',HOLIDAY_CONSOLIDATED:'Ferie consolidate',HOLIDAY_EMPLOYEE:'Dipendente ferie',HOLIDAY_PERIODS:'Periodi ferie',HOLIDAY_PLAN:'Planning ferie',IMPORT:'Import',PROFILE:'Profilo',STORE:'Negozio',STORE_OVERTIME_CHECK:'Straordinari',STORE_SM_OVERTIME:'Straordinari SM',STORE_PROFILE:'Negozio',STORE_WEEKLY_REVENUE:'Fatturato settimanale',STORE_WORK_HOURS_YTD:'Ore lavorate',STORE_VISIT:'Store Visit',SM_HOLIDAY:'Ferie SM',SM_REST:'Riposo SM',SM_TRANSFER:'Trasferta SM',DM_HOLIDAY:'Ferie DM',CALL_DISTRICT:'Call distretto',SMART_WORKING:'Smartworking',NOTE:'Nota'};
function auditLabel(map,code){const c=String(code||'');return map[c]||(c?c.charAt(0)+c.slice(1).toLowerCase().replace(/_/g,' '):'—')}
function auditUserName(id){const k=String(id||'');if(!k)return '—';const u=(app?.users||[]).find(x=>String(x.id||x.user_id||'')===k);if(u)return u.display_name||u.name||u.username||k;const st=storeById(k);if(st)return st.name||k;const d=(profileDirectory?.dms||[]).find(x=>String(x.dm_id)===k);return d?.display_name||k}
function renderAudit(){if(currentUser?.role!=='ADMIN')return;$('#auditTable').innerHTML=app.audit.length?`<table class="data-table"><thead><tr><th>Data/ora</th><th>Utente</th><th>Negozio</th><th>Azione</th><th>Record</th></tr></thead><tbody>${app.audit.slice(0,500).map(a=>`<tr><td>${new Date(a.created_at).toLocaleString('it-IT')}</td><td>${esc(auditUserName(a.username))}</td><td>${esc(a.store_id?storeById(a.store_id)?.name||'—':'—')}</td><td title="${esc(a.action)}">${esc(auditLabel(AUDIT_ACTION_LABELS,a.action))}</td><td title="${esc((a.entity_type||'')+' '+(a.entity_id||''))}">${esc(auditLabel(AUDIT_ENTITY_LABELS,a.event_type||a.entity_type))}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessuna modifica registrata.</div>';$('#exportHistory').innerHTML=app.exports.length?`<table class="data-table"><thead><tr><th>Data</th><th>Utente</th><th>Periodo</th><th>Eventi</th><th>Modalità</th></tr></thead><tbody>${app.exports.slice().reverse().map(x=>`<tr><td>${new Date(x.exported_at).toLocaleString('it-IT')}</td><td>${esc(auditUserName(x.username))}</td><td>${x.year} W${String(x.week_from).padStart(2,'0')}–W${String(x.week_to).padStart(2,'0')}</td><td>${x.event_ids.length}</td><td>${x.only_new?'Solo nuovi':'Tutti'}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun export Outlook effettuato.</div>';$('#migrationReport').textContent=JSON.stringify(app.migrationReport,null,2)}








const OUTLOOK_INFO_TYPES={DM_HOLIDAY:{title:'FERIE',status:'OOF'},SMART_WORKING:{title:'SMART WORKING',status:'FREE'},DM_OFFICE:{title:'SEDE',status:'FREE'}};
function outlookEvents(year,wf,wt,onlyNew){
 const start=isoDate(isoMonday(year,wf)),end=isoDate(addDays(isoMonday(year,wt),6)),exported=new Set(app.exports.flatMap(x=>x.event_ids||[]));
 const periodEvents=app.events.filter(e=>e.event_date>=start&&e.event_date<=end&&(e.event_type==='STORE_VISIT'||(e.store_id==null||e.store_id==='')&&OUTLOOK_INFO_TYPES[e.event_type]));
 const latestVisitByDate=new Map();
 for(const e of periodEvents.filter(e=>e.event_type==='STORE_VISIT')){
  const prev=latestVisitByDate.get(e.event_date),order=x=>String(x.updated_at||x.created_at||'')+'|'+String(x.id||'');
  if(!prev||order(e)>order(prev))latestVisitByDate.set(e.event_date,e);
 }
 return periodEvents.filter(e=>e.event_type==='STORE_VISIT'?latestVisitByDate.get(e.event_date)===e:(!onlyNew||!exported.has(e.id))).map(e=>({
  event:e,title:e.event_type==='STORE_VISIT'?`SV ${storeById(e.store_id)?.name||'NEGOZIO'}`:OUTLOOK_INFO_TYPES[e.event_type].title,
  status:e.event_type==='STORE_VISIT'?'FREE':OUTLOOK_INFO_TYPES[e.event_type].status
 }));
}
async function openOutlook(){const cur=isoWeekInfo(new Date()),years=[2024,2025,2026,2027,2028];try{app.exports=normalizeExportLog(await window.agendaCloudApi.request('getExportLog',{}))}catch(err){toast(err.message||'Impossibile leggere lo storico export',true);return}showModal('Esporta Outlook (.ics)',`<div class="form-grid"><label>Anno<select id="icsYear">${years.map(y=>`<option ${y===cur.year?'selected':''}>${y}</option>`).join('')}</select></label><label>Da settimana<select id="icsFrom"></select></label><label>A settimana<select id="icsTo"></select></label><label class="checkbox full"><input id="icsOnly" type="checkbox"> Esporta solo eventi non ancora esportati (le SV sono sempre aggiornate)</label></div><div style="display:flex;justify-content:flex-end;margin-top:12px"><button id="icsPreviewBtn" class="btn primary">Genera anteprima</button></div><div id="icsPreview" class="preview" style="margin-top:14px"><p class="muted">L’anteprima è obbligatoria prima del download.</p></div><div style="display:flex;justify-content:flex-end;margin-top:14px"><button id="icsDownloadBtn" class="btn primary" disabled>Scarica .ICS</button></div>`,true);const fill=()=>{const y=Number($('#icsYear').value),n=weeksInYear(y);fillWeekSelect($('#icsFrom'),y,1);fillWeekSelect($('#icsTo'),y,y===cur.year?Math.min(cur.week,n):n)};fill();$('#icsYear').onchange=fill;let preview=null;$('#icsPreviewBtn').onclick=()=>{const y=Number($('#icsYear').value),wf=Number($('#icsFrom').value),wt=Number($('#icsTo').value);if(wf>wt){toast('Intervallo non valido',true);return}preview=outlookEvents(y,wf,wt,$('#icsOnly').checked);$('#icsPreview').innerHTML=preview.length?preview.map(x=>`<div class="preview-item"><span>${fmtDate(x.event.event_date)}</span><strong>${esc(x.title)}</strong><span>${x.status}</span><span>${app.exports.some(z=>(z.event_ids||[]).includes(x.event.id))?'Già esportato':'Nuovo'}</span></div>`).join(''):'<div class="empty">Nessun evento da esportare.</div>';$('#icsDownloadBtn').disabled=preview.length===0};$('#icsDownloadBtn').onclick=async()=>{const y=Number($('#icsYear').value),wf=Number($('#icsFrom').value),wt=Number($('#icsTo').value),only=$('#icsOnly').checked;if(!preview)return;const periodFrom=isoDate(isoMonday(y,wf)),periodTo=isoDate(addDays(isoMonday(y,wt),6)),eventIds=preview.map(x=>x.event.id);try{downloadIcs(preview);await window.agendaCloudApi.request('recordExport',{export_type:only?'ICS_OUTLOOK_ONLY_NEW':'ICS_OUTLOOK_ALL',period_from:periodFrom,period_to:periodTo,event_ids:eventIds});app.exports=normalizeExportLog(await window.agendaCloudApi.request('getExportLog',{}));renderAudit();toast('File ICS generato')}catch(err){toast(err.message||'Errore durante la registrazione export',true)}}}
function icsEscape(s){return String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n')}
function nextDate(s){return isoDate(addDays(parseDate(s),1)).replaceAll('-','')}
function outlookSvUid(e){return `agenda-dm-sv-${String(currentUser?.admin_id||currentUser?.id||'dm').replace(/[^a-zA-Z0-9_-]/g,'')}-${String(e.event_date).replaceAll('-','')}@local`}
function downloadIcs(items){const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AGENDA DM//Fiorella Rubino//IT','CALSCALE:GREGORIAN','METHOD:PUBLISH'];for(const x of items){const e=x.event,ds=e.event_date.replaceAll('-','');lines.push('BEGIN:VEVENT',`UID:${e.event_type==='STORE_VISIT'?outlookSvUid(e):`agenda-dm-${e.id}-${ds}@local`}`,`DTSTAMP:${now}`,`LAST-MODIFIED:${now}`,`SEQUENCE:${e.event_type==='STORE_VISIT'?Math.max(0,Math.floor(new Date(e.updated_at||e.created_at||Date.now()).getTime()/1000)||0):e.event_type==='SMART_WORKING'?1:0}`,`DTSTART;VALUE=DATE:${ds}`,`DTEND;VALUE=DATE:${nextDate(e.event_date)}`,`SUMMARY:${icsEscape(x.title)}`,`X-MICROSOFT-CDO-BUSYSTATUS:${x.status}`,x.status==='FREE'?'TRANSP:TRANSPARENT':'TRANSP:OPAQUE');if(e.note)lines.push(`DESCRIPTION:${icsEscape(e.note)}`);lines.push('END:VEVENT')}lines.push('END:VCALENDAR');downloadBlob(lines.join('\r\n'),'AGENDA_DM.ics','text/calendar;charset=utf-8')}








function xmlEsc(s){return String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]))}
function colName(n){let s='';while(n>0){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return s}
function worksheetXml(rows){let out='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>';rows.forEach((row,ri)=>{out+=`<row r="${ri+1}">`;row.forEach((v,ci)=>{const ref=colName(ci+1)+(ri+1),style=ri===0?' s="1"':'';if(typeof v==='number'&&Number.isFinite(v))out+=`<c r="${ref}"${style}><v>${v}</v></c>`;else out+=`<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${xmlEsc(String(v??''))}</t></is></c>`});out+='</row>'});return out+'</sheetData></worksheet>'}
function crc32(bytes){if(!crc32.table){let t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}crc32.table=t}let c=0xFFFFFFFF;for(const b of bytes)c=crc32.table[(c^b)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function le16(n){return new Uint8Array([n&255,(n>>>8)&255])}
function le32(n){return new Uint8Array([n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255])}
function concatBytes(parts){const len=parts.reduce((a,b)=>a+b.length,0),out=new Uint8Array(len);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}
function zipStore(files){const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;for(const f of files){const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data),flags=0x0800;const local=concatBytes([le32(0x04034b50),le16(20),le16(flags),le16(0),le16(0),le16(0),le32(crc),le32(data.length),le32(data.length),le16(name.length),le16(0),name,data]);locals.push(local);const central=concatBytes([le32(0x02014b50),le16(20),le16(20),le16(flags),le16(0),le16(0),le16(0),le32(crc),le32(data.length),le32(data.length),le16(name.length),le16(0),le16(0),le16(0),le16(0),le32(0),le32(offset),name]);centrals.push(central);offset+=local.length}const cdir=concatBytes(centrals),localAll=concatBytes(locals),eocd=concatBytes([le32(0x06054b50),le16(0),le16(0),le16(files.length),le16(files.length),le32(cdir.length),le32(localAll.length),le16(0)]);return concatBytes([localAll,cdir,eocd])}
function xlsxBlob(sheets){const sheetFiles=sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:worksheetXml(s.rows)}));const contentOverrides=sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');const wbSheets=sheets.map((s,i)=>`<sheet name="${xmlEsc(s.name.slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('');const wbRels=sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('');const files=[{name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${contentOverrides}</Types>`},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},{name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheets}</sheets></workbook>`},{name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},{name:'xl/styles.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDE9E6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'},...sheetFiles];return new Blob([zipStore(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function downloadXlsx(sheets,name){const blob=xlsxBlob(sheets),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function planningArgb(hex,fallback='FFE5E7EB'){let h=String(hex||'').trim().replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');if(/^[0-9a-fA-F]{6}$/.test(h))return 'FF'+h.toUpperCase();if(/^[0-9a-fA-F]{8}$/.test(h))return h.toUpperCase();return fallback}
function planningCellXml(ref,value,style=0){const s=style?` s="${style}"`:'';if(typeof value==='number'&&Number.isFinite(value))return `<c r="${ref}"${s}><v>${value}</v></c>`;return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${xmlEsc(String(value??''))}</t></is></c>`}
function planningSheetXml(model){const rows=model.rows||{},rowNums=Object.keys(rows).map(Number).sort((a,b)=>a-b),maxRow=Math.max(1,...rowNums),maxCol=model.maxCol||1,cols=(model.widths||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${Number(w)||10}" customWidth="1"/>`).join(''),sheetData=rowNums.map(r=>{const rec=rows[r]||{},cells=Object.keys(rec).map(Number).sort((a,b)=>a-b).map(c=>planningCellXml(colName(c)+r,rec[c].v,rec[c].s||0)).join(''),ht=model.rowHeights?.[r];return `<row r="${r}"${ht?` ht="${ht}" customHeight="1"`:''}>${cells}</row>`}).join(''),merges=(model.merges||[]).map(x=>`<mergeCell ref="${x}"/>`).join(''),freeze=model.freeze||{x:0,y:0},topLeft=freeze.topLeft||colName((freeze.x||0)+1)+((freeze.y||0)+1),activePane=(freeze.x&&freeze.y)?'bottomRight':freeze.x?'topRight':freeze.y?'bottomLeft':'topLeft',autoFilter=model.autoFilter?`<autoFilter ref="${model.autoFilter}"/>`:'';return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${colName(maxCol)}${maxRow}"/><sheetViews><sheetView workbookViewId="0"><pane xSplit="${freeze.x||0}" ySplit="${freeze.y||0}" topLeftCell="${topLeft}" activePane="${activePane}" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${sheetData}</sheetData>${autoFilter}${merges?`<mergeCells count="${model.merges.length}">${merges}</mergeCells>`:''}<pageMargins left="0.25" right="0.25" top="0.35" bottom="0.35" header="0.15" footer="0.15"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`}
function planningStyles(regions){const fills=['FFFFFFFF','FFFFFFFF','FF252A2F','FFF1F3F4','FFFFF3F3','FFFFE7E7','FF5F8A72','FFE5CB68','FFBD6666','FF737B80','FFF8F9F9'];const fillByRegion={};regions.forEach(r=>{const k=String(r||'');if(fillByRegion[k]==null){fillByRegion[k]=fills.length;fills.push(planningArgb(regionColor(k)))}});const fillXml=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',...fills.slice(2).map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`)].join('');const borders='<border/><border><left style="thin"><color rgb="FFDDE1E4"/></left><right style="thin"><color rgb="FFDDE1E4"/></right><top style="thin"><color rgb="FFDDE1E4"/></top><bottom style="thin"><color rgb="FFDDE1E4"/></bottom><diagonal/></border>';const xfs=[];const add=(font,fill,border=1,align='horizontal="center" vertical="center" wrapText="1"')=>{xfs.push(`<xf numFmtId="0" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment ${align}/></xf>`);return xfs.length-1};const st={};st.default=add(0,0,0,'vertical="center"');st.title=add(2,2,0,'horizontal="left" vertical="center"');st.subtitle=add(1,3,0,'horizontal="left" vertical="center"');st.legend=add(0,0,0,'horizontal="left" vertical="center"');st.axis=add(1,3);st.struct=add(1,10);st.weekend=add(0,4);st.sunday=add(0,5);st.blank=add(0,0);st.visit=add(3,6);st.holiday=add(1,7);st.note=add(3,8);st.info=add(3,9);st.detailHead=add(3,2);st.detail=add(0,0,1,'horizontal="left" vertical="top" wrapText="1"');st.detailCenter=add(0,0);st.regionHead={};st.storeHead={};Object.keys(fillByRegion).forEach(r=>{const f=fillByRegion[r];st.regionHead[r]=add(1,f);st.storeHead[r]=add(1,f,1,'horizontal="center" vertical="center" textRotation="90" wrapText="1"')});const xml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="10"/><name val="Aptos"/></font><font><b/><sz val="10"/><color rgb="FF30383D"/><name val="Aptos"/></font><font><b/><sz val="17"/><color rgb="FFFFFFFF"/><name val="Aptos Display"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="${fills.length}">${fillXml}</fills><borders count="2">${borders}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs></styleSheet>`;return {xml,st}}
function planningSet(rows,r,c,v,s){if(!rows[r])rows[r]={};rows[r][c]={v:v??'',s:s||0}}
function planningEventIndex(events){const m=new Map();for(const e of events||[]){const k=`${e.store_id??'DM'}|${e.event_date}`;if(!m.has(k))m.set(k,[]);m.get(k).push(e)}return m}
function planningTrackCell(events,track,isInfo,styles,blankStyle){events=events||[];let arr=[];if(isInfo){if(track==='DM')arr=events.filter(e=>e.event_type==='DM_HOLIDAY'||e.event_type==='SMART_WORKING'||e.event_type==='DM_OFFICE');else if(track==='NOTE')arr=events.filter(e=>e.event_type==='NOTE');if(!arr.length)return {v:'',s:blankStyle};if(track==='DM'){const f=arr.filter(e=>e.event_type==='DM_HOLIDAY').length,o=arr.filter(e=>e.event_type==='DM_OFFICE').length,w=arr.length-f-o,lab=(c,t)=>c>1?`${t}×${c}`:c?t:'';return {v:[lab(f,'F'),lab(w,'SW'),lab(o,'SEDE')].filter(Boolean).join(' · '),s:styles.visit}}return {v:arr.length>1?`N×${arr.length}`:'N',s:styles.info}}if(track==='DM'){arr=events.filter(e=>e.event_type==='STORE_VISIT');return arr.length?{v:arr.length>1?`SV×${arr.length}`:'SV',s:styles.visit}:{v:'',s:blankStyle}}if(track==='SM'){arr=events.filter(e=>e.event_type==='SM_HOLIDAY'||e.event_type==='SM_REST'||e.event_type==='SM_TRANSFER');if(!arr.length)return {v:'',s:blankStyle};const vals=arr.map(e=>e.event_type==='SM_HOLIDAY'?'F':e.event_type==='SM_TRANSFER'?'T':'R');return {v:vals.join(' · '),s:styles.holiday}}arr=events.filter(e=>e.event_type==='NOTE');return arr.length?{v:arr.length>1?`N×${arr.length}`:'N',s:styles.note}:{v:'',s:blankStyle}}
function buildPlanningWorkbook(dates,stores,events){const regions=[...new Set(stores.map(s=>s.region||'DA ASSEGNARE'))],styleInfo=planningStyles(regions),st=styleInfo.st,idx=planningEventIndex(events),rows={},merges=[],rowHeights={},maxCol=5+stores.length,lastCol=colName(maxCol),from=isoDate(dates[0]),to=isoDate(dates.at(-1));planningSet(rows,1,1,'AGENDA DM · PLANNING',st.title);merges.push(`A1:${lastCol}1`);rowHeights[1]=28;planningSet(rows,2,1,`Periodo ${fmtDate(from)} – ${fmtDate(to)} · ${stores.length} negozi`,st.subtitle);merges.push(`A2:${lastCol}2`);rowHeights[2]=21;planningSet(rows,3,1,'LEGENDA  ·  SV Store Visit   |   F Ferie   |   R Riposo   |   T Trasferta SM   |   N Nota   ·   Weekend evidenziati in rosso chiaro',st.legend);merges.push(`A3:${lastCol}3`);rowHeights[3]=19;['MESE','SETTIMANA','GIORNO','KEY POINT','INFO VARIE'].forEach((v,i)=>{planningSet(rows,4,i+1,v,st.axis);planningSet(rows,5,i+1,'',st.axis);merges.push(`${colName(i+1)}4:${colName(i+1)}5`)});let sc=6;for(let i=0;i<stores.length;){const region=stores[i].region||'DA ASSEGNARE',start=sc+i;let j=i+1;while(j<stores.length&&(stores[j].region||'DA ASSEGNARE')===region)j++;for(let c=start;c<sc+j;c++)planningSet(rows,4,c,c===start?region:'',st.regionHead[region]);if(j-i>1)merges.push(`${colName(start)}4:${colName(sc+j-1)}4`);for(let k=i;k<j;k++)planningSet(rows,5,sc+k,`${stores[k].code||''}${stores[k].code?' · ':''}${stores[k].name}`,st.storeHead[region]);i=j}rowHeights[4]=22;rowHeights[5]=105;const monthKey=d=>`${d.getFullYear()}-${d.getMonth()}`,weekKey=d=>{const w=isoWeekInfo(d);return `${w.year}-${w.week}`};for(let di=0;di<dates.length;di++){const d=dates[di],base=6+di*3,ds=isoDate(d),isSun=d.getDay()===0,isWeekend=[0,6].includes(d.getDay()),blankStyle=isSun?st.sunday:isWeekend?st.weekend:st.blank;if(di===0||monthKey(dates[di-1])!==monthKey(d)){let end=di;while(end+1<dates.length&&monthKey(dates[end+1])===monthKey(d))end++;const er=6+end*3+2;planningSet(rows,base,1,`${MONTHS[d.getMonth()]} ${d.getFullYear()}`,st.struct);merges.push(`A${base}:A${er}`)}if(di===0||weekKey(dates[di-1])!==weekKey(d)){let end=di;while(end+1<dates.length&&weekKey(dates[end+1])===weekKey(d))end++;const er=6+end*3+2,w=isoWeekInfo(d);planningSet(rows,base,2,`W${String(w.week).padStart(2,'0')}`,st.struct);merges.push(`B${base}:B${er}`)}planningSet(rows,base,3,`${DAYS[d.getDay()]} ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`,blankStyle);merges.push(`C${base}:C${base+2}`);for(let ti=0;ti<3;ti++){const track=['DM','SM','NOTE'][ti],r=base+ti;rowHeights[r]=18;planningSet(rows,r,4,track,st.axis);const info=planningTrackCell(idx.get(`DM|${ds}`),track,true,st,blankStyle);planningSet(rows,r,5,info.v,info.s);stores.forEach((store,si)=>{const cell=planningTrackCell(idx.get(`${store.id}|${ds}`),track,false,st,blankStyle);planningSet(rows,r,6+si,cell.v,cell.s)})}}const widths=[14,11,15,11,18,...stores.map(()=>8.5)],main={rows,merges,rowHeights,widths,maxCol,freeze:{x:5,y:5,topLeft:'F6'}};const detailRows={},detailWidths=[12,14,10,18,12,28,12,22,55],detailHeaders=['Data','Mese','Settimana','Regione','Codice','Negozio','Key Point','Tipo','Nota'];detailHeaders.forEach((h,i)=>planningSet(detailRows,1,i+1,h,st.detailHead));let dr=2;const storeMap=new Map(stores.map(s=>[String(s.id),s]));(events||[]).filter(e=>e.event_date>=from&&e.event_date<=to&&(e.store_id==null||storeMap.has(String(e.store_id)))).sort((a,b)=>String(a.event_date).localeCompare(String(b.event_date))||String(a.store_id||'').localeCompare(String(b.store_id||''))).forEach(e=>{const d=parseDate(e.event_date),w=isoWeekInfo(d),store=e.store_id?storeMap.get(String(e.store_id)):null,track=e.event_type==='STORE_VISIT'?'DM':(['SM_HOLIDAY','SM_REST','SM_TRANSFER'].includes(e.event_type)?'SM':'NOTE'),vals=[e.event_date,MONTHS[d.getMonth()],`W${String(w.week).padStart(2,'0')}`,store?.region||'DM',store?.code||'',store?.name||'INFO VARIE',track,typeMeta[e.event_type]?.label||e.event_type,e.note||e.raw_text||''];vals.forEach((v,i)=>planningSet(detailRows,dr,i+1,v,i===7?(e.event_type==='STORE_VISIT'||e.event_type==='DM_HOLIDAY'?st.visit:e.event_type==='NOTE'?st.note:e.event_type==='SM_HOLIDAY'||e.event_type==='SM_REST'||e.event_type==='SM_TRANSFER'?st.holiday:st.detailCenter):st.detail));dr++});const detail={rows:detailRows,merges:[],rowHeights:{1:22},widths:detailWidths,maxCol:detailHeaders.length,freeze:{x:0,y:1,topLeft:'A2'},autoFilter:`A1:I${Math.max(1,dr-1)}`};return {styles:styleInfo.xml,sheets:[{name:'Planning',xml:planningSheetXml(main)},{name:'Dettaglio Eventi',xml:planningSheetXml(detail)}]}}
function planningXlsxBlob(dates,stores,events){const book=buildPlanningWorkbook(dates,stores,events),contentOverrides=book.sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join(''),wbSheets=book.sheets.map((s,i)=>`<sheet name="${xmlEsc(s.name.slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join(''),wbRels=book.sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join(''),files=[{name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${contentOverrides}</Types>`},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},{name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheets}</sheets></workbook>`},{name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels}<Relationship Id="rId${book.sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},{name:'xl/styles.xml',data:book.styles},...book.sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:s.xml}))];return new Blob([zipStore(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function exportPlanning(){try{const dates=calendarDates(),stores=calendarFilteredStores(),storeIds=new Set(stores.map(s=>String(s.id))),from=isoDate(dates[0]),to=isoDate(dates.at(-1)),events=app.events.filter(e=>e.event_date>=from&&e.event_date<=to&&(e.store_id==null||storeIds.has(String(e.store_id)))),blob=planningXlsxBlob(dates,stores,events),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`AGENDA_DM_Planning_${from}_${to}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('Planning Excel generato')}catch(err){console.error('Export planning Excel',err);toast('Creazione Excel non riuscita: '+(err?.message||err),true)}}
function cellExport(storeId,date){return app.events.filter(e=>e.store_id===storeId&&e.event_date===date).map(e=>{const m=typeMeta[e.event_type]||typeMeta.NOTE;return `${m.text||m.abbr}${e.note||e.raw_text?': '+(e.note||e.raw_text):''}`}).join(' | ')}
function exportReport(){const d=reportCache||reportData();if(!d)return;const r1=[['Regione','Codice','Negozio','N. Visite','% sul totale','Settimane utili','Media visite/settimana','Visite medie/mese'],...d.byStore.map(x=>[x.region,x.code,x.name,x.visits,Number(x.pct.toFixed(2)),x.weeks,Number(x.avg.toFixed(3)),Number(x.monthly.toFixed(3))])];const r2=[['Regione','N. negozi','N. visite','% sul totale','Media visite/negozio','Media visite/settimana'],...d.regs.map(x=>[x.region,x.stores,x.visits,Number(x.pct.toFixed(2)),Number(x.avgStore.toFixed(3)),Number(x.avgWeek.toFixed(3))])];const alerts=[['Regione','Codice','Negozio','GG Ultima Visita','N. Visite','Max settimane senza visita','Da','A','Ultima visita nel periodo','Segnale'],...d.byStore.slice().sort((a,b)=>(b.daysSinceLastVisit??Number.MAX_SAFE_INTEGER)-(a.daysSinceLastVisit??Number.MAX_SAFE_INTEGER)).map(x=>[x.region,x.code,x.name,x.daysSinceLastVisit==null?'Mai':x.daysSinceLastVisit,x.visits,x.maxNoVisitWeeks,x.gapFrom||'',x.gapTo||'',x.lastVisit||'',x.signal||''])];const k=[['KPI','Valore'],['Visite totali',d.total],['Negozi visitati',d.byStore.filter(x=>x.visits>0).length],['Negozi senza visite',d.byStore.filter(x=>x.visits===0).length],['Settimane utili',d.useful],['Media visite/settimana',d.useful?d.total/d.useful:0]];downloadXlsx([{name:'Executive',rows:k},{name:'Negozi',rows:r1},{name:'Regioni',rows:r2},{name:'Alert',rows:alerts}],`AGENDA_DM_Report_${d.year}_W${d.wf}-W${d.wt}.xlsx`)}
function downloadBlob(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function backup(){downloadBlob(JSON.stringify({format:'AGENDA_DM_CLOUD_SNAPSHOT',created_at:new Date().toISOString(),state:app},null,2),`AGENDA_DM_Backup_${isoDate(new Date())}.json`,'application/json;charset=utf-8')}
async function importBackup(file){toast('Il ripristino cloud da backup è disponibile solo tramite procedura amministrativa.',true)}
async function resetSeed(){toast('Il database cloud non può essere ripristinato dal browser.',true)}
async function changeOwnPassword(){showModal('Cambia password',`<form id="ownPwForm" class="stack"><label>Password corrente<input id="opOld" type="password" required></label><label>Nuova password<input id="opNew" type="password" minlength="4" required></label><div style="display:flex;justify-content:flex-end"><button class="btn primary">Aggiorna</button></div></form>`);$('#ownPwForm').onsubmit=async e=>{e.preventDefault();try{await window.agendaCloudApi.request('changeOwnPassword',{current_password:$('#opOld').value,new_password:$('#opNew').value});window.AgendaSession.clearSession();closeModal();toast('Password aggiornata. Accedi nuovamente.');await logout()}catch(err){toast(err.message,true)}}}
function newVisit(){if(calendarLocked){toast('Calendario bloccato: sblocca il lucchetto per creare visite',true);return}const stores=app.stores.filter(s=>s.active);const opts=stores.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');showModal('Nuova Store Visit',`<form id="visitForm" class="form-grid"><label>Negozio<select id="vStore">${opts}</select></label><label>Data<input id="vDate" type="date" value="${isoDate(new Date())}" required></label><label class="full">Nota<textarea id="vNote" rows="3"></textarea></label><div class="full" style="display:flex;justify-content:flex-end"><button class="btn primary">Crea Store Visit</button></div></form>`);$('#visitForm').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,clientKey=form?.dataset?.clientKey||newClientEventKey();if(form?.dataset)form.dataset.clientKey=clientKey;const date=$('#vDate').value,payload={store_id:$('#vStore').value,event_date:date,event_type:'STORE_VISIT',note:$('#vNote').value.trim(),raw_text:$('#vNote').value.trim(),date_precision:'DAY',editable_by_store:false,client_key:clientKey},temp=optimisticInsertEvent(payload);closeModal();syncAnchor(parseDate(date));renderCalendar();toast('Salvataggio…');try{const saved=await window.agendaCloudApi.request('createEvent',payload);optimisticReplaceEvent(temp.id,saved,payload);renderCalendar();toast('Store Visit creata')}catch(err){removeSavedEvent(temp.id);renderCalendar();toast(err.message,true)}}}
async function importStoresExcel(file){if(!file)return;try{const rows=await window.parseStoreWorkbook(file);const preview=await window.agendaCloudApi.request('previewStoreImport',{rows});const IMPORT_STATUS={EXISTING:'GIÀ ESISTENTE',EXISTING_MINE:'GIÀ NELLA LISTA'},body=preview.rows.map(r=>{const cls=r.status==='ERROR'?'off':r.status==='UPDATE'||r.status==='EXISTING'||r.status==='EXISTING_MINE'?'pending':'ok',pick=r.status==='EXISTING'&&!(r.errors||[]).length;return `<tr><td>${r.row}</td><td>${esc(r.name)}</td><td>${esc(r.email||'—')}</td><td>${esc(r.username)}</td><td>${esc(r.store_code||r.username||'—')}</td><td>${esc(r.region||'—')}</td><td><span class="status ${cls}">${esc(IMPORT_STATUS[r.status]||r.status)}</span>${pick?`<label class="checkbox import-link"><input type="checkbox" data-import-link="${esc(r.row)}" checked> Aggiungi alla mia lista</label>`:''}</td><td>${esc([...(r.errors||[]),...(r.warnings||[])].join(', ')||'—')}</td></tr>`}).join('');showModal('Importa negozi da Excel',`<p class="muted">Colonne richieste: <strong>Negozio, Email, ID, PW, Regione</strong>. <strong>ID viene utilizzato sia come Login sia come Codice Negozio.</strong> I negozi già presenti non vengono duplicati: i dati valorizzati nel file aggiornano i campi esistenti, compresi Login e PW. I campi vuoti rimangono invariati. Il CODICE NEGOZIO è univoco solo nel distretto DM; se il login è già utilizzato in un altro account, ne viene assegnato uno univoco, indicato in anteprima. Se un negozio con la stessa EMAIL, lo stesso NOME o lo stesso LOGIN esiste già, non viene creato un doppione: spunta «Aggiungi alla mia lista» per inserirlo fra i tuoi negozi, oppure togli la spunta per escluderlo.</p><div class="table-scroll"><table class="data-table"><thead><tr><th>Riga</th><th>Negozio</th><th>Email</th><th>ID / Login</th><th>Codice</th><th>Regione</th><th>Esito</th><th>Note</th></tr></thead><tbody>${body}</tbody></table></div><div style="display:flex;justify-content:flex-end;margin-top:14px"><button id="confirmStoreImport" class="btn primary" ${preview.validRows||preview.existingRows?'':'disabled'}>Conferma importazione (${preview.validRows+(preview.existingRows||0)})</button></div>`,true);const importLinks=()=>[...document.querySelectorAll('[data-import-link]:checked')].map(x=>Number(x.dataset.importLink));const syncImportBtn=()=>{const n=(preview.validRows||0)+importLinks().length,b=$('#confirmStoreImport');if(b){b.textContent=`Conferma importazione (${n})`;b.disabled=!n}};document.querySelectorAll('[data-import-link]').forEach(x=>x.onchange=syncImportBtn);$('#confirmStoreImport').onclick=async()=>{try{const result=await window.agendaCloudApi.request('commitStoreImport',{source_filename:file.name,rows,link_rows:importLinks()});await refreshCloudState();await ensureAdminUsers(true);closeModal();renderStoresRegions();renderUsers();populateCalendarFilters();renderCalendar();populateReportFilters();toast(`Import completato · creati/attivati ${result.createdRows||0} · aggiunti alla tua lista ${result.linkedRows||0} · aggiornati/attivati ${result.updatedRows||0} · invariati/esclusi ${result.skippedRows||0} · errori ${result.errorRows||0}`,!!result.errorRows)}catch(err){toast(err.message,true)}}}catch(err){toast(err.message,true)}}


function initHolidayControls(){
 const cur=new Date().getFullYear(),years=[cur-1,cur,cur+1,cur+2];
 const fill=(sel)=>{if(!sel)return;const prev=sel.value;sel.innerHTML=years.map(y=>`<option value="${y}">${y}</option>`).join('');sel.value=years.includes(Number(prev))?prev:String(cur)};
 fill($('#holidayYear'));fill($('#holidayReportYear'));
 const storeSel=$('#holidayStore');
 if(storeSel&&app){const prev=storeSel.value,stores=app.stores.filter(s=>s.active).slice().sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name));storeSel.innerHTML='<option value="__ALL__">TUTTI</option>'+stores.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.region)}</option>`).join('');if(prev==='__ALL__'||stores.some(s=>String(s.id)===String(prev)))storeSel.value=prev;else if(stores.length)storeSel.value=String(stores[0].id);else storeSel.value='__ALL__'}
 const conSel=$('#holidayConsolidatedStore');
 if(conSel&&app){const prev=conSel.value,stores=app.stores.filter(s=>s.active).slice().sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name));conSel.innerHTML='<option value="">Tutti i negozi</option>'+stores.map(s=>`<option value="${s.id}">${esc(s.code||'—')} · ${esc(s.name)}</option>`).join('');if(stores.some(s=>String(s.id)===String(prev)))conSel.value=prev}
 const regSel=$('#holidayReportRegion');
 if(regSel&&app){const prev=regSel.value,regs=[...new Set(app.stores.filter(s=>s.active).map(s=>s.region))].sort((a,b)=>a.localeCompare(b,'it'));regSel.innerHTML='<option value="">Tutte le regioni</option>'+regs.map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join('');if(regs.includes(prev))regSel.value=prev}
 applyHolidayReportTypeFilter();
}
function holidayCurrentStoreId(){return currentUser?.role==='STORE'?String(currentUser.store_id||''):String($('#holidayStore')?.value||'')}
function holidayPlanningAllStoresSelected(){return currentUser?.role==='ADMIN'&&holidayCurrentStoreId()==='__ALL__'}
function holidayHours(v){const n=Number(String(v??0).replace(',','.'));return Number.isFinite(n)?Math.round(n*100)/100:0}
function holidayHoursFmt(v){const n=holidayHours(v);return n.toLocaleString('it-IT',{minimumFractionDigits:Number.isInteger(n)?0:1,maximumFractionDigits:2})}
function holidayPlanCellValue(v){const s=String(v??'').trim();if(/^r$/i.test(s))return 'R';if(!s)return 0;const n=Number(s.replace(',','.'));return Number.isFinite(n)?Math.round(n*100)/100:NaN}
function holidayPlanCellHours(v){return String(v).toUpperCase()==='R'?0:holidayHours(v)}
function holidayPlanHasValue(v){return String(v).toUpperCase()==='R'||holidayPlanCellHours(v)>0}
function holidayPctClass(v){return v>=80?'good':v>=50?'warn':'low'}
function holidayYearDates(year){const out=[];for(let d=new Date(year,0,1);d.getFullYear()===year;d=addDays(d,1))out.push(new Date(d));return out}
function holidayRuns(dates,keyFn,labelFn){const out=[];let start=0;for(let i=1;i<=dates.length;i++){if(i===dates.length||keyFn(dates[i])!==keyFn(dates[start])){out.push({start,span:i-start,label:labelFn(dates[start])});start=i}}return out}
function indexHolidayPlanningCache(){
 if(!holidayPlanningCache)return;
 const map=new Map(),totals={};
 for(const p of holidayPlanningCache.plan||[]){const id=String(p.employee_id),d=String(p.plan_date||'').slice(0,10),v=holidayPlanCellValue(p.hours),h=Number.isFinite(v)?v:(String(v).toUpperCase()==='R'?'R':0);map.set(`${id}|${d}`,h);totals[id]=(totals[id]||0)+holidayPlanCellHours(h)}
 holidayPlanningCache.planMap=map;holidayPlanningCache.plannedTotals=totals;
}
function holidayMetrics(emp){
 const total=holidayHours(emp.residual_ap_hours)+holidayHours(emp.projected_ac_hours),planned=holidayPlanningCache?.plannedTotals?.[String(emp.employee_id)]||0,residual=total-planned,pct=total>0?planned/total*100:0;
 return {total,planned,residual,pct}
}

/* Registro DM · analisi puntuale delle variazioni del Planning Ferie.
   Dati esclusivamente server-side; nessun tracciamento inventato dal browser. */
let holidayPlanningAuditRequestSequence=0;
let holidayPlanningAuditState={rows:[],storeId:'',year:0,loading:false,complete:false,error:'',operationYears:[],yearIndex:0,cursor:'',visibleLimit:150};
let holidayPlanningAuditFilters={employee:'',date:'',week:'',month:'',field:''};
let holidayPlanningAuditModalState=null;
function holidayPlanningAuditIsDm(){return currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'}
function holidayPlanningAuditFormatValue(v){if(v===null||v===undefined||v==='')return '—';if(typeof v==='object')return JSON.stringify(v);return String(v)}
function holidayPlanningAuditPlanDate(e){
 const value=String(e?.plan_date||'').slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
 const date=parseDate(value);
 return Number.isFinite(date.getTime())&&isoDate(date)===value?value:'';
}
function holidayPlanningAuditActionYear(e){
 const date=new Date(e?.created_at||'');
 if(!Number.isFinite(date.getTime()))return 0;
 return Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric'}).format(date));
}
function holidayPlanningAuditInYear(e,year){
 const day=holidayPlanningAuditPlanDate(e);
 return day?Number(day.slice(0,4))===year:holidayPlanningAuditActionYear(e)===year;
}
function holidayPlanningAuditWeekKey(e){
 const day=holidayPlanningAuditPlanDate(e);if(!day)return '';
 const info=isoWeekInfo(parseDate(day));
 return info.year+'-W'+String(info.week).padStart(2,'0');
}
function holidayPlanningAuditMonthKey(e){const day=holidayPlanningAuditPlanDate(e);return day?day.slice(0,7):''}
function holidayPlanningAuditHourNumber(v){
 const text=String(v===null||v===undefined?'':v).trim().toUpperCase();
 if(!text||text==='R')return 0;
 if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(text))return null;
 const value=Number(text.replace(',','.'));return Number.isFinite(value)?value:null;
}
function holidayPlanningAuditHoursChanged(e){
 if(!holidayPlanningAuditPlanDate(e)||!['UPDATE_HOLIDAY_PLAN_CELL','DELETE_HOLIDAY_PLAN_CELL'].includes(String(e.action||'')))return 0;
 const before=holidayPlanningAuditHourNumber(e.old_value),after=holidayPlanningAuditHourNumber(e.new_value);
 return before===null||after===null?0:Math.round(Math.abs(after-before)*100)/100;
}
function holidayPlanningAuditScopeRows(){
 const year=holidayPlanningAuditState.year;
 return holidayPlanningAuditState.rows.filter(e=>holidayPlanningAuditInYear(e,year));
}
function holidayPlanningAuditFilteredRows(rows){
 const f=holidayPlanningAuditFilters,query=String(f.employee||'').toLocaleLowerCase('it-IT').trim();
 return rows.filter(e=>{
  if(query&&!String(e.employee_name||'').toLocaleLowerCase('it-IT').includes(query))return false;
  if(f.field&&String(e.field_label||'')!==f.field)return false;
  if(f.date&&holidayPlanningAuditPlanDate(e)!==f.date)return false;
  if(f.week&&holidayPlanningAuditWeekKey(e)!==f.week)return false;
  if(f.month&&holidayPlanningAuditMonthKey(e)!==String(f.month))return false;
  return true;
 });
}
function holidayPlanningAuditGroupRows(rows,period){
 const groups=new Map();
 for(const e of rows){
  const day=holidayPlanningAuditPlanDate(e);if(!day)continue;
  const key=period==='week'?holidayPlanningAuditWeekKey(e):holidayPlanningAuditMonthKey(e);
  if(!key)continue;
  if(!groups.has(key)){
   let label;
   if(period==='week'){
    const parts=key.split('-W'),monday=isoMonday(Number(parts[0]),Number(parts[1])),sunday=addDays(monday,6);
    const fmt=d=>d.toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit'});
    label='W'+parts[1]+' · '+fmt(monday)+'–'+fmt(sunday);
   }else{
    const parts=key.split('-');label=MONTHS[Number(parts[1])-1]+' '+parts[0];
   }
   groups.set(key,{key,label,count:0,hours:0});
  }
  const group=groups.get(key);group.count++;group.hours=Math.round((group.hours+holidayPlanningAuditHoursChanged(e))*100)/100;
 }
 return [...groups.values()].sort((a,b)=>a.key.localeCompare(b.key));
}
function holidayPlanningAuditTableMarkup(rows){
 const body=rows.map(e=>{
  const time=new Date(e.created_at),when=Number.isFinite(time.getTime())?time.toLocaleString('it-IT',{timeZone:'Europe/Rome'}):'—';
  const actor=String(e.actor_display_name||e.actor_username||'—'),store=String(e.store_name||e.store_code||'—');
  const details=[e.employee_name,e.plan_date,e.field_label].filter(Boolean).join(' · ')||'—';
  const difference=[e.old_value!==undefined?'Prima: '+holidayPlanningAuditFormatValue(e.old_value):'',e.new_value!==undefined?'Dopo: '+holidayPlanningAuditFormatValue(e.new_value):'',e.details||''].filter(Boolean).join(' · ')||'—';
  return '<tr><td>'+esc(when)+'</td><td>'+esc(store)+'</td><td>'+esc(actor)+'</td><td>'+esc(e.action_label||e.action||'Modifica')+'</td><td>'+esc(details)+'</td><td>'+esc(difference)+'</td></tr>';
 }).join('');
 return '<table class="data-table"><thead><tr><th>Data e ora</th><th>Negozio</th><th>Chi</th><th>Attività</th><th>Dipendente / data / campo</th><th>Variazione</th></tr></thead><tbody>'+body+'</tbody></table>';
}
function holidayPlanningAuditUpdateOptions(rows){
 for(const kind of ['week','field']){
  const el=$('#holidayPlanningAuditFilter'+(kind==='week'?'Week':'Field'));if(!el)return;
  const values=kind==='week'?[...new Set(rows.map(holidayPlanningAuditWeekKey).filter(Boolean))].sort():[...new Set(rows.map(e=>String(e.field_label||'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'it'));
  const previous=holidayPlanningAuditFilters[kind],options=['<option value="">Tutti</option>'];
  for(const value of values){
   const label=kind==='week'?'W'+value.split('-W')[1]+' · '+value.split('-W')[0]:value;
   options.push('<option value="'+esc(value)+'">'+esc(label)+'</option>');
  }
  el.innerHTML=options.join('');
  if(values.includes(previous))el.value=previous;else{holidayPlanningAuditFilters[kind]='';el.value='';}
 }
 const month=$('#holidayPlanningAuditFilterMonth');
 if(month){
  const values=[...new Set(rows.map(holidayPlanningAuditMonthKey).filter(Boolean))].sort();
  const previous=holidayPlanningAuditFilters.month;
  month.innerHTML='<option value="">Tutti</option>'+values.map(value=>'<option value="'+esc(value)+'">'+esc(MONTHS[Number(value.slice(5,7))-1]+' '+value.slice(0,4))+'</option>').join('');
  if(values.includes(previous))month.value=previous;else{holidayPlanningAuditFilters.month='';month.value='';}
 }
}
function holidayPlanningAuditRenderCharts(rows){
 const charts=[['week','#holidayPlanningAuditWeeklyChart'],['month','#holidayPlanningAuditMonthlyChart']];
 const peak=$('#holidayPlanningAuditPeaks');
 const summaries=[];
 for(const [kind,selector] of charts){
  const host=$(selector);if(!host)continue;
  const groups=holidayPlanningAuditGroupRows(rows,kind);
  if(!groups.length){host.innerHTML='<div class="empty">Nessuna modifica con data planning per questo filtro.</div>';continue;}
  const maxCount=Math.max(...groups.map(g=>g.count)),maxHours=Math.max(...groups.map(g=>g.hours));
  const peakCount=groups.find(g=>g.count===maxCount),peakHours=maxHours?groups.find(g=>g.hours===maxHours):null;
  summaries.push((kind==='week'?'WEEK':'MESE')+': più modifiche '+peakCount.label+' ('+maxCount+')'+(peakHours?' · più ore variate '+peakHours.label+' ('+holidayHoursFmt(maxHours)+' h)':''));
  host.innerHTML=groups.map(g=>{
   const countWidth=Math.max(0,Math.min(100,100*g.count/maxCount)),hourWidth=maxHours?Math.max(0,Math.min(100,100*g.hours/maxHours)):0;
   const classes=(g.count===maxCount?' audit-peak-count':'')+(maxHours>0&&g.hours===maxHours?' audit-peak-hours':'');
   return '<button type="button" class="holiday-audit-chart-row'+classes+'" data-holiday-audit-period="'+kind+'" data-holiday-audit-key="'+esc(g.key)+'" aria-label="'+esc(g.label+'; '+g.count+' modifiche; '+holidayHoursFmt(g.hours)+' ore variate. Apri registro')+'">'
    +'<span class="holiday-audit-chart-label">'+esc(g.label)+'</span>'
    +'<span class="holiday-audit-chart-bars"><span class="holiday-audit-track"><span class="holiday-audit-fill count" style="width:'+countWidth.toFixed(2)+'%"></span></span>'
    +'<span class="holiday-audit-track"><span class="holiday-audit-fill hours" style="width:'+hourWidth.toFixed(2)+'%"></span></span></span>'
    +'<span class="holiday-audit-chart-count">'+g.count+' mod.</span>'
    +'<span class="holiday-audit-chart-hours">'+holidayHoursFmt(g.hours)+' h</span></button>';
  }).join('');
  host.querySelectorAll('[data-holiday-audit-period]').forEach(button=>button.onclick=()=>openHolidayPlanningAuditPeriod(button.dataset.holidayAuditPeriod,button.dataset.holidayAuditKey));
 }
 if(peak)peak.textContent=summaries.join('   |   ');
}
function holidayPlanningAuditShowPeriodModal(){
 const active=holidayPlanningAuditModalState;if(!active)return;
 const host=$('#holidayPlanningAuditModalTable'),meta=$('#holidayPlanningAuditModalMeta'),button=$('#holidayPlanningAuditModalMore');
 if(!host||!meta||!button)return;
 const selected=active.rows.slice(0,active.visible);
 host.innerHTML=holidayPlanningAuditTableMarkup(selected);
 const hours=Math.round(active.rows.reduce((n,e)=>n+holidayPlanningAuditHoursChanged(e),0)*100)/100;
 meta.textContent='Movimenti nel periodo: '+active.rows.length+' · Ore variate: '+holidayHoursFmt(hours)+' h · Visualizzati: '+selected.length;
 button.classList.toggle('hidden',selected.length>=active.rows.length);
 button.onclick=()=>{active.visible+=100;holidayPlanningAuditShowPeriodModal()};
}
function openHolidayPlanningAuditPeriod(period,key){
 if(!holidayPlanningAuditIsDm()||!holidayPlanningAuditState.complete||!['week','month'].includes(period))return;
 const rows=holidayPlanningAuditScopeRows().filter(e=>(period==='week'?holidayPlanningAuditWeekKey(e):holidayPlanningAuditMonthKey(e))===key);
 if(!rows.length)return;
 holidayPlanningAuditModalState={rows,visible:100};
 const label=period==='week'?'WEEK '+esc(key):'MESE '+esc(key);
 showModal('Registro Planning Ferie · '+label,
  '<p class="muted">Tutti i movimenti della '+(period==='week'?'settimana':'mensilità')+' selezionata, indipendentemente dagli altri filtri della tabella.</p>'
  +'<div id="holidayPlanningAuditModalMeta" class="holiday-view-note"></div>'
  +'<div class="table-scroll holiday-audit-modal-scroll" id="holidayPlanningAuditModalTable"></div>'
  +'<div class="holiday-audit-modal-actions"><button type="button" class="btn small" id="holidayPlanningAuditModalMore">Mostra altre 100 righe</button></div>',true);
 holidayPlanningAuditShowPeriodModal();
}
function renderHolidayPlanningAudit(){
 const host=$('#holidayPlanningAuditTable'),more=$('#holidayPlanningAuditMore'),meta=$('#holidayPlanningAuditMeta'),notice=$('#holidayPlanningAuditNotice'),peaks=$('#holidayPlanningAuditPeaks');
 if(!host||!more||!meta||!notice)return;
 const state=holidayPlanningAuditState,rows=holidayPlanningAuditScopeRows();
 if(state.complete)holidayPlanningAuditUpdateOptions(rows);
 const filtered=holidayPlanningAuditFilteredRows(rows),visible=filtered.slice(0,state.visibleLimit),dated=filtered.filter(e=>holidayPlanningAuditPlanDate(e)).length;
 const hours=Math.round(filtered.reduce((n,e)=>n+holidayPlanningAuditHoursChanged(e),0)*100)/100;
 meta.textContent=filtered.length+' modifiche filtrate · '+holidayHoursFmt(hours)+' ore variate · '+visible.length+' righe visualizzate · anno planning '+state.year;
 if(state.loading){
  notice.textContent='Caricamento dello storico completo in corso: '+state.rows.length+' eventi ricevuti'+(state.operationYears[state.yearIndex]?' · anno attività '+state.operationYears[state.yearIndex]:'')+'. Grafici disponibili al completamento.';
 }else if(state.error){notice.textContent='Caricamento interrotto: dati parziali, non utilizzare queste statistiche come totali. Premi «Riprova caricamento».';}
 else if(state.complete){notice.textContent='Analisi completa dei '+state.rows.length+' movimenti disponibili dall’attivazione del registro. WEEK e MESE si riferiscono alla data del planning; '+(filtered.length-dated)+' attività senza data planning non rientrano nei grafici.';}
 else{notice.textContent='Il registro non è ancora stato caricato completamente.';}
 host.innerHTML=visible.length?holidayPlanningAuditTableMarkup(visible):'<div class="empty">'+(state.loading?'Caricamento registro attività…':'Nessun movimento corrispondente ai filtri selezionati.')+'</div>';
 const showRetry=!!state.error,showMore=filtered.length>visible.length;
 more.classList.toggle('hidden',!(showRetry||showMore));
 const btn=$('#loadMoreHolidayPlanningAudit');
 if(btn){btn.disabled=state.loading;btn.textContent=showRetry?'Riprova caricamento':'Mostra altre 150 righe';}
 if(!state.complete){if(peaks)peaks.textContent='';for(const id of ['#holidayPlanningAuditWeeklyChart','#holidayPlanningAuditMonthlyChart']){const el=$(id);if(el)el.innerHTML='<div class="empty">Report disponibile dopo il caricamento completo dello storico.</div>';}}
 else holidayPlanningAuditRenderCharts(filtered);
}
function holidayPlanningAuditResetFilters(){
 holidayPlanningAuditFilters={employee:'',date:'',week:'',month:'',field:''};
 for(const id of ['Employee','Date','Week','Month','Field']){const el=$('#holidayPlanningAuditFilter'+id);if(el)el.value='';}
 holidayPlanningAuditState.visibleLimit=150;
 renderHolidayPlanningAudit();
}
function holidayPlanningAuditFilterChanged(type,value){
 holidayPlanningAuditFilters[type]=String(value||'');
 holidayPlanningAuditState.visibleLimit=150;
 renderHolidayPlanningAudit();
}
function holidayPlanningAuditShowMore(){
 if(holidayPlanningAuditState.error){void loadHolidayPlanningAudit(false);return;}
 holidayPlanningAuditState.visibleLimit+=150;renderHolidayPlanningAudit();
}
async function loadHolidayPlanningAudit(reset=true,force=false){
 const panel=$('#holidayPlanningAuditPanel');if(!panel)return;
 if(!holidayPlanningAuditIsDm()){panel.classList.add('hidden');holidayPlanningAuditRequestSequence++;return;}
 panel.classList.remove('hidden');
 const storeId=String(holidayCurrentStoreId()||''),year=Number($('#holidayYear')?.value)||new Date().getFullYear();
 if(!storeId){holidayPlanningAuditRequestSequence++;$('#holidayPlanningAuditTable').innerHTML='<div class="empty">Seleziona un negozio.</div>';return;}
 const old=holidayPlanningAuditState,changed=storeId!==old.storeId||year!==old.year;
 if(!reset&&(old.loading||old.complete))return;
 /* Storico gia' scaricato da meno di 5 minuti per lo stesso negozio e anno, e
    nessun salvataggio nel frattempo: si riusa invece di riscaricarlo tutto. */
 const auditGen=window.agendaCloudApi?.generations?.().get('audit')||0;
 if(reset&&!force&&!changed&&old.complete&&!old.error&&old.auditGen===auditGen&&Date.now()-(old.loadedAt||0)<300000){renderHolidayPlanningAudit();return;}
 if(reset){
  if(changed){holidayPlanningAuditFilters={employee:'',date:'',week:'',month:'',field:''};for(const id of ['Employee','Date','Week','Month','Field']){const el=$('#holidayPlanningAuditFilter'+id);if(el)el.value='';}}
  const lastYear=Math.max(2026,Number(new Intl.DateTimeFormat('en-GB',{year:'numeric',timeZone:'Europe/Rome'}).format(new Date())));
  // Il backend V13 filtra per anno dell'operazione. Leggiamo tutti gli anni di attività
  // dalla prima attivazione, poi selezioniamo l'anno della data PLANNING sul client.
  const operationYears=Array.from({length:lastYear-2026+1},(_,i)=>lastYear-i);
  holidayPlanningAuditState={rows:[],storeId,year,loading:true,complete:false,error:'',operationYears,yearIndex:0,cursor:'',visibleLimit:150};
 }else{old.loading=true;old.error='';}
 const state=holidayPlanningAuditState,sequence=reset?++holidayPlanningAuditRequestSequence:holidayPlanningAuditRequestSequence;
 renderHolidayPlanningAudit();
 const ids=new Set(state.rows.map(e=>String(e.audit_id)));
 try{
  while(state.yearIndex<state.operationYears.length){
   const requestedYear=state.operationYears[state.yearIndex],cursor=state.cursor;
   const data=await window.agendaCloudApi.request('getHolidayPlanningAudit',{store_id:storeId,year:requestedYear,limit:100,cursor,__force:true,__silent:true});
   if(sequence!==holidayPlanningAuditRequestSequence||!holidayPlanningAuditIsDm()||String(holidayCurrentStoreId()||'')!==storeId||Number($('#holidayYear')?.value)!==year)return;
   if(!data||!Array.isArray(data.events))throw Error('Risposta del registro attività non valida.');
   for(const event of data.events){
    if(!event||typeof event!=='object'||String(event.actor_role||'').toUpperCase()!=='STORE')continue;
    const key=String(event.audit_id||event.request_id+'|'+event.subchange_index);
    if(!ids.has(key)){ids.add(key);state.rows.push(event);}
   }
   if(typeof data.next_cursor==='string'&&data.next_cursor){
    if(data.next_cursor===cursor)throw Error('La paginazione non avanza.');
    state.cursor=data.next_cursor;
   }else{state.cursor='';state.yearIndex++;}
   renderHolidayPlanningAudit();
  }
  state.rows.sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||String(b.audit_id||'').localeCompare(String(a.audit_id||'')));
  state.loading=false;state.complete=true;state.error='';state.loadedAt=Date.now();state.auditGen=auditGen;
  renderHolidayPlanningAudit();
 }catch(err){
  if(sequence!==holidayPlanningAuditRequestSequence)return;
  state.loading=false;state.complete=false;state.error=err.message||'Errore durante il recupero dello storico';
  renderHolidayPlanningAudit();
  console.warn('Registro Planning Ferie non disponibile:',err);
 }
}
let holidayPlanningRequestSequence=0;
async function loadHolidayPlanning(force=false){
 const requestSequence=++holidayPlanningRequestSequence;
 if(currentUser?.role==='STORE'&&(holidayPlanQueue.size||holidaySaveInFlight)){const ok=await flushHolidayPlanQueue();if(requestSequence!==holidayPlanningRequestSequence)return;if(!ok){toast('Il planning contiene modifiche non confermate. Riprova prima di ricaricare.',true);return}}
 const requestedYear=Number($('#holidayYear')?.value)||new Date().getFullYear();
 void loadHolidayPeriodYear(requestedYear,force).then(()=>{if(Number($('#holidayYear')?.value)===requestedYear&&holidayPlanningCache&&!holidayPlanningCache.all_stores&&Number(holidayPlanningCache.year)===requestedYear)renderHolidayGrid()}).catch(()=>{});
 const storeId=holidayCurrentStoreId(),year=Number($('#holidayYear')?.value)||new Date().getFullYear();
 void loadHolidayPlanningAudit(true,!!force);
 if(typeof holidayConfirmSync==='function')holidayConfirmSync(!!force);
 if(!storeId){$('#holidayEmployeeSummary').innerHTML='<div class="empty">Nessun negozio disponibile.</div>';$('#holidayPlanningGrid').innerHTML='<div class="empty">Nessun negozio disponibile.</div>';return}
 try{
  if(holidayPlanningAllStoresSelected()){
   const data=await window.agendaCloudApi.request('getHolidayReport',{year,__force:force});
   if(requestSequence!==holidayPlanningRequestSequence||holidayCurrentStoreId()!==storeId||Number($('#holidayYear')?.value)!==year)return;
   holidayPlanningCache={all_stores:true,year:data.year||year,read_only:true,kpis:data.kpis||{},stores:data.stores||[]};
   renderHolidayPlanning();
   return;
  }
  const data=await window.agendaCloudApi.request('getHolidayPlanning',{store_id:storeId,year,__force:force});
  if(requestSequence!==holidayPlanningRequestSequence||holidayCurrentStoreId()!==storeId||Number($('#holidayYear')?.value)!==year)return;
  holidayPlanningCache=data;indexHolidayPlanningCache();renderHolidayPlanning();
 }catch(err){if(requestSequence===holidayPlanningRequestSequence)toast(err.message||'Impossibile caricare il planning ferie',true)}
}
function renderHolidayPlanning(){
 if(!holidayPlanningCache)return;
 if(holidayPlanningCache.all_stores){renderHolidayPlanningAllStores();return}
 const st=holidayPlanningCache.store,readOnly=!!holidayPlanningCache.read_only,year=holidayPlanningCache.year;
 $('#holidayPlanningMeta').textContent=`${st?.name||'Negozio'} · ${year}${readOnly?' · sola visualizzazione DM':''}`;
 renderHolidaySummary();renderHolidayGrid();
}
function renderHolidayPlanningAllStores(){
 const year=holidayPlanningCache?.year||new Date().getFullYear(),rows=(holidayPlanningCache?.stores||[]).slice().sort((a,b)=>b.disposal_pct-a.disposal_pct||String(a.region||'').localeCompare(String(b.region||''),'it')||String(a.name||'').localeCompare(String(b.name||''),'it')),k=holidayPlanningCache?.kpis||{};
 $('#holidayPlanningMeta').textContent=`TUTTI I NEGOZI · ${year} · smaltimento programmato complessivo`;
 const host=$('#holidayEmployeeSummary');
 if(host){
  const body=rows.map(x=>`<tr><td>${esc(x.region||'—')}</td><td>${esc(x.code||'—')}</td><td><strong>${esc(x.name||'—')}</strong></td><td>${Number(x.employees||0)}</td><td class="metric-strong ${holidayHours(x.total_hours)<0?'metric-negative':''}">${holidayHoursFmt(x.total_hours)}</td><td class="metric-strong ${holidayHours(x.planned_hours)<0?'metric-negative':''}">${holidayHoursFmt(x.planned_hours)}</td><td class="metric-strong ${holidayHours(x.residual_hours)<0?'metric-negative':''}">${holidayHoursFmt(x.residual_hours)}</td><td><span class="holiday-pct ${holidayPctClass(Number(x.disposal_pct)||0)}">${(Number(x.disposal_pct)||0).toFixed(1)}%</span></td></tr>`).join('');
  const totalPct=Number(k.disposal_pct)||0;
  const foot=`<tr class="holiday-overview-total"><td colspan="3"><strong>TOTALE DISTRETTO</strong></td><td><strong>${Number(k.employees||0)}</strong></td><td class="metric-strong ${holidayHours(k.total_hours)<0?'metric-negative':''}"><strong>${holidayHoursFmt(k.total_hours)}</strong></td><td class="metric-strong ${holidayHours(k.planned_hours)<0?'metric-negative':''}"><strong>${holidayHoursFmt(k.planned_hours)}</strong></td><td class="metric-strong ${holidayHours(k.residual_hours)<0?'metric-negative':''}"><strong>${holidayHoursFmt(k.residual_hours)}</strong></td><td><span class="holiday-pct ${holidayPctClass(totalPct)}">${totalPct.toFixed(1)}%</span></td></tr>`;
  host.innerHTML=rows.length?`<table class="holiday-summary-table"><thead><tr><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dipendenti</th><th>Ore Totali AC+AP</th><th>Ore Programmate/Godute AC</th><th>Ore Residue AC+AP</th><th>Smaltimento Ferie</th></tr></thead><tbody>${body}${foot}</tbody></table>`:'<div class="empty">Nessun dato di planning ferie disponibile per i negozi.</div>';
 }
 const grid=$('#holidayPlanningGrid');if(grid)grid.innerHTML='<div class="empty">Vista TUTTI: seleziona un singolo negozio dal menu per consultare il planning giornaliero dei dipendenti.</div>';
}
function holidayPlanningYear(){return Number(holidayPlanningCache?.year)||Number($('#holidayYear')?.value)||new Date().getFullYear()}
function renderHolidaySummary(){
 const host=$('#holidayEmployeeSummary');if(!host||!holidayPlanningCache)return;
 const readOnly=!!holidayPlanningCache.read_only,emps=holidayPlanningCache.employees||[],year=holidayPlanningYear(),yearLabel=$('#holidaySummaryYear');
 if(yearLabel)yearLabel.textContent=holidayPlanningCache.all_stores?'':` ${year}`;
 if(!emps.length){
  // Quadro per anno: un anno nuovo parte vuoto; il negozio puo' ripartire dai nomi dell'anno prima.
  const prev=Number(holidayPlanningCache.previous_year_employees)||0,canCopy=!readOnly&&currentUser?.role==='STORE'&&prev>0;
  host.innerHTML=`<div class="empty holiday-year-empty">${readOnly?`Il negozio non ha ancora inserito dipendenti nel ${year}.`:`Quadro ferie ${year} vuoto: aggiungi i dipendenti per iniziare il planning.`}${canCopy?`<p class="muted">Lo storico del ${year-1} resta consultabile selezionando quell'anno.</p><button type="button" class="btn" id="copyHolidayEmployeesBtn">COPIA DIPENDENTI DAL ${year-1}</button>`:''}</div>`;
  const btn=$('#copyHolidayEmployeesBtn');if(btn)btn.onclick=()=>copyHolidayEmployeesFromPreviousYear(btn);
  return}
 const head=`<tr><th>Nome Dipendente</th><th>Ore Residue AP</th><th>Ore Proiettate AC</th><th>Ore Totali AC+AP</th><th>Ore Programmate e Godute AC</th><th>Ore Residue AC+AP</th><th>Smaltimento Ferie</th>${!readOnly?'<th></th>':''}</tr>`;
 const body=emps.map(emp=>{const m=holidayMetrics(emp),id=String(emp.employee_id),name=esc(emp.employee_name||'');return `<tr data-holiday-summary="${id}" ${!readOnly?`data-holiday-sort-id="${id}" draggable="true"`:''}>
  <td>${readOnly?`<strong>${name}</strong>`:`<button type="button" class="holiday-drag-handle" draggable="true" aria-label="Trascina o usa le frecce per spostare ${name}" title="Trascina per riordinare · frecce su/giù per spostare">⋮⋮</button><input class="holiday-name-input" data-holiday-emp-field="employee_name" data-employee-id="${id}" value="${name}">`}</td>
  <td class="${holidayHours(emp.residual_ap_hours)<0?'metric-negative':''}">${readOnly?`<span class="metric-strong ${holidayHours(emp.residual_ap_hours)<0?'metric-negative':''}">${holidayHoursFmt(emp.residual_ap_hours)}</span>`:`<input type="number" step="0.25" class="${holidayHours(emp.residual_ap_hours)<0?'metric-negative':''}" data-holiday-emp-field="residual_ap_hours" data-employee-id="${id}" value="${holidayHours(emp.residual_ap_hours)}">`}</td>
  <td class="${holidayHours(emp.projected_ac_hours)<0?'metric-negative':''}">${readOnly?`<span class="metric-strong ${holidayHours(emp.projected_ac_hours)<0?'metric-negative':''}">${holidayHoursFmt(emp.projected_ac_hours)}</span>`:`<input type="number" min="0" step="0.25" class="${holidayHours(emp.projected_ac_hours)<0?'metric-negative':''}" data-holiday-emp-field="projected_ac_hours" data-employee-id="${id}" value="${holidayHours(emp.projected_ac_hours)}">`}</td>
  <td class="metric-strong ${m.total<0?'metric-negative':''}">${holidayHoursFmt(m.total)}</td><td class="metric-strong ${m.planned<0?'metric-negative':''}">${holidayHoursFmt(m.planned)}</td><td class="metric-strong ${m.residual<0?'metric-negative':''}">${holidayHoursFmt(m.residual)}</td>
  <td><span class="holiday-pct ${holidayPctClass(m.pct)}">${m.pct.toFixed(1)}%</span></td>
  ${!readOnly?`<td><button class="btn danger holiday-delete" data-delete-holiday-employee="${id}" title="Elimina dipendente">Elimina</button></td>`:''}</tr>`}).join('');
 const totals=emps.reduce((sum,emp)=>{const m=holidayMetrics(emp);sum.residualAP+=holidayHours(emp.residual_ap_hours);sum.projectedAC+=holidayHours(emp.projected_ac_hours);sum.total+=m.total;sum.planned+=m.planned;sum.residual+=m.residual;return sum},{residualAP:0,projectedAC:0,total:0,planned:0,residual:0});
 const totalPct=totals.total>0?totals.planned/totals.total*100:0;
 const num=(v)=>`<td class="metric-strong ${v<0?'metric-negative':''}">${holidayHoursFmt(v)}</td>`;
 const foot=`<tr class="holiday-employees-total"><td>TOTALE</td>${num(totals.residualAP)}${num(totals.projectedAC)}${num(totals.total)}${num(totals.planned)}${num(totals.residual)}<td><span class="holiday-pct ${holidayPctClass(totalPct)}">${totalPct.toFixed(1)}%</span></td>${!readOnly?'<td></td>':''}</tr>`;
 host.innerHTML=`<table class="holiday-summary-table"><thead>${head}</thead><tbody>${body}${foot}</tbody></table>`;
 if(!readOnly){
  $$('[data-holiday-emp-field]').forEach(el=>el.onchange=()=>saveHolidayEmployeeField(el));
  $$('[data-delete-holiday-employee]').forEach(b=>b.onclick=()=>deleteHolidayEmployee(b.dataset.deleteHolidayEmployee));
  wireHolidayEmployeeDrag();
 }
}
let holidayDragSource=null;
function wireHolidayEmployeeDrag(){
 const host=$('#holidayEmployeeSummary');if(!host||host.dataset.sortWired==='1')return;host.dataset.sortWired='1';
 host.addEventListener('dragstart',e=>{const row=e.target.closest('[data-holiday-sort-id]');if(!row||currentUser?.role!=='STORE'||holidayPlanningCache?.read_only)return;holidayDragSource=row.dataset.holidaySortId;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',holidayDragSource);row.classList.add('holiday-drag-source')});
 host.addEventListener('dragover',e=>{const row=e.target.closest('[data-holiday-sort-id]');if(!holidayDragSource||!row)return;e.preventDefault();row.classList.add('holiday-drag-target')});
 host.addEventListener('dragleave',e=>{e.target.closest('[data-holiday-sort-id]')?.classList.remove('holiday-drag-target')});
 host.addEventListener('drop',e=>{const row=e.target.closest('[data-holiday-sort-id]');if(!holidayDragSource||!row)return;e.preventDefault();const from=holidayDragSource;holidayDragSource=null;host.querySelectorAll('[data-holiday-sort-id]').forEach(x=>x.classList.remove('holiday-drag-target','holiday-drag-source'));void reorderHolidayEmployees(from,row.dataset.holidaySortId)});
 host.addEventListener('dragend',()=>{holidayDragSource=null;host.querySelectorAll('[data-holiday-sort-id]').forEach(x=>x.classList.remove('holiday-drag-target','holiday-drag-source'))});
 host.addEventListener('keydown',e=>{const h=e.target.closest('.holiday-drag-handle');if(!h||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const row=h.closest('[data-holiday-sort-id]'),all=[...host.querySelectorAll('[data-holiday-sort-id]')],at=all.indexOf(row),dest=all[at+(e.key==='ArrowUp'?-1:1)];if(dest)void reorderHolidayEmployees(row.dataset.holidaySortId,dest.dataset.holidaySortId).then(()=>host.querySelector('[data-holiday-sort-id="'+row.dataset.holidaySortId+'"] .holiday-drag-handle')?.focus())});
 // Pointer drag allows touch browsers that do not dispatch HTML drag events.
 let gesture=null;
 host.addEventListener('pointerdown',e=>{const h=e.target.closest('.holiday-drag-handle');if(!h||e.pointerType==='mouse')return;gesture={id:e.pointerId,from:h.closest('[data-holiday-sort-id]')?.dataset.holidaySortId,startY:e.clientY,moved:false};h.setPointerCapture?.(e.pointerId)});
 host.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;if(Math.abs(e.clientY-gesture.startY)>7)gesture.moved=true;if(!gesture.moved)return;e.preventDefault();const row=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-holiday-sort-id]');host.querySelectorAll('[data-holiday-sort-id]').forEach(x=>x.classList.toggle('holiday-drag-target',x===row))});
 host.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;host.querySelectorAll('[data-holiday-sort-id]').forEach(x=>x.classList.remove('holiday-drag-target'));if(!g.moved)return;const row=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-holiday-sort-id]');if(row)void reorderHolidayEmployees(g.from,row.dataset.holidaySortId)});
 host.addEventListener('pointercancel',()=>{gesture=null;host.querySelectorAll('[data-holiday-sort-id]').forEach(x=>x.classList.remove('holiday-drag-target'))});
}
let holidayOrderSaving=false;
async function copyHolidayEmployeesFromPreviousYear(btn){
 if(currentUser?.role!=='STORE'||!holidayPlanningCache||holidayPlanningCache.read_only)return;
 const year=holidayPlanningYear();if(btn)btn.disabled=true;
 try{const r=await window.agendaCloudApi.request('copyHolidayEmployeesFromPreviousYear',{year});await loadHolidayPlanning(true);toast(r&&r.copied?`${r.copied} dipendenti copiati dal ${year-1}: inserisci le ore del ${year}`:'Nessun dipendente da copiare')}
 catch(err){if(btn)btn.disabled=false;toast(err.message||'Copia non riuscita',true)}
}
async function reorderHolidayEmployees(from,to){
 if(holidayOrderSaving||currentUser?.role!=='STORE'||!holidayPlanningCache||holidayPlanningCache.read_only||from===to)return;
 const emps=holidayPlanningCache.employees,prev=emps.slice(),i=emps.findIndex(x=>String(x.employee_id)===from),j=emps.findIndex(x=>String(x.employee_id)===to);
 if(i<0||j<0)return;
 emps.splice(j,0,...emps.splice(i,1));holidayOrderSaving=true;renderHolidaySummary();renderHolidayGrid();setHolidaySaveStatus('Salvo ordine…');
 try{await window.agendaCloudApi.request('saveHolidayEmployeeOrder',{year:holidayPlanningYear(),employee_ids:emps.map(x=>String(x.employee_id))});setHolidaySaveStatus('Ordine salvato','ok')}
 catch(err){holidayPlanningCache.employees=prev;renderHolidaySummary();renderHolidayGrid();setHolidaySaveStatus('Ordine non salvato','error');toast(err.message||'Errore nel salvataggio ordine',true)}
 finally{holidayOrderSaving=false}
}
async function saveHolidayEmployeeField(el){
 if(!holidayPlanningCache||holidayPlanningCache.read_only)return;
 const id=String(el.dataset.employeeId),field=el.dataset.holidayEmpField,emp=holidayPlanningCache.employees.find(x=>String(x.employee_id)===id);if(!emp)return;
 const value=field==='employee_name'?String(el.value||'').trim():(field==='residual_ap_hours'?holidayHours(el.value):Math.max(0,holidayHours(el.value)));
 if(field==='employee_name'&&!value){toast('Inserisci il nome del dipendente',true);renderHolidaySummary();return}
 const before=emp[field];emp[field]=value;renderHolidaySummary();
 try{const saved=await window.agendaCloudApi.request('updateHolidayEmployee',{employee_id:id,[field]:value,__silent:true});Object.assign(emp,saved);renderHolidaySummary();setHolidaySaveStatus('Salvato','ok')}
 catch(err){emp[field]=before;renderHolidaySummary();setHolidaySaveStatus('Errore salvataggio','error');toast(err.message,true)}
}
/* ===== r39 · PERIODI FERIE shared calendar ===== */
function holidayPeriodLabel(level){return level==='high'?'Suggerito ALTO PRESIDIO':level==='full'?'Suggerito TEAM COMPLETO':''}
function holidayPeriodLevelForDate(ds){const year=Number(String(ds).slice(0,4));return holidayPeriodYears.get(year)?.days?.[ds]||''}
function setHolidayPeriodStatus(msg,error=false){const el=$('#holidayPeriodStatus');if(el){el.textContent=msg;el.classList.toggle('error',!!error)}}
function holidayPeriodNormalizeDays(obj,year){const days={};if(obj&&typeof obj==='object'&&!Array.isArray(obj))for(const [date,level] of Object.entries(obj)){if(/^\d{4}-\d\d-\d\d$/.test(date)&&Number(date.slice(0,4))===year&&['high','full'].includes(level))days[date]=level}return days}
async function loadHolidayPeriodYear(year,force=false){
 year=Number(year);if(!Number.isInteger(year)||year<2000||year>2100)throw Error('Anno non valido');
 const cached=holidayPeriodYears.get(year);
 if(!force&&cached&&Date.now()-(cached.fetchedAt||0)<60000)return cached;
 if(holidayPeriodLoads.has(year))return holidayPeriodLoads.get(year);
 const task=(async()=>{
  const response=await window.agendaCloudApi.request('getHolidayPeriods',{year,__force:true,__silent:true});
  const entry={days:holidayPeriodNormalizeDays(response?.days||{},year),revision:response?.revision??0,fetchedAt:Date.now()};
  // Non sovrascrivere una selezione non ancora salvata dall'amministratore.
  if(!(holidayPeriodDirty&&holidayPeriodEditingYear===year))holidayPeriodYears.set(year,entry);
  return holidayPeriodYears.get(year)||entry;
 })();
 holidayPeriodLoads.set(year,task);
 try{return await task}finally{holidayPeriodLoads.delete(year)}
}
function holidayPeriodYear(){const year=Number($('#holidayPeriodYear')?.value);return Number.isInteger(year)&&year>=2000&&year<=2100?year:null}
function holidayPeriodSelectLevel(level){if(!['high','full','none'].includes(level))return;holidayPeriodLevel=level;$$('[data-holiday-period-level]').forEach(b=>{const selected=b.dataset.holidayPeriodLevel===level;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))})}
function holidayPeriodDayButtons(){return $$('#holidayPeriodCalendar [data-period-date]')}
function holidayPeriodPreview(a,b){if(!a||!b)return;const first=a<=b?a:b,last=a<=b?b:a;holidayPeriodDayButtons().forEach(el=>el.classList.toggle('period-preview',el.dataset.periodDate>=first&&el.dataset.periodDate<=last))}
function holidayPeriodClearPreview(){holidayPeriodDayButtons().forEach(el=>el.classList.remove('period-preview'))}
function holidayPeriodPaint(a,b){
 const year=holidayPeriodYear();if(!year||String(a).slice(0,4)!==String(year)||String(b).slice(0,4)!==String(year))return;
 const entry=holidayPeriodYears.get(year)||{days:{},revision:0},days={...entry.days},first=a<=b?a:b,last=a<=b?b:a;
 for(const date of holidayYearDates(year)){const d=isoDate(date);if(d<first||d>last)continue;if(holidayPeriodLevel==='none')delete days[d];else days[d]=holidayPeriodLevel}
 holidayPeriodYears.set(year,{...entry,days});holidayPeriodDirty=true;
 renderHolidayPeriodCalendar();setHolidayPeriodStatus('Modifiche da salvare · premi Salva periodi.');
}
function holidayPeriodPointerDay(e){const el=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-period-date]');return el&&$('#holidayPeriodCalendar').contains(el)?el.dataset.periodDate:null}
/* Festivita' nel calendario Periodo negozi: pop-up con il nome passando con il mouse. */
function holidayPeriodHideTip(){const tip=$('#holidayPeriodTip');if(tip)tip.classList.add('hidden')}
function holidayPeriodShowTip(e){if(e.pointerType&&e.pointerType!=='mouse')return;const el=e.target.closest?.('[data-it-holiday]');if(!el||holidayPeriodDragging){holidayPeriodHideTip();return}let tip=$('#holidayPeriodTip');if(!tip){tip=document.createElement('div');tip.id='holidayPeriodTip';tip.className='holiday-period-tip hidden';tip.setAttribute('role','tooltip');document.body.appendChild(tip)}const level=holidayPeriodLevelForDate(el.dataset.periodDate);tip.innerHTML=`<b>${esc(el.dataset.itHoliday)}</b><span>${esc((d=>d.charAt(0).toUpperCase()+d.slice(1))(new Date(el.dataset.periodDate+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'})))}${level?' · '+esc(holidayPeriodLabel(level)):''}</span>`;tip.classList.remove('hidden');const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,left=Math.max(6,Math.min(window.innerWidth-w-6,r.left+r.width/2-w/2)),top=r.top-h-8>=6?r.top-h-8:r.bottom+8;tip.style.left=`${Math.round(left)}px`;tip.style.top=`${Math.round(top)}px`}
function holidayPeriodPointerDown(e){if(!canEditHolidayPeriods()||e.button!==0)return;const el=e.target.closest('[data-period-date]');if(!el)return;e.preventDefault();holidayPeriodDragging={id:e.pointerId,start:el.dataset.periodDate,end:el.dataset.periodDate};holidayPeriodPreview(holidayPeriodDragging.start,holidayPeriodDragging.end)}
function holidayPeriodPointerMove(e){if(!holidayPeriodDragging||holidayPeriodDragging.id!==e.pointerId)return;const d=holidayPeriodPointerDay(e);if(d&&d!==holidayPeriodDragging.end){holidayPeriodDragging.end=d;holidayPeriodPreview(holidayPeriodDragging.start,d)}}
function holidayPeriodPointerUp(e){if(!holidayPeriodDragging||holidayPeriodDragging.id!==e.pointerId)return;const d=holidayPeriodPointerDay(e)||holidayPeriodDragging.end,a=holidayPeriodDragging.start;holidayPeriodDragging=null;holidayPeriodClearPreview();holidayPeriodPaint(a,d)}
function holidayPeriodPointerCancel(){holidayPeriodDragging=null;holidayPeriodClearPreview()}
function renderHolidayPeriodCalendar(){
 const year=holidayPeriodYear(),host=$('#holidayPeriodCalendar');if(!host||!year)return;
 const days=holidayPeriodYears.get(year)?.days||{},weekdays=['L','M','M','G','V','S','D'];
 host.innerHTML=MONTHS.map((month,index)=>{
  const first=new Date(year,index,1),last=new Date(year,index+1,0).getDate(),empty=(first.getDay()+6)%7;
  let cells=weekdays.map(d=>`<span class="holiday-period-weekday">${d}</span>`).join('');
  cells+='<span aria-hidden="true"></span>'.repeat(empty);
  for(let d=1;d<=last;d++){const date=isoDate(new Date(year,index,d)),level=days[date]||'',weekend=[0,6].includes(new Date(year,index,d).getDay()),festa=itHolidayName(new Date(year,index,d)),label=`${date}${festa?' · '+festa:''}${level?' · '+holidayPeriodLabel(level):''}`;cells+=`<button type="button" data-period-date="${date}" class="holiday-period-day ${level==='high'?'holiday-alert-high':level==='full'?'holiday-alert-full':''} ${weekend?'weekend':''} ${festa?'it-holiday':''}"${festa?` data-it-holiday="${esc(festa)}"`:''} aria-label="${esc(label)}"${festa?'':` title="${esc(label)}"`}>${d}</button>`}
  return `<div class="holiday-period-month"><h3>${esc(month)} ${year}</h3><div class="holiday-period-days">${cells}</div></div>`
 }).join('');
 const vals=Object.values(days),high=vals.filter(v=>v==='high').length,full=vals.filter(v=>v==='full').length;
 $('#holidayPeriodSummary').innerHTML=`<span><strong>${year}</strong></span><span>🟨 Alto presidio: <strong>${high} giorni</strong></span><span>🟥 Team completo: <strong>${full} giorni</strong></span>`;
}
async function loadHolidayPeriodsEditor(force=false){
 if(!canEditHolidayPeriods())return;
 const year=holidayPeriodYear();if(!year){setHolidayPeriodStatus('Inserisci un anno tra 2000 e 2100.',true);return}
 if(holidayPeriodDirty&&holidayPeriodEditingYear!==null&&holidayPeriodEditingYear!==year){const ok=confirm('Le modifiche non salvate andranno perse cambiando anno. Continuare?');if(!ok){$('#holidayPeriodYear').value=holidayPeriodEditingYear;return}holidayPeriodDirty=false}
 holidayPeriodEditingYear=year;
 if(!holidayPeriodYears.has(year))holidayPeriodYears.set(year,{days:{},revision:0});
 renderHolidayPeriodCalendar();setHolidayPeriodStatus(`Caricamento alert ${year}…`);
 const editor=$('#holidayPeriodCalendar');editor.style.pointerEvents='none';editor.setAttribute('aria-busy','true');
 try{await loadHolidayPeriodYear(year,force);if(holidayPeriodEditingYear===year){renderHolidayPeriodCalendar();setHolidayPeriodStatus('Seleziona un livello e trascina sui giorni. Salva per condividere gli alert con i negozi.')}}
 catch(e){setHolidayPeriodStatus('Impossibile caricare i periodi ferie condivisi. '+String(e?.message||''),true)}
 finally{editor.style.pointerEvents='';editor.removeAttribute('aria-busy')}
}
async function saveHolidayPeriodsEditor(){
 if(!canEditHolidayPeriods()||holidayPeriodSaving)return;
 const year=holidayPeriodYear();if(!year)return;
 const entry=holidayPeriodYears.get(year);if(!entry)return;
 if(!entry.fetchedAt){setHolidayPeriodStatus('Carica prima i periodi ferie condivisi per evitare sovrascritture.',true);return}
 holidayPeriodSaving=true;$('#holidayPeriodSave').disabled=true;setHolidayPeriodStatus('Salvataggio condiviso…');
 try{const saved=await window.agendaCloudApi.request('saveHolidayPeriods',{year,days:entry.days,expected_revision:entry.revision,__silent:true});
  const updated={days:holidayPeriodNormalizeDays(saved?.days||entry.days,year),revision:saved?.revision??entry.revision,fetchedAt:Date.now()};holidayPeriodYears.set(year,updated);holidayPeriodDirty=false;renderHolidayPeriodCalendar();setHolidayPeriodStatus('Periodi ferie salvati e condivisi con il distretto.');if(Number(holidayPlanningCache?.year)===year&&!holidayPlanningCache?.all_stores)renderHolidayGrid();
 }catch(e){setHolidayPeriodStatus('Periodi NON salvati. '+(e?.message||'Verificare Code.gs e riprovare.'),true)}
 finally{holidayPeriodSaving=false;$('#holidayPeriodSave').disabled=false}
}
function wireHolidayPeriodsEditor(){
 const host=$('#holidayPeriodCalendar');if(!host)return;
 $('#holidayPeriodYear').value=String(new Date().getFullYear());
 $('#holidayPeriodYear').onchange=()=>loadHolidayPeriodsEditor();
 $('#holidayPeriodPrevYear').onclick=()=>{const y=holidayPeriodYear();if(y&&y>2000){$('#holidayPeriodYear').value=y-1;loadHolidayPeriodsEditor()}};
 $('#holidayPeriodNextYear').onclick=()=>{const y=holidayPeriodYear();if(y&&y<2100){$('#holidayPeriodYear').value=y+1;loadHolidayPeriodsEditor()}};
 $('#holidayPeriodReload').onclick=()=>{if(holidayPeriodDirty&&!confirm('Scartare le modifiche non salvate?'))return;holidayPeriodDirty=false;loadHolidayPeriodsEditor(true)};
 $('#holidayPeriodSave').onclick=saveHolidayPeriodsEditor;
 wireWeeklyRevenueImport();
 $$('[data-holiday-period-level]').forEach(b=>b.onclick=()=>holidayPeriodSelectLevel(b.dataset.holidayPeriodLevel));
 host.addEventListener('pointerover',holidayPeriodShowTip);host.addEventListener('pointerleave',holidayPeriodHideTip);host.addEventListener('pointerdown',holidayPeriodHideTip);window.addEventListener('scroll',holidayPeriodHideTip,true);
 host.addEventListener('pointerdown',holidayPeriodPointerDown);document.addEventListener('pointermove',holidayPeriodPointerMove);document.addEventListener('pointerup',holidayPeriodPointerUp);document.addEventListener('pointercancel',holidayPeriodPointerCancel);
 host.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-period-date]')){e.preventDefault();holidayPeriodPaint(e.target.dataset.periodDate,e.target.dataset.periodDate)}});
}
/* Planning giornalieri (Planning Ferie, Ferie DM): all'apertura si parte dal
   primo giorno del mese corrente invece che da gennaio. Solo la prima volta per
   negozio/anno, cosi' non si salta mentre si inseriscono le ore. */
function scrollPlanningToCurrentMonth(host,key){
 if(!host||host.dataset.monthScrollKey===key)return;
 const today=host.querySelector('th.day-head.today');if(!today)return;
 host.dataset.monthScrollKey=key;
 const go=()=>{const heads=[...host.querySelectorAll('th.day-head')],i=heads.indexOf(today),first=heads[Math.max(0,i-(new Date().getDate()-1))]||today,stick=host.querySelector('.holiday-employee-head,.holiday-employee-cell')?.offsetWidth||0;host.scrollLeft=Math.max(0,host.scrollLeft+first.getBoundingClientRect().left-host.getBoundingClientRect().left-stick)};
 requestAnimationFrame(go);
}
function renderHolidayGrid(){
 const host=$('#holidayPlanningGrid');if(!host||!holidayPlanningCache)return;
 const emps=holidayPlanningCache.employees||[],readOnly=!!holidayPlanningCache.read_only,year=holidayPlanningCache.year;
 if(!emps.length){host.innerHTML='<div class="empty">Aggiungi almeno un dipendente per visualizzare il calendario ferie.</div>';return}
 const dates=holidayYearDates(year),months=holidayRuns(dates,d=>`${d.getFullYear()}-${d.getMonth()}`,d=>MONTHS[d.getMonth()]),weeks=holidayRuns(dates,d=>{const w=commercialWeekInfo(d);return `${w.year}-${w.week}`},d=>{const w=commercialWeekInfo(d);return `W${String(w.week).padStart(2,'0')}`}),today=isoDate(new Date());
 let h=`<table class="holiday-plan-table${weeklyRevenueHasData(holidayPlanningCache.weekly_revenue)?' with-revenue':''}"><thead><tr><th class="holiday-employee-head" rowspan="3">Dipendente</th>`;
 h+=months.map(x=>`<th class="month-head" colspan="${x.span}">${esc(x.label)}</th>`).join('')+'</tr><tr>';
 const rev=holidayPlanningCache.weekly_revenue,hasRev=weeklyRevenueHasData(rev);
 h+=weeks.map(x=>{const w=commercialWeekInfo(dates[x.start]),cell=hasRev?weeklyRevenueCell(rev,w.year,w.week,x.span):null;return `<th class="week-head${cell?' has-revenue':''}" colspan="${x.span}"${cell?` title="${esc(cell.title)}"`:''}>${esc(x.label)}${cell?cell.html:''}</th>`}).join('')+'</tr><tr>';
 h+=dates.map(d=>{const ds=isoDate(d),weekend=[0,6].includes(d.getDay()),sun=d.getDay()===0,level=holidayPeriodLevelForDate(ds);return `<th class="day-head ${level==='high'?'holiday-alert-high':level==='full'?'holiday-alert-full':''} ${weekend?'weekend':''} ${sun?'sunday':''} ${ds===today?'today':''}" title="${esc(fmtDate(ds))}${level?' · '+holidayPeriodLabel(level):''}">${DAYS[d.getDay()]}<br><strong>${d.getDate()}</strong></th>`}).join('')+'</tr></thead><tbody>';
 for(const [ri,emp] of emps.entries()){const id=String(emp.employee_id);h+=`<tr><td class="holiday-employee-cell" title="${esc(emp.employee_name)}">${esc(emp.employee_name)}</td>`;for(const [ci,d] of dates.entries()){const ds=isoDate(d),key=`${id}|${ds}`,val=holidayPlanningCache.planMap?.get(key)||0,display=String(val).toUpperCase()==='R'?'R':(holidayPlanCellHours(val)>0?holidayHoursFmt(val):''),weekend=[0,6].includes(d.getDay()),sun=d.getDay()===0,alertLevel=holidayPeriodLevelForDate(ds);h+=`<td class="${weekend?'weekend':''} ${sun?'sunday':''} ${holidayPlanHasValue(val)?'has-hours':''} ${alertLevel==='high'?'holiday-alert-high':alertLevel==='full'?'holiday-alert-full':''}" data-holiday-cell="${key}">${readOnly?(display?`<span class="hours-value">${display}</span>`:''):`<input class="holiday-hours-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${display}" data-holiday-hours data-employee-id="${id}" data-date="${ds}" data-row="${ri}" data-col="${ci}" aria-label="${esc(emp.employee_name)} ${ds}">`}</td>`}h+='</tr>'}
 h+='</tbody></table>';host.innerHTML=h;scrollPlanningToCurrentMonth(host,String(holidayCurrentStoreId()||'')+'|'+year);
 if(!readOnly)$$('[data-holiday-hours]').forEach(inp=>{inp.oninput=()=>updateHolidayPlanCell(inp,false);inp.onblur=()=>updateHolidayPlanCell(inp,true);inp.onkeydown=e=>holidayPlanKeydown(e,inp)});
}
/* FATTURATO SETTIMANALE NEL PLANNING FERIE
   Il planning dell'anno N si prepara guardando gli anni chiusi: sotto ogni
   settimana compaiono il fatturato AP (anno N-1) e lo scostamento dall'APP
   (anno N-2), in euro e in percentuale. Planning 2027: AP 2026, APP 2025.
   Le settimane sono quelle commerciali Miroglio (commercialWeekInfo): la W01
   contiene il 1 gennaio. La W53 di un anno e' la stessa settimana della W01
   dell'anno dopo: se il file ne riporta una sola, vale per entrambe. */
function weeklyRevenueHasData(rev){return !!rev&&Object.values(rev.years||{}).some(y=>Object.keys(y?.weeks||{}).length)}
function weeklyRevenueRaw(rev,year,week){const v=rev?.years?.[String(year)]?.weeks?.[String(week)];const n=Number(v);return v===undefined||v===null||v===''||!Number.isFinite(n)?null:n}
function weeklyRevenueSource(rev,year,week){year=Number(year);week=Number(week);let v=weeklyRevenueRaw(rev,year,week);if(v!==null)return {year,week,value:v};
 if(week===53&&(v=weeklyRevenueRaw(rev,year+1,1))!==null)return {year:year+1,week:1,value:v};
 if(week===1&&(v=weeklyRevenueRaw(rev,year-1,53))!==null)return {year:year-1,week:53,value:v};
 return {year,week,value:null}}
function weeklyRevenueValue(rev,year,week){return weeklyRevenueSource(rev,year,week).value}
function weeklyRevenueEuro(v,compact=false){if(compact&&Math.abs(v)>=1000)return (v/1000).toLocaleString('it-IT',{maximumFractionDigits:1})+'k €';return Math.round(v).toLocaleString('it-IT')+' €'}
function weeklyRevenueDelta(ac,ap){if(ac===null||ap===null)return null;return {eur:ac-ap,pct:ap!==0?(ac-ap)/Math.abs(ap)*100:null}}
function weeklyRevenueCell(rev,year,week,span){
 const apY=year-1,appY=year-2,apS=weeklyRevenueSource(rev,apY,week),appS=weeklyRevenueSource(rev,appY,week),ap=apS.value,app=appS.value;
 if(ap===null&&app===null)return null;
 const same=s=>s.value!==null&&(s.year!==Number(year)-1&&s.year!==Number(year)-2||s.week!==Number(week))?` (= W${String(s.week).padStart(2,'0')} ${s.year})`:'';
 const d=weeklyRevenueDelta(ap,app),partial=ap!==null&&Number(rev?.years?.[String(apS.year)]?.partial_week)===Number(apS.week),compact=span<5,sign=v=>v>0?'+':v<0?'−':'',cls=v=>v>0?'pos':v<0?'neg':'';
 const pct=d&&d.pct!==null?`${sign(d.pct)}${Math.abs(d.pct).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})}%`:'';
 const eur=d?`${sign(d.eur)}${weeklyRevenueEuro(Math.abs(d.eur),compact)}`:'';
 const title=`W${String(week).padStart(2,'0')} · Fatturato AP ${apY} ${ap===null?'n.d.':weeklyRevenueEuro(ap)+same(apS)} · APP ${appY} ${app===null?'n.d.':weeklyRevenueEuro(app)+same(appS)}${d?` · Delta AP vs APP ${eur}${pct?' ('+pct+')':''}`:''}${partial?` · settimana ${apS.year} parziale`:''}`;
 const html=`<span class="week-rev"><span class="week-rev-ac">${ap===null?'AP n.d.':'AP '+weeklyRevenueEuro(ap,compact)}${partial?'<i class="week-rev-partial">parz.</i>':''}</span><span class="week-rev-app">${app===null?'APP n.d.':'APP '+weeklyRevenueEuro(app,compact)}</span><span class="week-rev-delta ${d?cls(d.eur):''}">${d?(compact?(pct||eur):`${eur}${pct?` · ${pct}`:''}`):'Δ n.d.'}</span></span>`;
 return {html,title,ap,app,delta:d,partial};
}
/* Lettura del file: formato lungo (Anno, Codice CICS, Settimana, Fatturato)
   se presente, altrimenti i fogli per settimana (W01...W53) con l'anno nel
   nome del foglio o nel titolo. La settimana parziale si legge dal titolo. */
function weeklyRevenueParseWorkbook(wb){
 const H=normalizeHolidayImportHeader,num=v=>{if(typeof v==='number')return v;const t=String(v??'').trim().replace(/\s|€/g,'');if(!t)return null;const n=Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t);return Number.isFinite(n)?n:null};
 const code=v=>String(v??'').trim().replace(/\.0+$/,''),agg=new Map(),partial={},yearOfText=t=>{const m=String(t||'').match(/\b(20\d\d)\b/);return m?Number(m[1]):null};
 const put=(c,y,w,v)=>{if(!c||!y||!(w>=1&&w<=53)||v===null)return;const k=c+'|'+y,r=agg.get(k)||{code:c,year:y,weeks:{}};r.weeks[w]=Math.round(((r.weeks[w]||0)+v)*100)/100;agg.set(k,r)};
 const sheets=wb.SheetNames.map(n=>({name:n,rows:XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:null,raw:true})}));
 for(const sh of sheets){const t=String(sh.rows?.[0]?.[0]??'');const m=t.match(/W(\d{1,2})\s*PARZIALE/i),y=yearOfText(sh.name)||yearOfText(t);if(m&&y)partial[y]=Number(m[1])}
 let format='',noYear=false;
 for(const sh of sheets){const hi=sh.rows.slice(0,6).findIndex(r=>{const h=(r||[]).map(H);return h.includes('ANNO')&&h.some(x=>x.startsWith('CODICE'))&&h.includes('SETTIMANA')});if(hi<0)continue;
  const h=sh.rows[hi].map(H),iy=h.indexOf('ANNO'),ic=h.findIndex(x=>x.startsWith('CODICE')),iw=h.indexOf('SETTIMANA'),iv=h.findIndex(x=>x.startsWith('FATTURATO'));if(iv<0)continue;
  format='lungo';for(const r of sh.rows.slice(hi+1))put(code(r?.[ic]),Number(r?.[iy]),Number(r?.[iw]),num(r?.[iv]));break}
 if(!format)for(const sh of sheets){const hi=sh.rows.slice(0,6).findIndex(r=>(r||[]).map(H).some(x=>x.startsWith('CODICE'))&&(r||[]).some(x=>/^W\d{1,2}$/i.test(String(x??'').trim())));if(hi<0)continue;
  const head=sh.rows[hi],ic=head.map(H).findIndex(x=>x.startsWith('CODICE')),y=yearOfText(sh.name)||yearOfText(sh.rows?.[0]?.[0]);if(!y)noYear=true;format='settimane';
  const cols=head.map((x,i)=>{const m=String(x??'').trim().match(/^W(\d{1,2})$/i);return m?[i,Number(m[1])]:null}).filter(Boolean);
  for(const r of sh.rows.slice(hi+1))for(const [i,w] of cols)put(code(r?.[ic]),y||'?',w,num(r?.[i]))}
 const rows=[...agg.values()],years=[...new Set(rows.map(r=>r.year).filter(y=>y!=='?'))].sort((a,b)=>b-a);
 return {rows,years,partial,format,noYear,stores:new Set(rows.map(r=>r.code)).size};
}
let weeklyRevenueImportState=null;
function wireWeeklyRevenueImport(){
 const btn=$('#importWeeklyRevenueBtn'),inp=$('#importWeeklyRevenueFile');if(!btn||!inp)return;
 btn.onclick=()=>{inp.value='';inp.click()};
 inp.onchange=async()=>{const f=inp.files?.[0];if(!f)return;btn.disabled=true;
  try{await ensureXlsx();const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:false}),parsed=weeklyRevenueParseWorkbook(wb);
   if(!parsed.rows.length){toast('Nel file non ho trovato fatturati settimanali per negozio.',true);return}
   if(parsed.noYear||!parsed.years.length){toast('Il file non indica l’anno delle settimane: serve il foglio in formato lungo (colonna Anno) o l’anno nel nome dei fogli.',true);return}
   weeklyRevenueImportState={...parsed,filename:f.name};openWeeklyRevenueImportModal()}
  catch(err){console.error('Import fatturato',err);toast('File non leggibile: '+(err?.message||err),true)}
  finally{btn.disabled=false}};
}
function openWeeklyRevenueImportModal(){
 const st=weeklyRevenueImportState,ys=st.years.slice().sort((a,b)=>a-b),esempi=ys.map(y=>y+1).filter(y=>ys.includes(y-1)).slice(-2).reverse();
 showModal('Importa fatturato settimanale',`<div class="weekly-rev-import">
  <p><strong>${esc(st.filename)}</strong> · ${st.stores} negozi · anni nel file: ${st.years.join(', ')}</p>
  <p class="weekly-rev-note">Ogni anno viene associato da solo al planning ferie: nel planning di un anno si vedono il fatturato AP (anno precedente) e lo scostamento dall’APP (due anni prima).</p>
  ${esempi.length?`<ul class="weekly-rev-map">${esempi.map(y=>`<li>Planning <strong>${y}</strong> → AP ${y-1}${ys.includes(y-2)?` · APP ${y-2}`:' · APP non presente nel file'}</li>`).join('')}</ul>`:''}
  ${Object.keys(st.partial).length?`<p class="weekly-rev-note">${Object.entries(st.partial).map(([y,w])=>`W${String(w).padStart(2,'0')} ${y} parziale`).join(' · ')}.</p>`:''}
  <p class="weekly-rev-note">${isSuperAdmin()?'Vengono importati solo i negozi presenti in anagrafica.':'Vengono importati solo i tuoi negozi: gli altri presenti nel file vengono ignorati.'} Ogni anno del file sostituisce quello già caricato per gli stessi negozi.</p>
  <div class="weekly-rev-actions"><button type="button" class="btn" id="weeklyRevenueCancel">Annulla</button><button type="button" class="btn primary" id="weeklyRevenueConfirm">Importa fatturato</button></div></div>`);
 $('#weeklyRevenueCancel').onclick=()=>closeModal();
 $('#weeklyRevenueConfirm').onclick=()=>commitWeeklyRevenueImport();
}
/* L'esito resta nella maschera finche non la si chiude: il solo avviso a
   tempo spariva insieme alla schermata di attesa e non veniva notato. */
function weeklyRevenueResultHtml(out){
 const anni=Object.keys(out.years||{}).sort(),manca=out.missing_stores||[];
 return `<div class="weekly-rev-result ok" role="status"><strong>✓ Fatturato importato</strong>
  <p>${out.stores} negozi aggiornati${out.active_stores?` su ${out.active_stores} attivi in anagrafica`:''} · anni ${anni.join(', ')||'—'}</p>
  ${anni.length?`<ul class="weekly-rev-map">${anni.map(Number).filter(y=>anni.includes(String(y))).map(y=>y+1).reverse().map(y=>`<li>Planning <strong>${y}</strong> → AP ${y-1}${anni.includes(String(y-2))?` · APP ${y-2}`:' · APP non caricato'}</li>`).join('')}</ul>`:''}
  ${manca.length?`<div class="weekly-rev-missing"><strong>${manca.length} negozi senza fatturato nel file</strong> (codice negozio non presente nel file o mancante in anagrafica): ${manca.map(x=>`${esc(x.name)}${x.code?' ('+esc(x.code)+')':' (senza codice)'}`).join(', ')}.</div>`:'<p>Tutti i negozi attivi hanno il fatturato.</p>'}
  ${out.unknown_codes?`<p class="weekly-rev-note">${out.unknown_codes} codici del file non corrispondono a negozi in anagrafica e sono stati ignorati (negozi di altri distretti).</p>`:''}</div>`;
}
async function commitWeeklyRevenueImport(){
 const st=weeklyRevenueImportState;if(!st)return;const btn=$('#weeklyRevenueConfirm'),box=document.querySelector('.weekly-rev-import');if(btn){btn.disabled=true;btn.textContent='Importazione…'}
 const rows=st.rows.filter(r=>Number.isInteger(r.year));
 try{const out=await window.agendaCloudApi.request('importStoreWeeklyRevenue',{rows,filename:st.filename,partial:st.partial});
  weeklyRevenueImportState=null;
  if(box){box.innerHTML=weeklyRevenueResultHtml(out)+'<div class="weekly-rev-actions"><button type="button" class="btn primary" id="weeklyRevenueClose">Chiudi</button></div>';$('#weeklyRevenueClose').onclick=()=>closeModal()}
  toast(`Fatturato importato: ${out.stores} negozi · anni ${Object.keys(out.years||{}).sort().join(', ')}`);
  if(holidayPlanningCache&&!holidayPlanningCache.all_stores)void loadHolidayPlanning(true);}
 catch(err){if(btn){btn.disabled=false;btn.textContent='Importa fatturato'}
  const msg='Import non riuscito: '+(err?.message||err);if(box&&!box.querySelector('.weekly-rev-result'))box.insertAdjacentHTML('afterbegin',`<div class="weekly-rev-result error" role="alert"><strong>${esc(msg)}</strong></div>`);else{const e=box?.querySelector('.weekly-rev-result');if(e)e.innerHTML=`<strong>${esc(msg)}</strong>`}
  toast(msg,true)}
}
function setHolidaySaveStatus(text,cls=''){const el=$('#holidaySaveStatus');if(el){el.textContent=text;el.className='holiday-saving '+cls}const retry=$('#retryHolidaySaveBtn');if(retry){retry.classList.toggle('hidden',!(holidaySaveRetryRequired&&holidayPlanQueue.size&&currentUser?.role==='STORE'));retry.disabled=!!holidaySaveInFlight}}
function holidayPlanKeydown(e,inp){const move={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(!move)return;e.preventDefault();updateHolidayPlanCell(inp,true);const r=Number(inp.dataset.row),c=Number(inp.dataset.col),next=$(`[data-holiday-hours][data-row="${r+move[0]}"][data-col="${c+move[1]}"]`);if(next){next.focus();next.select()}}
function updateHolidayPlanCell(inp,normalize=false){
 if(!holidayPlanningCache||holidayPlanningCache.read_only)return;
 const id=String(inp.dataset.employeeId),date=inp.dataset.date,key=`${id}|${date}`,raw=String(inp.value||'').trim(),parsed=holidayPlanCellValue(raw);
 if(Number.isNaN(parsed)||(!String(parsed).toUpperCase().includes('R')&&(parsed<0||parsed>24))){inp.classList.add('input-invalid');setHolidaySaveStatus('Valore non valido','error');return}
 inp.classList.remove('input-invalid');const next=String(parsed).toUpperCase()==='R'?'R':parsed,prev=holidayPlanningCache.planMap.get(key)||0,prevHours=holidayPlanCellHours(prev),nextHours=holidayPlanCellHours(next);
 if(normalize)inp.value=next==='R'?'R':(nextHours>0?holidayHoursFmt(nextHours):'');holidayPlanningCache.planMap.set(key,next);holidayPlanningCache.plannedTotals[id]=(holidayPlanningCache.plannedTotals[id]||0)-prevHours+nextHours;
 inp.closest('td')?.classList.toggle('has-hours',holidayPlanHasValue(next));holidayPlanQueue.set(key,{employee_id:id,plan_date:date,value:next==='R'?'R':nextHours});renderHolidaySummary();setHolidaySaveStatus('Salvataggio…');
 clearTimeout(holidayPlanTimer);if(holidaySaveRetryRequired){setHolidaySaveStatus('Modifiche non salvate · Riprova','error');holidayPlanTimer=null}else holidayPlanTimer=setTimeout(flushHolidayPlanQueue,280);
}
let holidaySaveInFlight=null,holidaySaveRetryRequired=false;
async function flushHolidayPlanQueue(forceRetry=false){
 if(currentUser?.role!=='STORE')return false;
 if(holidaySaveInFlight)return holidaySaveInFlight;
 if(!holidayPlanQueue.size)return true;
 if(holidaySaveRetryRequired&&!forceRetry){setHolidaySaveStatus('Modifiche non salvate · Riprova','error');return false}
 holidaySaveRetryRequired=false;
 clearTimeout(holidayPlanTimer);holidayPlanTimer=null;
 const scope=String(currentUser.store_id||''),token=String(window.AgendaSession?.getToken?.()||''),isCurrent=()=>currentUser?.role==='STORE'&&String(currentUser.store_id||'')===scope&&String(window.AgendaSession?.getToken?.()||'')===token;
 const activeSave=(async()=>{
  while(holidayPlanQueue.size&&isCurrent()){
   const batch=[...holidayPlanQueue.values()];holidayPlanQueue.clear();setHolidaySaveStatus('Salvataggio in corso…');
   try{const saved=await window.agendaCloudApi.request('saveHolidayPlanBatch',{entries:batch,__silent:true});if(!saved||Number(saved.saved)!==batch.length)throw new Error('Il server non ha confermato tutte le celle del planning. Verifica i dati prima di riprovare.')}
   catch(err){
    if(isCurrent())for(const x of batch){const key=`${x.employee_id}|${x.plan_date}`;if(!holidayPlanQueue.has(key))holidayPlanQueue.set(key,x)}
    if(isCurrent()){holidaySaveRetryRequired=true;setHolidaySaveStatus('Non salvato · Riprova','error');toast(err.message||'Salvataggio ferie non confermato. Verifica prima di riprovare.',true)}
    return false;
   }
  }
  if(isCurrent()&&!holidayPlanQueue.size){setHolidaySaveStatus('Salvato','ok');return true}
  return false;
 })();
 holidaySaveInFlight=activeSave;
 try{return await activeSave}finally{if(holidaySaveInFlight===activeSave)holidaySaveInFlight=null;if(isCurrent())setHolidaySaveStatus(holidaySaveRetryRequired?'Non salvato · Riprova':holidayPlanQueue.size?'Salvataggio in corso…':'Salvato',holidaySaveRetryRequired?'error':holidayPlanQueue.size?'':'ok')}
}
function addHolidayEmployee(){
 if(currentUser?.role!=='STORE')return;
 showModal(`Aggiungi dipendente · ${holidayPlanningYear()}`,`<form id="holidayEmployeeForm" class="form-grid"><label class="full">Nome Dipendente<input id="heName" required></label><label>Ore Residue AP<input id="heResidual" type="number" step="0.25" value="0"></label><label>Ore Proiettate AC<input id="heProjected" type="number" min="0" step="0.25" value="0"></label><div class="full" style="display:flex;justify-content:flex-end"><button class="btn primary">Aggiungi</button></div></form>`);
 $('#holidayEmployeeForm').onsubmit=async e=>{e.preventDefault();try{await window.agendaCloudApi.request('createHolidayEmployee',{year:holidayPlanningYear(),employee_name:$('#heName').value.trim(),residual_ap_hours:holidayHours($('#heResidual').value),projected_ac_hours:holidayHours($('#heProjected').value)});closeModal();await loadHolidayPlanning();toast('Dipendente aggiunto')}catch(err){toast(err.message,true)}}
}
async function deleteHolidayEmployee(id){
 const emp=holidayPlanningCache?.employees?.find(x=>String(x.employee_id)===String(id));if(!emp)return;
 if(!confirm(`Eliminare ${emp.employee_name}? Verranno persi tutti i dati del dipendente, comprese tutte le ore inserite nel planning ferie. L'operazione non è reversibile.`))return;
 try{await window.agendaCloudApi.request('deleteHolidayEmployee',{employee_id:id});await loadHolidayPlanning(true);toast('Dipendente eliminato')}catch(err){toast(err.message,true)}
}
function applyHolidayReportTypeFilter(){
 const type=$('#holidayReportType')?.value||'PLANNING',planning=$('#holidayReportPlanningSection'),consolidated=$('#holidayReportConsolidatedSection'),yearLabel=$('#holidayReportYear')?.closest('label');
 if(planning)planning.classList.toggle('hidden',type!=='PLANNING');
 if(consolidated)consolidated.classList.toggle('hidden',type!=='CONSOLIDATED');
 if(yearLabel)yearLabel.classList.toggle('hidden',type==='CONSOLIDATED');
 const period=$('#holidayConsolidatedReportPeriod');if(period)period.classList.toggle('hidden',type!=='CONSOLIDATED');
}
async function loadHolidayReport(force=false){
 if(currentUser?.role!=='ADMIN')return;
 const year=Number($('#holidayReportYear')?.value)||new Date().getFullYear(),type=$('#holidayReportType')?.value||'PLANNING';
 try{
  if(type==='CONSOLIDATED'){holidayConsolidatedReportCache=await window.agendaCloudApi.request('getHolidayConsolidatedReport',{__force:force});renderHolidayConsolidatedReport()}
  else{holidayReportCache=await window.agendaCloudApi.request('getHolidayReport',{year,__force:force});renderHolidayReport()}
  applyHolidayReportTypeFilter();
 }catch(err){toast(err.message||'Impossibile caricare il report ferie',true)}
}
function renderHolidayReport(){
 const d=holidayReportCache;if(!d)return;const region=$('#holidayReportRegion')?.value||'',stores=(d.stores||[]).filter(x=>!region||x.region===region),regions=(d.regions||[]).filter(x=>!region||x.region===region);
 const total=stores.reduce((n,x)=>n+holidayHours(x.total_hours),0),planned=stores.reduce((n,x)=>n+holidayHours(x.planned_hours),0),residual=total-planned,pct=total>0?planned/total*100:0,emps=stores.reduce((n,x)=>n+Number(x.employees||0),0);
 $('#holidayReportKpis').innerHTML=[['Dipendenti',emps],['Ore Totali AC+AP',holidayHoursFmt(total)],['Ore Programmate/Godute',holidayHoursFmt(planned)],['Ore Residue',holidayHoursFmt(residual)],['Smaltimento',pct.toFixed(1)+'%']].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');
 const ranked=stores.slice().sort((a,b)=>b.disposal_pct-a.disposal_pct||a.name.localeCompare(b.name,'it'));
 $('#holidayStoreRanking').innerHTML=ranked.length?ranked.map((x,i)=>`<div class="holiday-rank-row"><span class="holiday-rank-pos">${i+1}</span><span title="${esc(x.name)}">${esc(x.name)}</span><div class="holiday-rank-track"><div class="holiday-rank-fill" style="width:${Math.min(100,Math.max(0,x.disposal_pct))}%;background:${esc(regionColor(x.region))}"></div></div><span class="holiday-rank-value">${x.disposal_pct.toFixed(1)}%</span></div>`).join(''):'<div class="empty">Nessun dato ferie disponibile.</div>';
 $('#holidayRegionRanking').innerHTML=regions.length?regions.slice().sort((a,b)=>b.disposal_pct-a.disposal_pct).map((x,i)=>`<div class="holiday-rank-row"><span class="holiday-rank-pos">${i+1}</span><span>${esc(x.region)}</span><div class="holiday-rank-track"><div class="holiday-rank-fill" style="width:${Math.min(100,Math.max(0,x.disposal_pct))}%;background:${esc(regionColor(x.region))}"></div></div><span class="holiday-rank-value">${x.disposal_pct.toFixed(1)}%</span></div>`).join(''):'<div class="empty">Nessun dato regionale.</div>';
 let months;if(region){const rm=d.months_by_region?.[region]||{};months=Array.from({length:12},(_,i)=>({month:i+1,hours:holidayHours(rm[String(i+1).padStart(2,'0')]||0)}))}else months=d.months||[];
 const maxMonth=Math.max(1,...months.map(x=>holidayHours(x.hours)));$('#holidayMonthlyChart').innerHTML=`<div class="holiday-month-bars">${months.map(x=>`<div class="holiday-month-col"><span class="holiday-month-value">${holidayHoursFmt(x.hours)}</span><div class="holiday-month-bar" style="height:${holidayHours(x.hours)/maxMonth*100}%"></div><span class="holiday-month-label">${MONTHS[x.month-1].slice(0,3)}</span></div>`).join('')}</div>`;
 $('#holidayRegionTable').innerHTML=`<table class="data-table"><thead><tr><th>Regione</th><th>Negozi</th><th>Dipendenti</th><th>Ore Totali</th><th>Prog./Godute</th><th>Residue</th><th>Smaltimento</th></tr></thead><tbody>${regions.map(x=>`<tr><td>${esc(x.region)}</td><td>${x.stores}</td><td>${x.employees}</td><td class="${x.total_hours<0?'metric-negative':''}">${holidayHoursFmt(x.total_hours)}</td><td class="${x.planned_hours<0?'metric-negative':''}">${holidayHoursFmt(x.planned_hours)}</td><td class="${x.residual_hours<0?'metric-negative':''}">${holidayHoursFmt(x.residual_hours)}</td><td><span class="holiday-pct ${holidayPctClass(x.disposal_pct)}">${x.disposal_pct.toFixed(1)}%</span></td></tr>`).join('')}</tbody></table>`;
 $('#holidayStoreTable').innerHTML=`<table class="data-table"><thead><tr><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dipendenti</th><th>Ore Totali AC+AP</th><th>Programmate/Godute</th><th>Residue</th><th>Smaltimento</th></tr></thead><tbody>${ranked.map(x=>`<tr><td>${esc(x.region)}</td><td>${esc(x.code||'—')}</td><td>${esc(x.name)}</td><td>${x.employees}</td><td class="${x.total_hours<0?'metric-negative':''}">${holidayHoursFmt(x.total_hours)}</td><td class="${x.planned_hours<0?'metric-negative':''}">${holidayHoursFmt(x.planned_hours)}</td><td class="${x.residual_hours<0?'metric-negative':''}">${holidayHoursFmt(x.residual_hours)}</td><td><span class="holiday-pct ${holidayPctClass(x.disposal_pct)}">${x.disposal_pct.toFixed(1)}%</span></td></tr>`).join('')}</tbody></table>`;
}






function holidayConsolidatedNum(v){const n=Number(String(v??0).replace(/\s/g,'').replace('%','').replace(',','.'));return Number.isFinite(n)?n:0}
function holidayConsolidatedFmtPct(v){return v===null||v===undefined?'—':`${holidayConsolidatedNum(v).toFixed(1)}%`}
/* SMALTIMENTO 31/12 con la logica del file aziendale:
   (SPETT.31/12 - RESIDUO A.C.F/ANNO) / SPETT.31/12.
   TOT.GODUTO non e' un numeratore valido perche' comprende anche le ferie AP
   consumate: con quella formula chi intacca il residuo AP supera il 100%. */
/* Nelle tabelle del consolidato le ore hanno sempre un decimale: con decimali
   variabili (118 / 402,6 / 2259,99) le colonne non sono confrontabili a colpo d'occhio. */
function holidayConsolidatedHoursFmt(v){return holidayHours(v).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})}
/* Una riga puo' restare indietro rispetto all'ultimo file: accade quando una
   persona del team non compare nel nuovo consolidato. Il periodo della riga
   permette di isolarla e di escluderla dai totali. */
function holidayConsolidatedPeriodValue(x){
 const y=Number(x?.year),m=Number(x?.month);
 return Number.isInteger(y)&&y>=2000&&y<=2100&&Number.isInteger(m)&&m>=1&&m<=12?y*12+m:null;
}
function holidayConsolidatedPeriodText(v){
 return Number.isInteger(v)?MONTHS[(v-1)%12].toUpperCase()+' '+Math.floor((v-1)/12):'';
}
/* Ordinamento decrescente per smaltimento; chi non ha spettanza, e quindi nessuna
   percentuale calcolabile, resta in fondo invece di passare per uno zero. */
function holidayConsolidatedByDisposalDesc(get){
 return (a,b)=>{
  const x=get(a),y=get(b);
  if(x===null&&y===null)return String(a.name||a.employee_name||'').localeCompare(String(b.name||b.employee_name||''),'it');
  if(x===null)return 1;
  if(y===null)return -1;
  return y-x||String(a.name||a.employee_name||'').localeCompare(String(b.name||b.employee_name||''),'it');
 };
}
function holidayConsolidatedAggregate(rows){
 let used=0,ac=0,ap=0,ent=0;
 (rows||[]).forEach(x=>{used+=holidayHours(x.total_used);ac+=holidayHours(x.residual_ac_year_end);ap+=holidayHours(x.residual_ap);ent+=holidayHours(x.entitlement_year_end)});
 return {employees:(rows||[]).length,used_hours:used,residual_ac_hours:ac,residual_ap_hours:ap,remaining_total_hours:ac+ap,entitlement_year_end:ent};
}
function holidayConsolidatedStaleTip(rows,latest,scope){
 const list=(rows||[]).map(x=>`${String(x.employee_name||'').trim()} (ferma a ${holidayConsolidatedPeriodText(holidayConsolidatedPeriodValue(x))})`).filter(Boolean);
 if(!list.length)return '';
 const who=list.length===1?'1 persona':list.length+' persone';
 const names=list.slice(0,12).join(', ')+(list.length>12?' e altre '+(list.length-12):'');
 if(scope==='employee'){
  const only=holidayConsolidatedPeriodText(holidayConsolidatedPeriodValue(rows[0]));
  return 'Aggiornamento fermo a '+only+': questa persona non compare nell\'ultimo file importato ('+holidayConsolidatedPeriodText(latest)+'), quindi i suoi dati restano quelli di '+only+'.';
 }
 const where=scope==='district'?'del distretto':'di questo negozio';
 // Il totale comprende tutte le risorse: quelle non aggiornate entrano con il loro ultimo dato.
 return 'Il totale comprende tutte le risorse, ma '+who+' '+where+' non compare nell\'ultimo file importato ('
  +holidayConsolidatedPeriodText(latest)+'): i suoi dati restano fermi al mese indicato. '+names+'.';
}
function holidayConsolidatedStaleFlag(rows,latest,scope){
 const tip=holidayConsolidatedStaleTip(rows,latest,scope);
 return tip?`<span class="consolidated-stale-flag" data-tooltip="${esc(tip)}" role="img" aria-label="${esc(tip)}"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.6 15.1 14H0.9L8 1.6Z"/><rect x="7.2" y="6" width="1.6" height="4.2" rx=".8"/><circle cx="8" cy="11.9" r=".95"/></svg></span>`:'';
}
/* Base 100% = RESIDUO AP + PROIEZIONE AC (SPETT.31/12): anche il residuo
   dell'anno precedente va smaltito. Smaltito = base - DA SMALTIRE AC+AP, cioe'
   (SPETT - RESIDUO A.C.F/ANNO) / (RESIDUO AP + SPETT). Senza residuo AP il
   valore coincide con il %SMALT del file aziendale. */
function holidayConsolidatedDisposal(entitlement,residualAc,residualAp){
 const ent=holidayConsolidatedNum(entitlement),ap=holidayConsolidatedNum(residualAp),base=ent+ap;
 if(!(ent>0)||!(base>0))return null;
 return (base-(holidayConsolidatedNum(residualAc)+ap))/base*100;
}
function holidayConsolidatedCurrentStoreId(){return currentUser?.role==='STORE'?String(currentUser.store_id||''):String($('#holidayConsolidatedStore')?.value||'')}
function normalizeHolidayImportHeader(v){return String(v??'').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').replace(/\s*\.\s*/g,'.')}
/* I file aziendali non chiamano i negozi allo stesso modo: lo stesso punto vendita
   e' "RAVENNA" negli straordinari e nelle ferie, "RAVENNA C.C.ESP" nelle ore lavorate.
   Ferie e straordinari non portano il codice negozio, quindi l'aggancio avviene solo
   per nome esatto normalizzato: se l'anagrafica usa una terza variante il negozio
   viene scartato e i suoi dati restano fermi all'ultimo import riuscito.
   Qui il nome viene ricondotto a quello dell'anagrafica quando la corrispondenza e'
   univoca; in caso di ambiguita' il nome resta invariato e l'import lo segnala. */
function agendaStoreMatchKey(v){
 return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
  .replace(/FIORELLA RUBINO/g,' ').replace(/FIORELLA/g,' ').replace(/RUBINO/g,' ')
  .replace(/\bC\s*\.?\s*C\.?\b/g,' ').replace(/\bCC\b/g,' ')
  .replace(/\bIL\b|\bLO\b|\bLA\b|\bLE\b|\bL'\b/g,' ')
  .replace(/[^A-Z0-9]+/g,' ').replace(/\s+/g,' ').trim();
}
/* Un elenco di nomi non dice perche' l'aggancio sia fallito. Qui ogni nome viene
   confrontato con l'anagrafica del distretto: se esiste un negozio simile se ne
   riporta il nome esatto da allineare, altrimenti si chiarisce che appartiene a
   un altro distretto e non riguarda chi sta importando. */
function agendaUnmatchedStoreReport(names){
 const stores=(app?.stores||[]).filter(x=>x&&x.active&&x.name);
 const mine=[],altri=[];
 (names||[]).forEach(n=>{
  const key=agendaStoreMatchKey(n),tokens=key.split(' ').filter(Boolean);
  const vicini=tokens.length?stores.filter(st=>{
   const t=agendaStoreMatchKey(st.name).split(' ').filter(Boolean);
   return t.length&&t[0]===tokens[0];
  }):[];
  if(vicini.length===1)mine.push(`${n} → in anagrafica risulta «${vicini[0].name}»`);
  else if(vicini.length>1)mine.push(`${n} → corrisponde a piu' negozi del distretto (${vicini.map(x=>x.name).join(', ')}): servono nomi distinti`);
  else altri.push(n);
 });
 let html='';
 if(mine.length)html+=`<p><strong>Negozi del tuo distretto da allineare (${mine.length})</strong></p><p class="muted">Il nome nel file e quello in anagrafica non coincidono. Correggi il nome in AMMINISTRAZIONE &rsaquo; Negozi e ripeti l'import.</p><div class="code">${mine.map(esc).join('\n')}</div>`;
 if(altri.length)html+=`<p><strong>Punti vendita di altri distretti (${altri.length})</strong></p><p class="muted">Non risultano nell'anagrafica di questa applicazione: e' normale e non riguarda i tuoi negozi.</p><div class="code">${altri.map(esc).join('\n')}</div>`;
 return {html,mine:mine.length,altri:altri.length};
}
function agendaResolveStoreName(sourceName,sourceCode){
 const name=String(sourceName||'').trim();
 const stores=(app?.stores||[]).filter(x=>x&&x.active&&x.name);
 if(!name||!stores.length)return name;
 // Il codice negozio, quando combacia, resta il criterio prioritario del backend.
 const code=String(sourceCode||'').trim().replace(/^0+/,'');
 if(code&&stores.some(st=>String(st.code||'').trim().replace(/^0+/,'')===code))return name;
 const key=agendaStoreMatchKey(name);
 if(!key)return name;
 if(stores.some(st=>agendaStoreMatchKey(st.name)===key))return name;
 const tokens=key.split(' ').filter(Boolean);
 if(!tokens.length||tokens[0].length<4)return name;
 // I nomi differiscono per parole in piu' o in meno ("RAVENNA" / "RAVENNA C.C.ESP"),
 // non per la radice: basta che i token di uno siano tutti contenuti nell'altro.
 const covers=(a,b)=>a.every(w=>b.includes(w));
 const candidates=stores.filter(st=>{
  const t=agendaStoreMatchKey(st.name).split(' ').filter(Boolean);
  if(!t.length||t[0]!==tokens[0])return false;
  return covers(t,tokens)||covers(tokens,t);
 });
 return candidates.length===1?candidates[0].name:name;
}
if(typeof window!=='undefined')window.agendaResolveStoreName=agendaResolveStoreName;
async function parseHolidayConsolidatedWorkbook(file){await ensureXlsx();const buf=await file.arrayBuffer();const wb=XLSX.read(buf,{type:'array',cellDates:false}),sh=wb.Sheets[wb.SheetNames[0]],matrix=XLSX.utils.sheet_to_json(sh,{header:1,raw:true,defval:''});if(!matrix.length)throw new Error('File ferie vuoto.');const headers=matrix[0].map(normalizeHolidayImportHeader),idx=n=>headers.indexOf(normalizeHolidayImportHeader(n)),need=['PUNTO VENDITA','DIPENDENTE','TOT.GODUTO','RESIDUO A.C.F/ANNO','SPETT.31/12','RESIDUO A.P.','% SMALT.31/12'];for(const n of need)if(idx(n)<0)throw new Error(`Colonna obbligatoria mancante: ${n}`);const val=(row,n)=>row[idx(n)]??'';return matrix.slice(1).filter(r=>String(val(r,'PUNTO VENDITA')).trim()&&String(val(r,'DIPENDENTE')).trim()).map(r=>({year:val(r,'ANNO'),month:val(r,'MESE'),brand:val(r,'BRAND'),store_name:agendaResolveStoreName(val(r,'PUNTO VENDITA')),dm_name:val(r,'Descr.ne DM'),employee_name:val(r,'DIPENDENTE'),employee_role:val(r,'RUOLO'),level:val(r,'LIVELLO'),total_used:val(r,'TOT.GODUTO'),residual_ac_month:val(r,'RESIDUO A.C.MESE'),residual_ac_year_end:val(r,'RESIDUO A.C.F/ANNO'),entitlement_year_end:val(r,'SPETT.31/12'),residual_ap:val(r,'RESIDUO A.P.'),disposal_pct:val(r,'% SMALT.31/12'),matricola:val(r,'MATRIC'),hire_date:val(r,'DATA ASS.NE'),termination_date:val(r,'DATA CESS.NE')}))}
async function importHolidayConsolidatedFile(file){if(!file)return;try{const rows=await parseHolidayConsolidatedWorkbook(file);if(!rows.length)throw new Error('Nessuna riga ferie trovata nel file.');if(!confirm(`Importare il nuovo consolidato ferie da “${file.name}”?\n\nIl file aggiornerà i negozi riconosciuti di tutti i DM, senza modificare quelli assenti.`))return;const res=await window.agendaCloudApi.request('importHolidayConsolidated',{source_filename:file.name,rows});await loadHolidayConsolidated(true);if($('#page-holidayreport')?.classList.contains('active'))await loadHolidayReport(true);const miss=(res.unmatched_stores||[]);toast(`Consolidato aggiornato · ${res.imported_rows||0} dipendenti · ${res.matched_stores||0} negozi${miss.length?` · ${miss.length} negozi non associati`:''}`,!!miss.length);if(miss.length){const rep=agendaUnmatchedStoreReport(miss);showModal('Import ferie consolidate',`<p><strong>Import completato.</strong></p>${rep.html}`)}}catch(err){toast(err.message||'Import consolidato non riuscito',true)}}
let holidayConsolidatedRequestSequence=0;
async function loadHolidayConsolidated(force=false){const requestSequence=++holidayConsolidatedRequestSequence,storeId=holidayConsolidatedCurrentStoreId();try{const data=await window.agendaCloudApi.request('getHolidayConsolidated',{store_id:storeId,__force:force});if(requestSequence!==holidayConsolidatedRequestSequence)return;holidayConsolidatedCache=data;renderHolidayConsolidated()}catch(err){if(requestSequence===holidayConsolidatedRequestSequence)toast(err.message||'Impossibile caricare le ferie consolidate',true)}}
function holidayConsolidatedPeriodName(meta){
 const month=Number(meta?.month),year=Number(meta?.year);
 return Number.isInteger(month)&&month>=1&&month<=12&&Number.isInteger(year)&&year>=2000&&year<=2100
  ?MONTHS[month-1]+' '+year:null;
}
function periodBadge(label,value,mixed=false){
 return '<span class="consolidated-period-highlight'+(mixed?' consolidated-period-mixed':'')+'" role="note"><span class="consolidated-period-caption">'+esc(label)+':</span><strong>'+esc(value||'PERIODO NON DISPONIBILE')+'</strong></span>';
}
function holidayConsolidatedPeriodBadge(meta){
 const name=holidayConsolidatedPeriodName(meta);
 return periodBadge('DATI AGGIORNATI A',name?name.toUpperCase():null);
}
function rmHolidayConsolidatedPeriodBadge(sources){
 const list=(sources||[]).map(x=>holidayConsolidatedPeriodName(x.meta));
 const same=list.length>0&&list.every(x=>x!==null&&x===list[0]);
 return periodBadge('DATI AGGIORNATI A',same?String(list[0]).toUpperCase():list.length?'MESI DIVERSI PER DM':'PERIODO NON DISPONIBILE',!same&&list.length>0);
}
function overtimePeriodBadge(months){
 const available=(months||[]).filter(x=>Number.isInteger(Number(x.year))&&Number(x.year)>=2000&&Number(x.year)<=2100&&Number.isInteger(Number(x.month))&&Number(x.month)>=1&&Number(x.month)<=12).slice().sort((a,b)=>Number(a.year)-Number(b.year)||Number(a.month)-Number(b.month));
 return periodBadge('PERIODO DISPONIBILE',available.length?overtimeMonthLabel(available[0].year,available[0].month)+' → '+overtimeMonthLabel(available.at(-1).year,available.at(-1).month):null);
}
function renderHolidayConsolidated(){const d=holidayConsolidatedCache,period=$('#holidayConsolidatedPeriod');if(period)period.innerHTML=holidayConsolidatedPeriodBadge(d?.meta);if(!d)return;const meta=$('#holidayConsolidatedMeta');if(meta)meta.innerHTML=d.meta?`<span><strong>Aggiornamento:</strong> ${esc(d.meta.source_filename||'file consolidato')}</span><span><strong>Import:</strong> ${new Date(d.meta.imported_at).toLocaleString('it-IT')}</span>`:'<span>Nessun consolidato caricato.</span>';const k=d.kpis||{},year=Number(d.meta?.year)||new Date().getFullYear(),today=new Date(),elapsed=year<today.getFullYear()?100:year>today.getFullYear()?0:100*(Date.UTC(year,today.getMonth(),today.getDate())-Date.UTC(year,0,1)+86400000)/(Date.UTC(year+1,0,1)-Date.UTC(year,0,1)),pace=Math.max(0,Math.min(100,elapsed)),paceClass=v=>{const delta=holidayConsolidatedNum(v)-pace;return delta>=-3?'pace-green':delta>=-12?'pace-amber':'pace-red'};const allEmps=d.employees||[];
 const periodValues=allEmps.map(holidayConsolidatedPeriodValue).filter(v=>Number.isInteger(v));
 const latestPeriod=periodValues.length?Math.max(...periodValues):null;
 const isStaleRow=x=>{const v=holidayConsolidatedPeriodValue(x);return latestPeriod!==null&&Number.isInteger(v)&&v<latestPeriod};
 const staleEmps=allEmps.filter(isStaleRow),freshEmps=allEmps.filter(x=>!isStaleRow(x));
 // Il totale considera tutte le risorse disponibili: chi non e' stato aggiornato
 // entra con il proprio ultimo dato e viene dichiarato nel popup di avviso.
 const k2=allEmps.length?holidayConsolidatedAggregate(allEmps):k;
 const districtFlag=holidayConsolidatedStaleFlag(staleEmps,latestPeriod,'district');
 const kDisposal=holidayConsolidatedDisposal(k2.entitlement_year_end,k2.residual_ac_hours,k2.residual_ap_hours);$('#holidayConsolidatedKpis').innerHTML=[['Dipendenti',k2.employees||0],['Goduto',holidayConsolidatedHoursFmt(k2.used_hours)],['Da smaltire AC',holidayConsolidatedHoursFmt(k2.residual_ac_hours)],['Residuo AP',holidayConsolidatedHoursFmt(k2.residual_ap_hours)],['Da smaltire AC+AP',holidayConsolidatedHoursFmt(k2.remaining_total_hours)],['Smaltimento 31/12',holidayConsolidatedFmtPct(kDisposal)]].map(([l,v])=>`<div class="card kpi-card ${l==='Smaltimento 31/12'?'consolidated-disposal-kpi '+paceClass(kDisposal):'consolidated-regular-kpi'}"><span>${l}</span><strong>${v}${l==='Smaltimento 31/12'?districtFlag:''}</strong></div>`).join('');const byStore=new Map();
 allEmps.forEach(x=>{const id=String(x.store_id||'');if(!byStore.has(id))byStore.set(id,[]);byStore.get(id).push(x)});
 const stores=(d.stores||[]).map(st=>{
  const rows=byStore.get(String(st.store_id))||[];
  if(!rows.length)return Object.assign({},st,{stale_rows:[]});
  const stale=rows.filter(isStaleRow);
  return Object.assign({},st,holidayConsolidatedAggregate(rows),{stale_rows:stale});
 }).sort(holidayConsolidatedByDisposalDesc(x=>holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_hours,x.residual_ap_hours)));
 $('#holidayConsolidatedStores').innerHTML=stores.length?`<table class="data-table consolidated-table mobile-cards"><thead><tr><th>CODICE</th><th>NEGOZIO</th><th>DIP</th><th>RESIDUO AP</th><th>GODUTO</th><th>DA SMALTIRE AC</th><th>DA SMALTIRE AC+AP</th><th>SMALTIMENTO 31/12</th></tr></thead><tbody>${stores.map(x=>`<tr><td data-label="Codice">${esc(x.code||'—')}</td><td class="mobile-title" data-label="Negozio">${esc(x.name)}${holidayConsolidatedStaleFlag(x.stale_rows,latestPeriod,'store')}</td><td data-label="Dipendenti">${x.employees}</td><td data-label="Residuo AP" class="${x.residual_ap_hours<0?'metric-negative':''}">${holidayConsolidatedHoursFmt(x.residual_ap_hours)}</td><td data-label="Goduto">${holidayConsolidatedHoursFmt(x.used_hours)}</td><td data-label="Da smaltire AC" class="${x.residual_ac_hours<0?'metric-negative':''}">${holidayConsolidatedHoursFmt(x.residual_ac_hours)}</td><td data-label="Da smaltire AC+AP" class="${x.remaining_total_hours<0?'metric-negative':''}">${holidayConsolidatedHoursFmt(x.remaining_total_hours)}</td><td data-label="Smaltimento 31/12"><span class="store-disposal-badge ${paceClass(holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_hours,x.residual_ap_hours))}" title="Avanzamento dell'anno: ${pace.toFixed(1)}%">${holidayConsolidatedFmtPct(holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_hours,x.residual_ap_hours))}</span></td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun dato consolidato disponibile.</div>';const emps=(d.employees||[]).slice().sort(holidayConsolidatedByDisposalDesc(x=>holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_year_end,x.residual_ap))),storeView=currentUser?.role==='STORE',host=$('#holidayConsolidatedEmployees');
 const legend=$('#holidayStoreDisposalLegend');if(legend&&storeView)legend.textContent='Avanzamento anno '+pace.toFixed(1)+'% · Verde: in linea (entro 3 pp) · Giallo: ritardo fino a 12 pp · Rosso: ritardo maggiore.';
 if(legend)legend.classList.remove('hidden');
 host.classList.toggle('store-consolidated-table',storeView);
 host.innerHTML=emps.length?`<table class="data-table consolidated-table mobile-cards"><thead><tr><th>DIPENDENTE</th><th>RUOLO</th><th>RESIDUO AP</th><th>GODUTO</th><th>DA SMALTIRE AC</th><th>DA SMALTIRE AC+AP</th><th>SMALTIMENTO 31/12</th></tr></thead><tbody>${emps.map(x=>`<tr class="${isStaleRow(x)?'consolidated-stale-row':''}"><td class="mobile-title" data-label="Dipendente"><strong>${esc(x.employee_name)}</strong>${isStaleRow(x)?holidayConsolidatedStaleFlag([x],latestPeriod,'employee'):''}</td><td data-label="Ruolo">${esc(x.employee_role||'—')}</td><td data-label="Residuo AP" class="${holidayHours(x.residual_ap)<0?'metric-negative':''}">${holidayConsolidatedHoursFmt(x.residual_ap)}</td><td data-label="Goduto">${holidayConsolidatedHoursFmt(x.total_used)}</td><td data-label="Da smaltire AC" class="${holidayHours(x.residual_ac_year_end)<0?'metric-negative':''}">${holidayConsolidatedHoursFmt(x.residual_ac_year_end)}</td><td data-label="Da smaltire AC+AP" class="${holidayHours(x.remaining_total_hours)<0?'metric-negative':''}">${holidayConsolidatedHoursFmt(x.remaining_total_hours)}</td><td data-label="Smaltimento 31/12"><span class="store-disposal-badge ${paceClass(holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_year_end,x.residual_ap))}" title="Avanzamento dell'anno: ${pace.toFixed(1)}%">${holidayConsolidatedFmtPct(holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_year_end,x.residual_ap))}</span></td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun dipendente consolidato disponibile.</div>'}
async function loadHolidayConsolidatedReport(force=false){if(currentUser?.role!=='ADMIN')return;try{holidayConsolidatedReportCache=await window.agendaCloudApi.request('getHolidayConsolidatedReport',{__force:force});renderHolidayConsolidatedReport()}catch(err){holidayConsolidatedReportCache=null;renderHolidayConsolidatedReport();console.warn(err)}}
function renderHolidayConsolidatedReport(){const d=holidayConsolidatedReportCache,region=$('#holidayReportRegion')?.value||'',meta=$('#holidayConsolidatedReportMeta'),period=$('#holidayConsolidatedReportPeriod');if(period)period.innerHTML=holidayConsolidatedPeriodBadge(d?.meta);if(!d){if(meta)meta.innerHTML='<span class="muted">Consolidato non disponibile.</span>';return}if(meta)meta.innerHTML=d.meta?`<div class="consolidated-meta"><span><strong>File:</strong> ${esc(d.meta.source_filename||'—')}</span><span><strong>Caricato:</strong> ${new Date(d.meta.imported_at).toLocaleString('it-IT')}</span></div>`:'<span class="muted">Nessun file consolidato caricato.</span>';const stores=(d.stores||[]).filter(x=>!region||x.region===region),regions=(d.regions||[]).filter(x=>!region||x.region===region);let used=stores.reduce((n,x)=>n+holidayHours(x.used_hours),0),resAc=stores.reduce((n,x)=>n+holidayHours(x.residual_ac_hours),0),resAp=stores.reduce((n,x)=>n+holidayHours(x.residual_ap_hours),0),remaining=resAc+resAp,ent=stores.reduce((n,x)=>n+holidayHours(x.entitlement_year_end),0),pct=holidayConsolidatedDisposal(ent,resAc,resAp),employees=stores.reduce((n,x)=>n+Number(x.employees||0),0);$('#holidayConsolidatedReportKpis').innerHTML=[['Dipendenti',employees],['Goduto',holidayConsolidatedHoursFmt(used)],['Da smaltire AC',holidayConsolidatedHoursFmt(resAc)],['Residuo AP',holidayConsolidatedHoursFmt(resAp)],['Da smaltire AC+AP',holidayConsolidatedHoursFmt(remaining)],['Smaltimento 31/12',holidayConsolidatedFmtPct(pct)]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');const withPct=x=>Object.assign({},x,{disposal_pct:holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_hours,x.residual_ap_hours)});
 const ranked=stores.map(withPct).sort((a,b)=>(b.disposal_pct??-1)-(a.disposal_pct??-1));
 const rankedRegions=(regions||[]).map(withPct);$('#holidayConsolidatedStoreRanking').innerHTML=ranked.length?ranked.map((x,i)=>`<div class="holiday-rank-row"><span class="holiday-rank-pos">${i+1}</span><span title="${esc(x.name)}">${esc(x.name)}</span><div class="holiday-rank-track"><div class="holiday-rank-fill" style="width:${Math.min(100,Math.max(0,holidayConsolidatedNum(x.disposal_pct)))}%;background:${esc(regionColor(x.region))}"></div></div><span class="holiday-rank-value">${holidayConsolidatedFmtPct(x.disposal_pct)}</span></div>`).join(''):'<div class="empty">Nessun dato consolidato.</div>';$('#holidayConsolidatedRegionRanking').innerHTML=rankedRegions.length?rankedRegions.slice().sort((a,b)=>(b.disposal_pct??-1)-(a.disposal_pct??-1)).map((x,i)=>`<div class="holiday-rank-row"><span class="holiday-rank-pos">${i+1}</span><span>${esc(x.region)}</span><div class="holiday-rank-track"><div class="holiday-rank-fill" style="width:${Math.min(100,Math.max(0,holidayConsolidatedNum(x.disposal_pct)))}%;background:${esc(regionColor(x.region))}"></div></div><span class="holiday-rank-value">${holidayConsolidatedFmtPct(x.disposal_pct)}</span></div>`).join(''):'<div class="empty">Nessun dato regionale consolidato.</div>';$('#holidayConsolidatedReportStoreTable').innerHTML=`<table class="data-table consolidated-table mobile-cards"><thead><tr><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dip.</th><th>Goduto</th><th>Da smaltire AC</th><th>Residuo AP</th><th>Da smaltire AC+AP</th><th>Smaltimento</th></tr></thead><tbody>${ranked.map(x=>`<tr><td data-label="Regione">${esc(x.region)}</td><td data-label="Codice">${esc(x.code||'—')}</td><td class="mobile-title" data-label="Negozio">${esc(x.name)}</td><td data-label="Dipendenti">${x.employees}</td><td data-label="Goduto">${holidayConsolidatedHoursFmt(x.used_hours)}</td><td class="${x.residual_ac_hours<0?'metric-negative':''}" data-label="Da smaltire AC">${holidayConsolidatedHoursFmt(x.residual_ac_hours)}</td><td class="${x.residual_ap_hours<0?'metric-negative':''}" data-label="Residuo AP">${holidayConsolidatedHoursFmt(x.residual_ap_hours)}</td><td class="${x.remaining_total_hours<0?'metric-negative':''}" data-label="Da smaltire AC+AP">${holidayConsolidatedHoursFmt(x.remaining_total_hours)}</td><td data-label="Smaltimento 31/12"><span class="holiday-pct ${holidayPctClass(x.disposal_pct)}">${holidayConsolidatedFmtPct(x.disposal_pct)}</span></td></tr>`).join('')}</tbody></table>`}




/* Check Straordinari Negozi */
function overtimeNum(v){const n=Number(String(v??0).replace(',','.'));return Number.isFinite(n)?Math.round(n*100)/100:0}
function overtimeMonthLabel(y,m){const d=new Date(Number(y)||2000,(Number(m)||1)-1,1);return d.toLocaleDateString('it-IT',{month:'short',year:'numeric'}).replace('.','')}
function overtimeFmt(v){return `${overtimeNum(v).toLocaleString('it-IT',{minimumFractionDigits:Number.isInteger(overtimeNum(v))?0:1,maximumFractionDigits:2})} h`}
function overtimeCoverageState(kind,coverage){const c=coverage||overtimeCheckCache?.coverage||{},months=Number(c.month_count)||0,n=Number(kind==='sick'?c.sickness_months:c.injury_months)||0;return {months,n,available:n>0,complete:months>0&&n===months}}
function overtimeMetricDisplay(kind,value,coverage){if(kind==='ot')return overtimeFmt(value);const st=overtimeCoverageState(kind,coverage);if(!st.available)return 'N/D';return `${overtimeFmt(value)}${st.complete?'':'*'}`}
function initOvertimeControls(){const sel=$('#overtimeStore');if(!sel||currentUser?.role!=='ADMIN')return;const prev=sel.value,stores=(app?.stores||[]).filter(x=>x.active).slice().sort((a,b)=>a.region.localeCompare(b.region,'it')||a.name.localeCompare(b.name,'it'));sel.innerHTML='<option value="">TUTTI I NEGOZI</option>'+stores.map(st=>`<option value="${esc(st.id)}">${esc(st.code||'—')} · ${esc(st.name)}</option>`).join('');if([...sel.options].some(o=>o.value===prev))sel.value=prev;else sel.value=''}
let overtimeCheckRequestSequence=0;
async function loadOvertimeCheck(force=false){const requestSequence=++overtimeCheckRequestSequence,storeId=currentUser?.role==='STORE'?String(currentUser.store_id||''):String($('#overtimeStore')?.value||'');try{const data=await window.agendaCloudApi.request('getStoreOvertimeCheck',{store_id:storeId,__force:force});if(requestSequence!==overtimeCheckRequestSequence)return;overtimeCheckCache=data;renderOvertimeCheck()}catch(err){if(requestSequence!==overtimeCheckRequestSequence)return;overtimeCheckCache=null;renderOvertimeCheck();toast(err.message||'Impossibile caricare gli straordinari',true)}}
/* Intestazione: ultimo file importato per ciascun tipo, con data/ora e periodo coperto. */
function overtimePeriodsLabel(keys){const k=(keys||[]).filter(Boolean).slice().sort();if(!k.length)return '';const lab=x=>{const [y,m]=x.split('-');return overtimeMonthLabel(y,m)};return k.length===1?lab(k[0]):`${lab(k[0])} → ${lab(k.at(-1))}`}
function overtimeImportsMetaMarkup(d){const im=d?.imports;if(!im){return d?.meta?`<span><strong>Ultimo file:</strong> ${esc(d.meta.source_filename||'—')}</span><span><strong>Ultimo import:</strong> ${new Date(d.meta.imported_at).toLocaleString('it-IT')}</span>`:'<span class="muted">Nessun file importato.</span>'}
 const when=v=>{const t=new Date(v);return isNaN(t)?'—':t.toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})};
 const item=(label,x,period)=>`<span class="overtime-import-item"><strong>${esc(label)}:</strong> ${x?`${esc(x.source_filename||'—')} · ${esc(when(x.imported_at))}${period?` · <em>${esc(period)}</em>`:''}`:'<span class="muted">nessun file importato</span>'}</span>`;
 const ph=im.personnel_hours;
 return item('Straordinari / malattia / infortunio (FR_MalStrInf)',im.malstrinf,overtimePeriodsLabel(im.malstrinf?.periods))+item('Straordinario Store Manager (FIORELLA_Std_Forf)',im.sm_forfait,im.sm_forfait?.periods?.length?'cumulato fino a '+overtimePeriodsLabel([im.sm_forfait.periods.slice().sort().at(-1)]):'')+item('Ore personale',ph,ph&&ph.through_month?`fino a ${overtimeMonthLabel(ph.year,ph.through_month)}`:'')}
function renderOvertimeCheck(){const d=overtimeCheckCache,meta=$('#overtimeMeta'),note=$('#overtimeSourceNote'),period=$('#overtimePeriod');if(period)period.innerHTML=overtimePeriodBadge(d?.months);if(!d){if(meta)meta.innerHTML='<span class="muted">Dati non disponibili.</span>';if(note)note.classList.add('hidden');$('#overtimeKpis').innerHTML='';$('#overtimeMonthlyChart').innerHTML='<div class="empty">Nessun dato disponibile.</div>';$('#overtimeTotalChart').innerHTML='';$('#overtimeMonthlyTable').innerHTML='';$('#overtimeDetailTable').innerHTML='';renderStoreOvertimeBudget();return}const k=d.kpis||{},c=d.coverage||{},months=d.months||[];if(meta)meta.innerHTML=overtimeImportsMetaMarkup(d);const missing=[];if(Number(c.sickness_months||0)<Number(c.month_count||0))missing.push(Number(c.sickness_months||0)?`MALATTIA disponibile in ${c.sickness_months}/${c.month_count} mesi`:'MALATTIA non presente nel tracciato importato');if(Number(c.injury_months||0)<Number(c.month_count||0))missing.push(Number(c.injury_months||0)?`INFORTUNIO disponibile in ${c.injury_months}/${c.month_count} mesi`:'INFORTUNIO non presente nel tracciato importato');if(note){note.classList.toggle('hidden',!missing.length);note.classList.toggle('warn',!!missing.length);note.innerHTML=missing.length?`<strong>Copertura dati:</strong> ${missing.map(esc).join(' · ')}. I valori non presenti nel file sono indicati come N/D e non come zero.`:''}$('#overtimeKpis').innerHTML=[['Straordinario',overtimeFmt(k.overtime_hours)],['Malattia',overtimeMetricDisplay('sick',k.sickness_hours)],['Infortunio',overtimeMetricDisplay('injury',k.injury_hours)],['Mesi',k.months||0],[d.scope==='ALL'?'Negozi':'Dipendenti',d.scope==='ALL'?(k.stores||0):(k.employees||0)]].map(([l,v])=>`<div class="card kpi-card"><span>${esc(l)}</span><strong>${esc(v)}</strong></div>`).join('');renderOvertimeMonthlyChart();renderOvertimeTotalChart();renderOvertimeMonthlyTable();renderOvertimeDetailTable();renderStoreOvertimeBudget()}
function overtimeBudgetUnavailable(p){
 /* Il messaggio deve dire quale dei tre presupposti manca, altrimenti non e' azionabile. */
 if(!p||p.available!==true)return 'Nessun file di ORE LAVORATE importato. Usa IMPORTA ORE PERSONALE per abilitare il confronto con il budget.';
 if(!Number.isFinite(Number(p.work_hours))||Number(p.work_hours)<=0)return 'Per questo negozio non risultano ore lavorate nel file importato. Di norma dipende dal nome del punto vendita, che nel file delle ore differisce da quello usato negli straordinari: ricontrolla l’elenco “negozi non associati” mostrato al termine dell’import.';
 if(!p.coverage_complete){const miss=(p.months_missing||[]).map(m=>MONTHS[Number(m)-1]).filter(Boolean);
  return 'Mancano gli straordinari di '+(miss.length?miss.join(', '):'alcuni mesi')+': il confronto con il budget richiede gli stessi mesi su entrambi i file.';}
 if(!Number.isFinite(Number(p.budget_pct))||Number(p.budget_pct)<=0)return 'Budget non configurato: imposta la percentuale di incidenza in PARAMETRI.';
 return 'Budget non calcolabile con i dati disponibili.';
}
function overtimeBudgetPanelMarkup(p){
 const unavailable=!p?.available||!p.coverage_complete||!Number.isFinite(Number(p.work_hours))||Number(p.work_hours)<=0||!Number.isFinite(Number(p.budget_pct))||Number(p.budget_pct)<=0||!Number.isFinite(Number(p.overtime_hours));
 if(unavailable)return '<p class="store-budget-note">'+esc(overtimeBudgetUnavailable(p))+'</p>';
 const worked=Number(p.work_hours),pct=Number(p.budget_pct),budget=worked*pct/100,used=Number(p.overtime_hours),remaining=budget-used;
 const incidence=worked>0?used/worked*100:0,over=incidence>pct;
 const fmt=n=>Number(n).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1});
 const pf=n=>Number(n).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
 /* La scala rappresenta l'incidenza dello straordinario sulle ore lavorate.
    La soglia di budget e' il punto di rottura: sotto e' risparmio, sopra e' sforamento. */
 const scaleMax=Math.max(pct*2,Math.ceil(incidence*1.25*10)/10,pct+0.5);
 const pos=v=>Math.max(0,Math.min(100,v/scaleMax*100));
 const cards=[['Budget fino ad oggi',fmt(budget)+' h',''],['Ore utilizzate',fmt(used)+' h',''],
  [over?'Sforamento':'Risparmio',fmt(Math.abs(remaining))+' h',over?'saved-red':'saved-green']];
 return `<div class="store-budget-summary">${cards.map(([label,v,cls])=>`<div class="store-budget-stat ${cls}"><span>${esc(label)}</span><strong>${esc(v)}</strong></div>`).join('')}</div>
 <div class="store-budget-incidence ${over?'is-over':'is-under'}">
  <div class="store-budget-incidence-head"><span>Incidenza straordinari sulle ore lavorate</span><strong>${pf(incidence)} ${over?'oltre il budget del '+pf(pct):'del budget del '+pf(pct)}</strong></div>
  <div class="store-budget-incidence-track">
   <div class="store-budget-incidence-fill" style="width:${pos(incidence)}%"></div>
   <div class="store-budget-incidence-threshold" style="left:${pos(pct)}%" aria-hidden="true"><i></i><b>${pf(pct)}</b></div>
  </div>
  <div class="store-budget-incidence-scale"><span>0%</span><span>${pf(scaleMax)}</span></div>
 </div>
 <div class="store-budget-foot"><span>Ore lavorate: <strong>${fmt(worked)} h</strong></span><span>Straordinari: <strong>${fmt(used)} h</strong></span><span>Soglia di budget: <strong>${pf(pct)}</strong> delle ore lavorate</span></div>`;
}
function placeDmOvertimeBudget(){
 const panel=$('#overtimeStoreBudgetPanel'),toolbar=$('#page-overtimecheck .overtime-toolbar'),incidence=$('#personnelIncidencePanel');
 if(!panel||!toolbar||!incidence)return;
 if(currentUser?.role==='ADMIN'){
  if(toolbar.nextElementSibling!==panel)toolbar.after(panel);
 }else if(incidence.nextElementSibling!==panel){
  incidence.after(panel);
 }
}
function renderStoreOvertimeBudget(){
 const panel=$('#overtimeStoreBudgetPanel'),host=$('#overtimeStoreBudgetContent'),title=$('#overtimeStoreBudgetTitle');if(!panel||!host)return;
 placeDmOvertimeBudget();
 const store=currentUser?.role==='STORE',dm=currentUser?.role==='ADMIN',d=overtimeCheckCache;
 panel.classList.toggle('hidden',!store&&!dm);if(!store&&!dm)return;
 if(!d||(store&&String(d.store_id||'')!==String(currentUser.store_id||''))){host.innerHTML='<p class="muted">Dati del negozio non disponibili.</p>';return}
 const selected=d.scope==='STORE',storeName=selected?(app?.stores||[]).find(x=>String(x.id)===String(d.store_id))?.name:'';
 if(title)title.textContent=store?'Budget straordinari · il tuo negozio':selected?'Budget straordinari · '+(storeName||'negozio selezionato'):'Budget straordinari · il tuo distretto';
 host.innerHTML=overtimeBudgetPanelMarkup(d.personnel_hours);
}
function renderRMOvertimeBudget(){
 const host=$('#rmOvertimeBudgetContent'),title=$('#rmOvertimeBudgetTitle');if(!host)return;
 const selected=$('#rmOvertimeDm')?.selectedOptions?.[0]?.textContent||'';
 if(title)title.textContent=$('#rmOvertimeDm')?.value?'Budget straordinari · '+selected:'Budget straordinari · tutta la catena';
 host.innerHTML=overtimeBudgetPanelMarkup(rmOvertimeCombined?.personnel_hours);
}
function renderOvertimeMonthlyChart(){const host=$('#overtimeMonthlyChart'),months=overtimeCheckCache?.months||[];if(!host)return;if(!months.length){host.innerHTML='<div class="empty">Nessun mese importato.</div>';return}const vals=[];months.forEach(m=>{vals.push(overtimeNum(m.overtime_hours));if(m.has_sickness_source)vals.push(overtimeNum(m.sickness_hours));if(m.has_injury_source)vals.push(overtimeNum(m.injury_hours))});const max=Math.max(1,...vals);const h=v=>Math.max(2,Math.round(overtimeNum(v)/max*178));host.innerHTML=`<div class="overtime-month-chart">${months.map(m=>`<div class="overtime-month-group"><div class="overtime-bars"><div class="overtime-bar ot" style="height:${h(m.overtime_hours)}px" title="Straordinario · ${esc(overtimeMonthLabel(m.year,m.month))}: ${esc(overtimeFmt(m.overtime_hours))}"></div><div class="overtime-bar sick ${m.has_sickness_source?'':'na'}" style="height:${m.has_sickness_source?h(m.sickness_hours):7}px" title="Malattia · ${m.has_sickness_source?esc(overtimeFmt(m.sickness_hours)):'N/D'}"></div><div class="overtime-bar injury ${m.has_injury_source?'':'na'}" style="height:${m.has_injury_source?h(m.injury_hours):7}px" title="Infortunio · ${m.has_injury_source?esc(overtimeFmt(m.injury_hours)):'N/D'}"></div></div><div class="overtime-month-label">${esc(overtimeMonthLabel(m.year,m.month))}</div></div>`).join('')}</div>`}
function renderOvertimeTotalChart(){const host=$('#overtimeTotalChart'),d=overtimeCheckCache;if(!host||!d)return;const k=d.kpis||{},s=overtimeCoverageState('sick'),i=overtimeCoverageState('injury'),available=[overtimeNum(k.overtime_hours),...(s.available?[overtimeNum(k.sickness_hours)]:[]),...(i.available?[overtimeNum(k.injury_hours)]:[])],max=Math.max(1,...available),row=(label,val,cls,state)=>{const ok=!state||state.available,pct=ok?Math.min(100,overtimeNum(val)/max*100):0;return `<div class="overtime-total-row"><span>${esc(label)}</span>${ok?`<div class="overtime-total-track"><div class="overtime-total-fill ${cls}" style="width:${pct}%"></div></div><strong>${esc(cls==='ot'?overtimeFmt(val):overtimeMetricDisplay(cls==='sick'?'sick':'injury',val))}</strong>`:`<div class="overtime-total-track na">N/D</div><strong>N/D</strong>`}</div>`};host.innerHTML=`<div class="overtime-total-chart">${row('Straordinario',k.overtime_hours,'ot')}${row('Malattia',k.sickness_hours,'sick',s)}${row('Infortunio',k.injury_hours,'injury',i)}</div>`}
function renderOvertimeMonthlyTable(){const host=$('#overtimeMonthlyTable'),months=overtimeCheckCache?.months||[];if(!host)return;if(!months.length){host.innerHTML='<div class="empty">Nessun dato mensile.</div>';return}const sm=overtimeCheckCache?.sm_ytd,smRow=sm&&overtimeNum(sm.hours)>0?`<tr class="overtime-sm-ytd-row"><td class="mobile-title" data-label="Mese"><strong>Store Manager · forfait</strong><small>cumulato fino a ${esc((sm.through_months||[]).map(m=>overtimeMonthLabel((sm.years||[]).at(-1),m)).join(', '))} · FIORELLA_Std_Forf</small></td><td class="num" data-label="Dipendenti">${sm.employees||0}</td><td class="num" data-label="Negozi">—</td><td class="num" data-label="Straordinario">${esc(overtimeFmt(sm.hours))}</td><td class="num na" data-label="Malattia">—</td><td class="num na" data-label="Infortunio">—</td></tr>`:'';const totalOt=months.reduce((n,x)=>n+overtimeNum(x.overtime_hours),0)+(sm?overtimeNum(sm.hours):0),totalS=months.reduce((n,x)=>n+overtimeNum(x.sickness_hours),0),totalI=months.reduce((n,x)=>n+overtimeNum(x.injury_hours),0),s=overtimeCoverageState('sick'),i=overtimeCoverageState('injury');host.innerHTML=`<table class="data-table overtime-table mobile-cards"><thead><tr><th>Mese</th><th class="num">Dipendenti</th><th class="num">Negozi</th><th class="num">Straordinario</th><th class="num">Malattia</th><th class="num">Infortunio</th></tr></thead><tbody>${months.map(m=>`<tr><td class="mobile-title" data-label="Mese"><strong>${esc(overtimeMonthLabel(m.year,m.month))}</strong></td><td class="num" data-label="Dipendenti">${m.employees_count||0}</td><td class="num" data-label="Negozi">${m.stores_count||0}</td><td class="num" data-label="Straordinario">${esc(overtimeFmt(m.overtime_hours))}</td><td class="num ${m.has_sickness_source?'':'na'}" data-label="Malattia">${m.has_sickness_source?esc(overtimeFmt(m.sickness_hours)):'N/D'}</td><td class="num ${m.has_injury_source?'':'na'}" data-label="Infortunio">${m.has_injury_source?esc(overtimeFmt(m.injury_hours)):'N/D'}</td></tr>`).join('')}${smRow}</tbody><tfoot><tr><td class="mobile-title">TOTALE</td><td></td><td></td><td class="num">${esc(overtimeFmt(totalOt))}</td><td class="num ${s.available?'':'na'}">${s.available?esc(overtimeMetricDisplay('sick',totalS)):'N/D'}</td><td class="num ${i.available?'':'na'}">${i.available?esc(overtimeMetricDisplay('injury',totalI)):'N/D'}</td></tr></tfoot></table>`}
/* Dettaglio straordinari: una sola implementazione per il profilo DM e per il
   profilo RM. Le uniche differenze ammesse sono la colonna DM, che ha senso solo
   in supervisione, e la colonna Livello, nascosta al profilo NEGOZIO. */
function overtimeDetailCells(x,coverage,kind){ const s=overtimeCoverageState('sick',coverage),i=overtimeCoverageState('injury',coverage); return `<td class="num" data-label="Mesi">${x.months_count||0}</td><td class="num" data-label="Straordinario"${x.sm_ytd_through_month?` title="Straordinario Store Manager dal file FIORELLA_Std_Forf, cumulato fino al mese ${x.sm_ytd_through_month}"`:''}>${esc(overtimeFmt(x.overtime_hours))}${x.sm_ytd_through_month?' <small class="sm-ytd-tag">forfait</small>':''}</td>`+`<td class="num ${s.available?'':'na'}" data-label="Malattia">${s.available?esc(overtimeMetricDisplay('sick',x.sickness_hours,coverage)):'N/D'}</td>`+`<td class="num ${i.available?'':'na'}" data-label="Infortunio">${i.available?esc(overtimeMetricDisplay('injury',x.injury_hours,coverage)):'N/D'}</td>`}
const OVERTIME_METRIC_HEAD='<th class="num">Mesi</th><th class="num">Straordinario</th><th class="num">Malattia</th><th class="num">Infortunio</th>';
function overtimeStoresTableMarkup(rows,coverage,opts){ rows=rows||[];const dm=!!(opts&&opts.dmColumn); return rows.length?`<table class="data-table overtime-table mobile-cards"><thead><tr>${dm?'<th>DM</th>':''}<th>Regione</th><th>Codice</th><th>Negozio</th><th class="num">Dip.</th>${OVERTIME_METRIC_HEAD}</tr></thead><tbody>${rows.map(x=>`<tr>${dm?`<td data-label="DM">${esc(x.dm_name||'—')}</td>`:''}<td data-label="Regione">${esc(x.region)}</td><td data-label="Codice">${esc(x.code||'—')}</td><td class="mobile-title" data-label="Negozio"><strong>${esc(x.name)}</strong></td><td class="num" data-label="Dipendenti">${x.employees_count||0}</td>${overtimeDetailCells(x,coverage)}</tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun negozio con dati importati.</div>'}
function overtimeEmployeesTableMarkup(rows,coverage,opts){ rows=rows||[];const dm=!!(opts&&opts.dmColumn),level=!opts||opts.showLevel!==false; return rows.length?`<table class="data-table overtime-table mobile-cards"><thead><tr>${dm?'<th>DM</th>':''}<th>Dipendente</th><th>Ruolo</th>${level?'<th>Livello</th>':''}${OVERTIME_METRIC_HEAD}</tr></thead><tbody>${rows.map(x=>`<tr>${dm?`<td data-label="DM">${esc(x.dm_name||'—')}</td>`:''}<td class="mobile-title" data-label="Dipendente"><strong>${esc(x.employee_name)}</strong></td><td data-label="Ruolo">${esc(x.employee_role||'—')}</td>${level?`<td data-label="Livello">${esc(x.level||'—')}</td>`:''}${overtimeDetailCells(x,coverage)}</tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun dipendente con dati importati.</div>'}
function renderOvertimeDetailTable(){const host=$('#overtimeDetailTable'),title=$('#overtimeDetailTitle'),sub=$('#overtimeDetailSubtitle'),d=overtimeCheckCache;if(!host||!d)return;if(d.scope==='ALL'){title.textContent='Dettaglio negozi · cumulato';sub.textContent='Totali su tutti i mesi importati per ciascun punto vendita.';host.innerHTML=overtimeStoresTableMarkup(d.stores||[],d.coverage)}else{const st=(app?.stores||[]).find(x=>String(x.id)===String(d.store_id));title.textContent=`Dettaglio dipendenti${st?` · ${st.code||'—'} ${st.name}`:''}`;sub.textContent='Totali individuali su tutti i mesi importati.';host.innerHTML=overtimeEmployeesTableMarkup(d.employees||[],d.coverage,{showLevel:currentUser?.role!=='STORE'})}}
function normalizeOvertimeImportHeader(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[._-]+/g,' ').replace(/\s+/g,' ').trim().toUpperCase()}
function overtimeMonthParts(v){if(v instanceof Date&&!isNaN(v.getTime()))return {year:v.getFullYear(),month:v.getMonth()+1,month_date:`${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-01`};if(typeof v==='number'&&Number.isFinite(v)){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*86400000);return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,month_date:`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-01`}}const t=String(v??'').trim();let m=t.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?/);if(m)return {year:Number(m[1]),month:Number(m[2]),month_date:`${m[1]}-${String(Number(m[2])).padStart(2,'0')}-01`};m=t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);if(m)return {year:Number(m[3]),month:Number(m[2]),month_date:`${m[3]}-${String(Number(m[2])).padStart(2,'0')}-01`};m=t.match(/^(\d{1,2})[-/.](\d{4})$/);if(m)return {year:Number(m[2]),month:Number(m[1]),month_date:`${m[2]}-${String(Number(m[1])).padStart(2,'0')}-01`};return null}
function overtimeWorkbookMetric(headers,row,needle){const ids=headers.map((h,i)=>({h,i})).filter(x=>x.h.includes(needle)&&x.h.includes('ORE')&&!x.h.includes('IMPORTO'));if(!ids.length)return {available:false,value:0};const total=ids.find(x=>x.h.includes('TOTALE')||x.h.startsWith('TOT ORE'));if(total)return {available:true,value:overtimeNum(row[total.i])};return {available:true,value:ids.reduce((n,x)=>n+overtimeNum(row[x.i]),0)}}
async function parseOvertimeWorkbook(file){
 await ensureXlsx();
 const buf=await file.arrayBuffer();
 const wb=XLSX.read(buf,{type:'array',cellDates:true}),sh=wb.Sheets[wb.SheetNames[0]],matrix=XLSX.utils.sheet_to_json(sh,{header:1,raw:true,defval:''});
 if(!matrix.length)throw new Error('File vuoto.');
 const headers=matrix[0].map(normalizeOvertimeImportHeader),idx=n=>headers.indexOf(normalizeOvertimeImportHeader(n)),val=(r,n)=>idx(n)>=0?(r[idx(n)]??''):'';


 /* Tracciato ufficiale FR_MalStrInf: una riga per dipendente, colonne mensili STR./MAL./INF. */
 const isMalStrInf=idx('PUNTO VENDITA')>=0&&idx('DIPENDENTE')>=0&&idx('ANNO')>=0&&idx('MESE')>=0;
 if(isMalStrInf){
  const monthCodes=['GEN','FEB','MAR','APR','MAG','GIU','LUG','AGO','SET','OTT','NOV','DIC'];
  const sourceRows=matrix.slice(1).filter(r=>String(val(r,'PUNTO VENDITA')||'').trim()&&String(val(r,'DIPENDENTE')||'').trim());
  if(!sourceRows.length)throw new Error('Il file non contiene righe con PUNTO VENDITA e DIPENDENTE.');
  const maxMonth=Math.max(...sourceRows.map(r=>Number(val(r,'MESE'))||0));
  if(maxMonth<1||maxMonth>12)throw new Error('La colonna MESE non contiene un mese valido (1-12).');
  for(let m=1;m<=maxMonth;m++)for(const prefix of ['STR','MAL','INF'])if(idx(`${prefix} ${monthCodes[m-1]}`)<0)throw new Error(`Colonna obbligatoria mancante: ${prefix}.${monthCodes[m-1]}`);
  const grouped=new Map();
  // Il nome va ricondotto all'anagrafica come negli altri due import: qui si
  // risolve una volta per punto vendita, non per ogni riga del file.
  const resolvedStore=new Map();
  const storeName=raw=>{if(!resolvedStore.has(raw))resolvedStore.set(raw,agendaResolveStoreName(raw));return resolvedStore.get(raw)};
  for(const r of sourceRows){
   const store=storeName(String(val(r,'PUNTO VENDITA')||'').trim()),emp=String(val(r,'DIPENDENTE')||'').trim(),brand=String(val(r,'BRAND')||'').trim(),role=String(val(r,'RUOLO')||'').trim();
   const year=Number(val(r,'ANNO'))||0,cutoff=Math.min(12,Math.max(0,Number(val(r,'MESE'))||0));
   if(!store||!emp||year<2020||year>2100||!cutoff)continue;
   for(let month=1;month<=cutoff;month++){
    const abbr=monthCodes[month-1],ot=overtimeNum(val(r,`STR ${abbr}`)),sick=overtimeNum(val(r,`MAL ${abbr}`)),inj=overtimeNum(val(r,`INF ${abbr}`));
    const key=`${store.toLocaleUpperCase('it-IT')}|${emp.toLocaleUpperCase('it-IT')}|${year}-${String(month).padStart(2,'0')}`;
    let out=grouped.get(key);
    if(!out){out={brand,store_name:store,dm_name:String(val(r,'DM')||'').trim(),employee_name:emp,employee_role:role,level:'',year,month,month_date:`${year}-${String(month).padStart(2,'0')}-01`,overtime_weekday_hours:0,overtime_holiday_hours:0,overtime_total_hours:0,sickness_hours:0,injury_hours:0,overtime_total_amount:0,forfait_amount:0,difference_amount:0,difference_pct:0,has_sickness_source:true,has_injury_source:true};grouped.set(key,out)}
    out.overtime_total_hours=Math.round((out.overtime_total_hours+ot)*100)/100;
    out.overtime_weekday_hours=out.overtime_total_hours;
    out.sickness_hours=Math.round((out.sickness_hours+sick)*100)/100;
    out.injury_hours=Math.round((out.injury_hours+inj)*100)/100;
    if(!out.employee_role&&role)out.employee_role=role;
   }
  }
  return [...grouped.values()];
 }


 /* FIORELLA_Std_Forf (dal 15/12/2026): una riga per dipendente con lo straordinario
    a forfait del mese (MONTANTE AL MESE). Si usa SOLO per le Store Manager, che nel
    FR_MalStrInf hanno lo straordinario a zero: ASM, SA e altri ruoli si ignorano,
    i loro straordinari arrivano dal FR_MalStrInf. */
 for(const n of ['PUNTO VENDITA','COGNOME E NOME','MONTANTE AL MESE'])if(idx(n)<0)throw new Error('Tracciato non riconosciuto. Importa il file FR_MalStrInf (colonne PUNTO VENDITA, DIPENDENTE, ANNO, MESE) oppure il file FIORELLA_Std_Forf (colonne PUNTO VENDITA, COGNOME E NOME, MONTANTE AL MESE).');
 const otTotal=idx('TOTALE ORE STRAORDINARIO'),otWeek=idx('TOT ORE STRAORDINARIO FERIALE'),otHoliday=idx('TOT ORE STRAORDINARIO FESTIVO');
 if(otTotal<0&&otWeek<0&&otHoliday<0)throw new Error('Non trovo le colonne ore STRAORDINARIO nel file FIORELLA_Std_Forf.');
 const isSm=v=>{const r=String(v??'').toUpperCase().replace(/[^A-Z ]/g,' ').replace(/\s+/g,' ').trim();return r==='STORE MANAGER'||r==='SM'};
 const resolved=new Map(),storeName=raw=>{if(!resolved.has(raw))resolved.set(raw,agendaResolveStoreName(raw));return resolved.get(raw)};
 const rows=[];let otherRoles=0;
 for(const r of matrix.slice(1)){
  const store=String(val(r,'PUNTO VENDITA')||'').trim(),emp=String(val(r,'COGNOME E NOME')||'').trim();if(!store||!emp)continue;
  if(!isSm(val(r,'RUOLO'))){otherRoles++;continue}
  const period=overtimeMonthParts(val(r,'MONTANTE AL MESE'));if(!period)continue;
  const weekday=otWeek>=0?overtimeNum(r[otWeek]):0,holiday=otHoliday>=0?overtimeNum(r[otHoliday]):0,total=otTotal>=0?overtimeNum(r[otTotal]):overtimeNum(weekday+holiday);
  rows.push({source_kind:'SM_FORFAIT',brand:val(r,'BRAND'),store_name:storeName(store),dm_name:String(val(r,'DM')||'').trim(),employee_name:emp,employee_role:'STORE MANAGER',level:val(r,'LIVELLO'),year:period.year,month:period.month,month_date:period.month_date,overtime_weekday_hours:weekday,overtime_holiday_hours:holiday,overtime_total_hours:total,overtime_total_amount:overtimeNum(val(r,'TOTALE IMPORTO STRAORDINARIO')),forfait_amount:overtimeNum(val(r,'FORFAIT PERCEPITO'))});
 }
 if(!rows.length)throw new Error('Il file FIORELLA_Std_Forf non contiene righe di STORE MANAGER.');
 rows.skippedOtherRoles=otherRoles;
 return rows;
}
async function importOvertimeFile(file){if(!file||currentUser?.role!=='ADMIN')return false;try{const rows=await parseOvertimeWorkbook(file);if(!rows.length)throw new Error('Nessuna riga valida trovata nel file.');const periods=[...new Set(rows.map(x=>`${x.year}-${String(x.month).padStart(2,'0')}`))].sort();const sm=rows[0].source_kind==='SM_FORFAIT';
 if(sm){const n=new Set(rows.map(x=>`${x.store_name}|${x.employee_name}`.toUpperCase())).size;if(!confirm(`Importare gli straordinari delle STORE MANAGER da “${file.name}”?\n\nStraordinario cumulato da gennaio a ${periods.map(k=>{const [y,m]=k.split('-');return overtimeMonthLabel(y,m)}).join(', ')} · ${n} Store Manager.${rows.skippedOtherRoles?`\nRighe di altri ruoli ignorate: ${rows.skippedOtherRoles} (i loro straordinari arrivano dal file FR_MalStrInf).`:''}\n\nPer le SM dei negozi e dei mesi presenti lo straordinario viene sostituito con quello del file; malattia e infortunio restano quelli del file FR_MalStrInf.`))return false;
  const res=await window.agendaCloudApi.request('importStoreManagerOvertime',{source_filename:file.name,rows:rows.map(({source_kind,...x})=>x)});await loadOvertimeCheck(true);const miss=res.unmatched_stores||[];const rep=agendaUnmatchedStoreReport(miss);toast(`Straordinari SM importati · ${res.store_managers||0} Store Manager${res.merged_with_malstrinf!==undefined?` (${res.merged_with_malstrinf} abbinate al FR_MalStrInf)`:''} · cumulato fino a ${overtimePeriodsLabel(res.replaced_periods)}${rep.mine?` · ${rep.mine} negozi del distretto da allineare`:''}`,!!rep.mine);if(rep.mine){const own=agendaUnmatchedStoreReport(miss.filter(n=>agendaUnmatchedStoreReport([n]).mine));showModal('Import straordinari SM',`<p><strong>Import completato.</strong></p>${own.html}`)}return true}
 if(!confirm(`Importare “${file.name}”?\n\nPeriodo/i rilevati: ${periods.join(', ')}. Saranno sostituiti soltanto i negozi e i mesi presenti e riconosciuti, per ciascun DM. Lo straordinario delle Store Manager importato dal file FIORELLA_Std_Forf resta invariato.`))return false;const res=await window.agendaCloudApi.request('importStoreOvertimeCheck',{source_filename:file.name,rows});await loadOvertimeCheck(true);const miss=res.unmatched_stores||[];const nStores=(res.affected_dms||[]).reduce((t,x)=>t+(Number(x.stores)||0),0)||res.matched_stores||0;toast(`Import completato · ${res.imported_rows||0} righe · ${nStores} negozi${miss.length?` · ${miss.length} non associati`:''}`,!!miss.length);if(miss.length){const rep=agendaUnmatchedStoreReport(miss);showModal('Import straordinari',`<p><strong>Import completato.</strong></p>${rep.html}`)}return true}catch(err){toast(`${file.name}: ${err.message||'import straordinari non riuscito'}`,true);return false}}
/* Si possono selezionare i due file insieme (FR_MalStrInf e FIORELLA_Std_Forf): vengono importati uno dopo l'altro. */
async function importOvertimeFiles(files){for(const f of [...(files||[])])await importOvertimeFile(f)}


const ACTION_PLAN_MIROGLIO_LOGO='data:image/png;base64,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';

/* Pre-analisi YTD: le informazioni restano nella premessa esistente, senza nuove tabelle. */
const AP_YTD_DEF=[['sales','INCASSATO AC','€'],['salesD','INCASSATO AC vs AP','%'],['visD','INGRESSI AC vs AP','%'],['cr','CR AC','%'],['crD','D CR vs AP','%'],['upt','UPT AC',''],['uptD','D UPT vs AP','%'],['asp','ASP AC','€'],['aspD','D ASP vs AP','%'],['atv','ATV AC','€'],['atvD','D ATV vs AP','%'],['ms','MS AC','%'],['msD','D MS vs AP','%']];
function apYtdPremise(raw){return String(raw||'').replace(/\n?\[APYTD1:([A-Za-z0-9+/=]+)\]\s*$/,'').trimEnd()}
function apYtdPrevious(raw){const m=String(raw||'').match(/\[APYTD1:([A-Za-z0-9+/=]+)\]\s*$/);try{return m?JSON.parse(atob(m[1])):null}catch(_){return null}}
function apYtdParse(s,key=''){let v=String(s??'').replace(/[\u2212\u2012\u2013\u2014]/g,'-').replace(/\bEUR\b/gi,'').replace(/[€%\s']/g,'');if(!v)return NaN;if(v.includes(',')&&v.includes('.'))v=v.lastIndexOf(',')>v.lastIndexOf('.')?v.replace(/\./g,'').replace(',','.'):v.replace(/,/g,'');else if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');else if(/^[+-]?\d{1,3}(\.\d{3})+$/.test(v)&&(key==='sales'||key==='ms'||!key||(v.match(/\./g)||[]).length>1))v=v.replace(/\./g,'');return /^[+-]?\d+(\.\d+)?$/.test(v)?Number(v):NaN}
function apYtdRead(prefix='apy-'){return Object.fromEntries(AP_YTD_DEF.map(([k])=>[k,apYtdParse(document.getElementById(prefix+k)?.value,k)]))}
function apYtdValidation(v){
 if(!v)return 'Compila i KPI del periodo.';
 const invalid=AP_YTD_DEF.filter(([key])=>!Number.isFinite(v[key]));
 if(invalid.length)return 'Compila o correggi questi campi: '+invalid.map(x=>x[1]).join(', ')+'. Usa numeri e, per i decimali, la virgola o il punto.';
 if(v.sales<=0)return 'INCASSATO AC deve essere maggiore di zero.';
 if(v.atv<=0)return 'ATV AC deve essere maggiore di zero.';
 if(v.asp<=0)return 'ASP AC deve essere maggiore di zero.';
 if(v.upt<=0)return 'UPT AC deve essere maggiore di zero.';
 if(v.cr<=0||v.cr>100)return 'CR AC deve essere maggiore di 0% e non superare 100%.';
 if(v.ms<0)return 'MS AC non può essere negativo.';
 const deltas=['salesD','visD','crD','uptD','aspD','atvD','msD'];
 const out=deltas.find(k=>v[k]<=-100||v[k]>100000);
 if(out)return AP_YTD_DEF.find(x=>x[0]===out)[1]+': il delta percentuale deve essere maggiore di -100%.';
 if(v.cr/(1+v.crD/100)>100)return 'CR AP ricostruito supera il 100%: verifica CR AC e D CR vs AP.';
 return '';
}
/* MS in euro. MS = quota di scontrini con piu di un pezzo (57% = 57 scontrini
   su 100 multipli, 43 da un pezzo). Con UPT e MS si ricavano i pezzi medi di
   uno scontrino multiplo: k = (UPT - (1 - MS)) / MS. Uno scontrino singolo vale
   ASP, uno multiplo k x ASP: ogni scontrino che passa da singolo a multiplo
   aggiunge (k - 1) x ASP. L'impatto e' quindi
   (MS AC - MS AP) x scontrini AC x (k - 1) x ASP AC,
   a parita di scontrini, ASP e pezzi per scontrino multiplo (scenario
   indipendente come per gli altri KPI). msFrom/msTo in punti percentuali;
   k si ricava da kMs (di norma la MS AC) con l'UPT indicato (di norma l'AC). */
function apYtdMsImpact(v,ticketsAC,msFrom,msTo,kMs,uptRef){
 const m=(Number.isFinite(kMs)?kMs:msFrom)/100,upt=Number.isFinite(uptRef)?uptRef:v.upt;
 if(!(ticketsAC>0)||!(v.asp>0)||!Number.isFinite(msFrom)||!Number.isFinite(msTo))return null;
 const deltaTickets=(msTo-msFrom)/100*ticketsAC;
 if(!(m>0))return {value:0,k:null,extraPerTicket:0,singleAtv:v.asp,multiAtv:null,deltaTickets,consistent:true};
 const k=(upt-(1-m))/m,extra=Math.max(0,k-1)*v.asp;
 return {value:deltaTickets*extra,k,extraPerTicket:extra,singleAtv:v.asp,multiAtv:k*v.asp,deltaTickets,consistent:k>=2-1e-9};
}
function apYtdCalculate(v){
 if(apYtdValidation(v))return null;
  const factor=k=>1+v[k]/100,ticketsAC=v.sales/v.atv,visitsAC=ticketsAC/(v.cr/100),visitsAP=visitsAC/factor('visD'),crAP=v.cr/factor('crD'),ticketsAP=visitsAP*crAP/100,salesAP=v.sales/factor('salesD'),atvAP=v.atv/factor('atvD');
 if(crAP>100)return null;
 const levers=[['Gap incasso',Math.max(0,salesAP-v.sales)],['Ingressi',Math.max(0,visitsAP-visitsAC)*v.cr/100*v.atv],['CR',Math.max(0,crAP-v.cr)/100*visitsAC*v.atv],['UPT',Math.max(0,v.upt/factor('uptD')-v.upt)*ticketsAC*v.asp],['ASP',Math.max(0,v.asp/factor('aspD')-v.asp)*ticketsAC*v.upt],['ATV',Math.max(0,atvAP-v.atv)*ticketsAC],['MS',null]];
 const impacts=[
  ['INCASSATO',v.sales-salesAP,'ricavi'],
  ['INGRESSI',(visitsAC-visitsAP)*(v.cr/100)*v.atv,'ricavi'],
  ['CR',(v.cr-crAP)/100*visitsAC*v.atv,'ricavi'],
  ['UPT',(v.upt-v.upt/factor('uptD'))*ticketsAC*v.asp,'ricavi'],
  ['ASP',(v.asp-v.asp/factor('aspD'))*ticketsAC*v.upt,'ricavi'],
  ['ATV',(v.atv-atvAP)*ticketsAC,'ricavi'],
  ['MS',0,'ricavi']
 ];
 const msAP=v.ms/factor('msD'),uptAP=v.upt/factor('uptD');
 let ms;
 if(v.ms>0)ms=apYtdMsImpact(v,ticketsAC,msAP,v.ms,v.ms);
 else if(msAP>0){const base=apYtdMsImpact(v,ticketsAC,msAP,0,msAP,uptAP);ms=base&&{...base,k:null}}
 else ms=apYtdMsImpact(v,ticketsAC,0,0);
 if(ms){impacts[6][1]=ms.value;levers[6]=['MS',Math.max(0,-ms.value)]}
 return {ticketsAC,visitsAC,ticketsAP,visitsAP,salesAP,msAP,ms,levers,impacts,warning:Math.abs(ticketsAP*atvAP-salesAP)/salesAP>.03||Math.abs(v.upt*v.asp-v.atv)/v.atv>.03};
}
function apYtdMsExplain(v,d){
 const m=d&&d.ms;if(!m)return '';
 const pct=x=>Number(x).toLocaleString('it-IT',{maximumFractionDigits:1})+'%',capi=x=>Number(x).toLocaleString('it-IT',{maximumFractionDigits:2});
 if(m.k===null)return '<p class="apy-explain apy-ms-explain"><strong>MS in euro.</strong> Nessuno scontrino multiplo in AC'+(d.msAP>0?': rispetto all’AP ('+pct(d.msAP)+') mancano '+apYtdInt(-m.deltaTickets)+' scontrini multipli, '+apYtdEuro(m.extraPerTicket)+' in meno ciascuno: impatto '+apYtdEuro(m.value)+'.':'.')+'</p>';
 return '<p class="apy-explain apy-ms-explain"><strong>MS in euro.</strong> MS '+pct(v.ms)+' = '+pct(v.ms)+' degli scontrini con più di un pezzo, '+pct(100-v.ms)+' con un pezzo solo. Con UPT '+capi(v.upt)+' uno scontrino multiplo contiene in media '+capi(m.k)+' pezzi: ATV '+apYtdEuro(m.multiAtv)+' contro '+apYtdEuro(m.singleAtv)+' (= ASP) di uno scontrino singolo, cioè +'+apYtdEuro(m.extraPerTicket)+' per ogni scontrino che diventa multiplo. Rispetto all’AP (MS '+pct(d.msAP)+') gli scontrini multipli sono '+(m.deltaTickets>=0?'+':'')+apYtdInt(m.deltaTickets)+' su '+apYtdInt(d.ticketsAC)+': impatto '+(m.value>=0?'+':'')+apYtdEuro(m.value)+'.'+(m.consistent?'':' <span class="apy-warning-inline">Attenzione: con questo UPT uno scontrino multiplo avrebbe meno di 2 pezzi, quindi MS e UPT non sono coerenti: verifica i dati.</span>')+'</p>';
}
function apYtdEuro(x){return Number(x).toLocaleString('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0})}
function apYtdInt(x){return Math.round(x).toLocaleString('it-IT')}
function apYtdImpactChart(d){
 if(!d||!Array.isArray(d.impacts))return '<div class="apy-help">Inserisci dati validi per visualizzare il grafico.</div>';
 const max=Math.max(1,...d.impacts.map(x=>Math.abs(x[1])));
 return '<div class="apy-impact-chart" role="img" aria-label="Impatto economico per KPI: verde sopra lo zero, rosso sotto">'+d.impacts.map(([label,value,unit])=>{
  const magnitude=Math.max(0,Math.min(100,100*Math.abs(value)/max)),amount=(value>0?'+':'')+apYtdEuro(value);
  return '<div class="apy-impact-col '+(value<0?'negative':value>0?'positive':'neutral')+'" aria-label="'+esc(label+': '+amount+(unit==='ms'?' (variazione MS)':''))+'">'
   +'<div class="apy-impact-up">'+(value>0?'<span class="apy-impact-bar positive" style="height:'+magnitude.toFixed(2)+'%"></span>':'')+'</div>'
   +'<div class="apy-impact-baseline"></div>'
   +'<div class="apy-impact-down">'+(value<0?'<span class="apy-impact-bar negative" style="height:'+magnitude.toFixed(2)+'%"></span>':'')+'</div>'
   +'<div class="apy-impact-value">'+amount+'</div><div class="apy-impact-name">'+esc(label)+'</div></div>';
 }).join('')+'</div>';
}
/* STEP 04: sotto ogni grafico il recap dei valori inseriti nelle maschere di analisi
   (KPI, INCASSO, INGRESSI) con il delta vs AP e il valore AP ricostruito. */
function apYtdRecapHtml(v,calc){
 if(!calc)return '<p class="apy-recap-empty">Valori di analisi incompleti: completa la maschera per vedere il recap.</p>';
 const ap=k=>v[k]/(1+v[k+'D']/100),eur2=x=>Number(x).toLocaleString('it-IT',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2}),pc=x=>Number(x).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+'%',n2=x=>Number(x).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
 const d=x=>{const n=Number(x)||0;return '<td class="apy-recap-d '+(n>0?'is-up':n<0?'is-down':'')+'">'+(n>0?'+':n<0?'−':'±')+Math.abs(n).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+'%</td>'};
 const rows=[['INCASSO',apYtdEuro(v.sales),v.salesD,apYtdEuro(calc.salesAP)],['INGRESSI',apYtdInt(calc.visitsAC),v.visD,apYtdInt(calc.visitsAP)],['CR',pc(v.cr),v.crD,pc(ap('cr'))],['UPT',n2(v.upt),v.uptD,n2(ap('upt'))],['ASP',eur2(v.asp),v.aspD,eur2(ap('asp'))],['ATV',eur2(v.atv),v.atvD,eur2(ap('atv'))],['MS',pc(v.ms),v.msD,pc(ap('ms'))]];
 return '<table class="apy-recap"><thead><tr><th>KPI</th><th>AC</th><th>vs AP</th><th>AP</th></tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+r[0]+'</th><td>'+esc(r[1])+'</td>'+d(r[2])+'<td>'+esc(r[3])+'</td></tr>').join('')+'</tbody></table><p class="apy-recap-note">Ingressi e valori AP ricostruiti dai valori inseriti.</p>';
}
function apYtdReviewCharts(){
 const hosts=[document.getElementById('ap-review-charts'),document.getElementById('ap-objectives-charts')].filter(Boolean);if(!hosts.length)return;
 const data=[['YTD · Come sta andando l’anno?',apYtdRead()],['PERIODO ACTION PLAN · Confronto AP',apYtdRead('app-')]].map(([t,v])=>[t,v,apYtdCalculate(v)]);
 const charts=recap=>data.map(([title,v,calc])=>'<section class="apy-review-card"><h4>'+esc(title)+'</h4><p class="apy-review-caption">Impatto economico del delta KPI rispetto ad AP</p>'+apYtdImpactChart(calc)+(recap?apYtdRecapHtml(v,calc):'')+'</section>').join('');
 hosts.forEach(host=>host.innerHTML=charts(host.id==='ap-objectives-charts'));
}
function apYtdRender(prefix='apy-'){
 const v=apYtdRead(prefix),reason=apYtdValidation(v),d=reason?null:apYtdCalculate(v),target=document.getElementById(prefix+'output'),next=document.getElementById(prefix+'next');if(next)next.disabled=!d;if(!target)return;
 for(const [key] of AP_YTD_DEF){const field=document.getElementById(prefix+key)?.closest('.apy-field');if(field){field.classList.toggle('positive',key.endsWith('D')&&v[key]>0);field.classList.toggle('negative',key.endsWith('D')&&v[key]<0)}}
 if(!d){target.innerHTML='<p class="apy-help" role="status">'+esc(reason||'Verifica i valori inseriti: non è possibile ricostruire i KPI AP.')+'</p>';return}
 target.innerHTML='<div class="apy-summary"><div><small>INCASSATO AP RICOSTRUITO</small><strong>'+apYtdEuro(d.salesAP)+'</strong></div>'+[['SCONTRINI AC',d.ticketsAC],['SCONTRINI AP',d.ticketsAP],['INGRESSI AC',d.visitsAC],['INGRESSI AP',d.visitsAP]].map(x=>'<div><small>'+x[0]+'</small><strong>'+apYtdInt(x[1])+'</strong></div>').join('')+'</div><h4>Impatto economico del delta KPI rispetto ad AP</h4>'+apYtdImpactChart(d)+'<p class="apy-explain">Verde sopra lo zero: incremento · Rosso sotto lo zero: decremento. Ogni KPI è uno scenario controfattuale indipendente sui volumi AC: gli impatti non si sommano.</p>'+apYtdMsExplain(v,d)+(d.warning?'<p class="apy-warning">Attenzione: i KPI inseriti non ricostruiscono valori coerenti entro il 3%. Verifica periodo e arrotondamenti.</p>':'');
 if(typeof apFitActionPlanStage==='function')requestAnimationFrame(apFitActionPlanStage);
}
/* Adatta un solo step per volta all'altezza reale della maschera. Layout leggibile
   prima di tutto: sotto la soglia minima lo scroll rimane disponibile per accessibilità. */
function apFitActionPlanStage(){
 const body=document.querySelector('#modalRoot .modal:has(#actionPlanForm) .modal-body');
 const step=[document.getElementById('ap-details-step'),document.getElementById('apy-pre'),document.getElementById('app-period-analysis'),document.getElementById('apy-plan-stage'),document.getElementById('ap-objectives-page')].find(x=>x&&!x.classList.contains('hidden'));
 if(!body||!step)return;
 /* A piena pagina niente riduzione: si scorre. */
 if(body.closest('.modal.ap-fullpage')){step.style.zoom='1';body.style.overflowY='auto';return}
 step.style.zoom='1';body.style.overflowY='hidden';
 const natural=step.scrollHeight,available=Math.max(100,body.clientHeight-5),ratio=natural>0?Math.min(1,available/natural):1;
 // Ridurre oltre questo limite renderebbe il testo illeggibile, soprattutto su mobile.
 const zoom=Math.max(.72,ratio);step.style.zoom=String(Math.round(zoom*1000)/1000);
 body.style.overflowY=step.getBoundingClientRect().height>body.getBoundingClientRect().height+2?'auto':'hidden';
}
if(typeof window!=='undefined'&&!window.__apFitActionPlanResize){window.__apFitActionPlanResize=true;window.addEventListener('resize',()=>{if(document.getElementById('actionPlanForm'))requestAnimationFrame(apFitActionPlanStage)});}
function apYtdSetup(plan){
 if(currentUser?.role!=='STORE'&&!(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'))return;
 const form=document.getElementById('actionPlanForm');if(!form)return;
 // L'ultimo step contiene il modulo Action Plan esistente senza duplicare i suoi campi.
 const stage=document.createElement('div');stage.id='apy-plan-stage';stage.className='apy-step hidden';
 while(form.firstChild)stage.append(form.firstChild);
 const details=document.createElement('div');details.id='ap-details-step';details.className='apy-step';
 const planFields=stage.querySelector('.action-plan-modal-grid');
 if(planFields){
  details.append(planFields);
  const analysisField=planFields.querySelector('label.full');
  if(analysisField){
   const analysisGrid=document.createElement('div');analysisGrid.className='action-plan-modal-grid';
   analysisGrid.append(analysisField);
   stage.insertBefore(analysisGrid,stage.querySelector('.action-obj-section'));
  }
 }
 const dm=currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM';
 if(dm){
  const stores=(app?.stores||[]).filter(x=>x.active).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'it'));
  const selector=document.createElement('label');selector.className='ap-details-store';
  selector.innerHTML='<span>NEGOZIO</span><select id="apDetailsStore" required><option value="">Seleziona negozio</option>'+stores.map(store=>'<option value="'+esc(store.id)+'"'+(String(store.id)===String(actionPlanDraftStoreId)?' selected':'')+'>'+esc((store.code||'—')+' · '+store.name)+'</option>').join('')+'</select>';
  details.prepend(selector);
  if(plan?.plan_id)selector.querySelector('select').disabled=true;
  selector.querySelector('select').onchange=e=>{actionPlanDraftStoreId=String(e.target.value||'');};
 }
 const pre=document.createElement('div');pre.id='apy-pre';pre.className='apy-step hidden';
 const period=document.createElement('div');period.id='app-period-analysis';period.className='apy-step hidden';
 const saved=apYtdPrevious(plan?.premise)||{},periodSaved=saved.period&&typeof saved.period==='object'?saved.period:{};
 const groups=[['01','Risultato economico',['sales','salesD']],['02','Traffico e conversione',['visD','cr','crD']],['03','Qualità dello scontrino',['upt','uptD','asp','aspD','atv','atvD','ms','msD']]];
 const fields=(keys,prefix,values)=>keys.map(k=>{
  const f=AP_YTD_DEF.find(x=>x[0]===k),isDelta=k.endsWith('D'),val=Number.isFinite(Number(values[k]))&&values[k]!==''&&values[k]!=null?Number(values[k]).toLocaleString('it-IT',{maximumFractionDigits:2}):'';
  return '<label class="apy-field"><span>'+f[1]+'</span><div><input type="text" inputmode="decimal" autocomplete="off" data-apy-input id="'+prefix+k+'" value="'+esc(val)+'" placeholder="'+(isDelta?'+/- 0,0':'0,00')+'"><b>'+f[2]+'</b></div></label>';
 }).join('');
 const body=(prefix,values)=>groups.map(g=>'<section class="apy-panel'+(g[0]==='02'?' apy-panel-traffic':'')+'"><h4><span>'+g[0]+'</span>'+g[1]+'</h4><div class="apy-grid">'+fields(g[2],prefix,values)+'</div></section>').join('')+
  '<section class="apy-panel"><h4><span>04</span>Impatto economico</h4><div id="'+prefix+'output" aria-live="polite"></div></section>';
 pre.innerHTML='<header class="apy-hero"><small>STEP 02 / 04 · PRE-ANALISI YTD</small><h3>PARTIAMO DAI NUMERI - Come sta andando l’anno?</h3><p>Inserisci i 13 indicatori YTD riferiti allo stesso periodo. Il grafico si aggiorna in tempo reale.</p><p class="apy-source-caption">I dati devono essere estratti da REPORT STORE REVIEW da inizio anno fino alla fine dell’ultimo mese consolidato.</p></header>'
 +body('apy-',saved)
 +'<footer class="apy-footer"><button type="button" class="btn apy-back-button" id="apy-details-back">← DATI ACTION PLAN</button><p>Delta % rispetto ad AP, non differenze in punti percentuali. Le stime sono scenari indipendenti, non sommabili.</p><button type="button" class="btn primary" id="apy-next" disabled>CONTINUA ALL’ANALISI PERIODO →</button></footer>';
 period.innerHTML='<header class="apy-hero apy-period-hero"><small>STEP 03 / 04 · DATI STESSO PERIODO AP DELL’ACTION PLAN</small><h3>Com’è andato lo scorso anno il periodo che andiamo ad affrontare?</h3><p>Inserisci i KPI AC e i rispettivi delta vs AP del periodo Action Plan: il sistema ricostruisce i valori AP usando le formule inverse. Non vengono copiati i valori YTD.</p><p class="apy-period-reference">Periodo selezionato: <strong id="app-period-name"></strong></p></header>'
 +body('app-',periodSaved)
 +'<footer class="apy-footer"><button type="button" class="btn apy-back-button" id="app-back">← TORNA ALL’ANALISI YTD</button><p>Il grafico riguarda solo il periodo Action Plan. Le opportunità di incasso sono indipendenti e non devono essere sommate.</p><button type="button" class="btn primary" id="app-next" disabled>CONTINUA ALL’ANALISI →</button></footer>';
 const intro=document.createElement('header');intro.className='apy-hero';
 intro.innerHTML='<small>STEP 04 / 04 · ACTION PLAN · ANALISI</small><h3>Dall’analisi all’azione.</h3><p>Rivedi i due grafici e descrivi le evidenze nell’ANALISI prima di procedere agli obiettivi.</p><button type="button" class="btn" id="apy-back">← TORNA ALL’ANALISI PERIODO</button>';
 stage.prepend(intro);
 const review=document.createElement('div');review.id='ap-review-charts';review.className='apy-review-charts';intro.after(review);
 const objectivePage=document.createElement('div');objectivePage.id='ap-objectives-page';objectivePage.className='apy-step hidden';
 objectivePage.innerHTML='<header class="apy-hero"><small>STEP 04 / 04 · ACTION PLAN · OBIETTIVI</small><h3>Obiettivi e monitoraggio</h3><p>Per ogni obiettivo: KPI e target, azioni con il loro COME e fino a 3 strumenti, poi CHECK e alert. Dal box dell’obiettivo usa EFFETTUA CHECK.</p></header><div id="ap-objectives-charts" class="apy-review-charts"></div>';
 const section=stage.querySelector('.action-obj-section');if(section)objectivePage.append(section);
 objectivePage.insertAdjacentHTML('beforeend','<footer class="apy-footer"><button type="button" class="btn apy-back-button" id="ap-objectives-back">← TORNA ALL’ANALISI</button></footer>');
 const actionButtons=stage.querySelector('.modal-actions');if(actionButtons)objectivePage.append(actionButtons);
 /* TORNA ALL'ANALISI nella stessa barra dei pulsanti di salvataggio: due barre fisse in basso si sovrapponevano */
 if(actionButtons){const backBtn=objectivePage.querySelector('#ap-objectives-back'),oldFooter=backBtn?.closest('.apy-footer');if(backBtn){actionButtons.prepend(backBtn);oldFooter?.remove()}}
 const nextAnalysis=document.createElement('footer');nextAnalysis.className='apy-footer';nextAnalysis.innerHTML='<button type="button" class="btn primary" id="ap-open-objectives">OBIETTIVI →</button>';stage.append(nextAnalysis);
 details.insertAdjacentHTML('afterbegin','<header class="apy-hero"><small>STEP 01 / 04 · DATI ACTION PLAN</small><h3>Informazioni iniziali dell’Action Plan</h3><p>Definisci il negozio, la data di inserimento, l’anno e il periodo di riferimento prima di passare all’analisi.</p></header>');
 details.insertAdjacentHTML('beforeend','<footer class="apy-footer"><button type="button" class="btn primary" id="ap-details-next">CONTINUA · PARTIAMO DAI NUMERI →</button></footer>');
 form.classList.add('apy-workflow');form.append(details,pre,period,stage,objectivePage);
 /* Barra superiore a piena pagina: avanzamento dei 4 step e dati del piano. */
 const stepper=document.createElement('nav');stepper.className='ap-stepper';stepper.setAttribute('aria-label','Avanzamento Action Plan');
 const STEPS=[['01','Dati Action Plan',[0]],['02','Pre-analisi YTD',[1]],['03','Periodo AP',[2]],['04','Analisi e obiettivi',[3,4]]];
 stepper.innerHTML='<ol>'+STEPS.map((x,i)=>'<li data-ap-stepper="'+i+'"><button type="button" data-ap-step-go="'+x[2][0]+'"><span>'+x[0]+'</span><b>'+x[1]+'</b></button></li>').join('')+'</ol><div class="ap-plan-chips" id="apPlanChips"></div>';
 form.prepend(stepper);
 let currentStep=0;
 const updateStepper=step=>{currentStep=step;STEPS.forEach((x,i)=>{const li=stepper.querySelector('[data-ap-stepper="'+i+'"]'),on=x[2].includes(step),done=Math.max(...x[2])<step;li.classList.toggle('is-active',on);li.classList.toggle('is-done',done);li.querySelector('button').disabled=!done});
  const st=actionPlanStore(actionPlanDraftStoreId)||{},d=document.getElementById('apDate')?.value,e=document.getElementById('apEndDate')?.value,chips=[(st.code?st.code+' · ':'')+(st.name||''),String(document.getElementById('apFraction')?.value||'')+' '+String(document.getElementById('apYear')?.value||''),d?'Inizio '+fmtDmy(d):'',e?'Fine '+fmtDmy(e):'',plan?.closed?'CHIUSO':plan?.is_draft?'BOZZA':''].filter(x=>String(x).trim());
  const box=document.getElementById('apPlanChips');if(box)box.innerHTML=chips.map(c=>'<span'+(c==='CHIUSO'?' class="is-closed"':c==='BOZZA'?' class="is-draft"':'')+'>'+esc(c)+'</span>').join('')};
 stepper.querySelectorAll('[data-ap-step-go]').forEach(b=>b.onclick=()=>{const t=Number(b.dataset.apStepGo);if(t<currentStep&&!document.querySelector('#actionObjectiveEditor .ap-guided-objective'))showStep(t)});
 const setPeriodName=()=>{const el=document.getElementById('app-period-name');if(el)el.textContent=String(document.getElementById('apYear')?.value||'—')+' · '+String(document.getElementById('apFraction')?.value||'—')};
 const showStep=step=>{
  details.classList.toggle('hidden',step!==0);pre.classList.toggle('hidden',step!==1);
  period.classList.toggle('hidden',step!==2);stage.classList.toggle('hidden',step!==3);objectivePage.classList.toggle('hidden',step!==4);
  if(step===1)apYtdRender();
  if(step===2){setPeriodName();apYtdRender('app-')}
  if(step===3||step===4)apYtdReviewCharts();
  updateStepper(step);document.querySelector('#modalRoot .modal.ap-fullpage .modal-body')?.scrollTo?.({top:0});
  requestAnimationFrame(apFitActionPlanStage);
 };
 const detailsNext=document.getElementById('ap-details-next');
 detailsNext.onclick=()=>{
  const store=dm?String(document.getElementById('apDetailsStore')?.value||''):String(currentUser?.store_id||'');
  if(!store){toast('Seleziona il negozio.',true);return}
  if(dm&&!(app?.stores||[]).some(x=>String(x.id)===store&&x.active)){toast('Negozio non autorizzato.',true);return}
  const fields=[document.getElementById('apDate'),document.getElementById('apYear'),document.getElementById('apFraction'),document.getElementById('apEndDate')].filter(Boolean);
  if(fields.some(field=>!field.checkValidity())){fields.find(field=>!field.checkValidity())?.reportValidity();return}
  const endEl=document.getElementById('apEndDate');if(endEl?.value&&endEl.value<document.getElementById('apDate').value){toast('La data di fine non può essere precedente alla data di inserimento.',true);endEl.focus();return}
  actionPlanDraftStoreId=store;
  showStep(1);
 };
 document.getElementById('apy-details-back').onclick=()=>showStep(0);
 pre.querySelectorAll('[data-apy-input]').forEach(el=>{el.addEventListener('input',()=>apYtdRender());el.addEventListener('change',()=>apYtdRender())});
 period.querySelectorAll('[data-apy-input]').forEach(el=>{el.addEventListener('input',()=>apYtdRender('app-'));el.addEventListener('change',()=>apYtdRender('app-'))});
 document.getElementById('apy-next').onclick=()=>{if(!apYtdCalculate(apYtdRead()))return;showStep(2)};
 document.getElementById('app-back').onclick=()=>showStep(1);
 document.getElementById('app-next').onclick=()=>{if(!apYtdCalculate(apYtdRead('app-')))return;showStep(3)};
 document.getElementById('apy-back').onclick=()=>showStep(2);
 document.getElementById('ap-open-objectives').onclick=()=>{if(!document.getElementById('apPremise')?.value.trim()){toast('Compila ANALISI prima di procedere.',true);document.getElementById('apPremise')?.focus();return}showStep(4)};
 document.getElementById('ap-objectives-back').onclick=()=>{if(!document.querySelector('#actionObjectiveEditor .ap-guided-objective'))showStep(3)};
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-apy-input]'))e.preventDefault()});
 setPeriodName();apYtdRender();apYtdRender('app-');
 /* Un Action Plan gia' salvato si apre direttamente su STEP 04 · OBIETTIVI. */
 const startStep=plan?.plan_id&&!plan.is_draft&&apYtdCalculate(apYtdRead('app-'))&&String(document.getElementById('apPremise')?.value||'').trim()?4:0;
 showStep(startStep);
}

function actionPlanStore(id){return app?.stores?.find(x=>String(x.id)===String(id))||null}
function actionPlanStoreLabel(id){const st=actionPlanStore(id);return st?`${st.code||'—'} · ${st.name}`:'Negozio'}
function actionPlanPct(a,b){return Number(b)>0?Number(a||0)/Number(b)*100:0}
function actionPlanPctFmt(v){return `${(Number(v)||0).toFixed(1)}%`}
function actionPlanStatusKey(status){const s=String(status||'IN_PROGRESS').toUpperCase();return s==='ACHIEVED'?'ACHIEVED':s==='NOT_ACHIEVED'?'NOT_ACHIEVED':'IN_PROGRESS'}
function actionPlanStatusLabel(status){const s=actionPlanStatusKey(status);return s==='ACHIEVED'?'Raggiunto':s==='NOT_ACHIEVED'?'Non Raggiunto':'In corso'}
function actionPlanStatusClass(status){const s=actionPlanStatusKey(status);return s==='ACHIEVED'?'achieved':s==='NOT_ACHIEVED'?'not-achieved':'in-progress'}
function actionPlanPeriodLabel(p){return `${p.period_year||''} ${p.period_fraction||''}`.trim()}
function refreshActionPlanPeriodChoices(id,plans){const dl=document.getElementById(id);if(!dl)return;const periods=new Set(['Q1','Q2','Q3','Q4','H1','H2']);(plans||[]).forEach(p=>{const fraction=String(p.period_fraction||'').trim().toUpperCase();if(fraction)periods.add(fraction)});dl.innerHTML=[...periods].sort((a,b)=>a.localeCompare(b,'it',{numeric:true})).map(x=>'<option value="'+esc(x)+'"></option>').join('')}
function initActionPlanControls(){
 const stores=(app?.stores||[]).filter(x=>x.active).slice().sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name));
 const storeSel=$('#actionPlanStoreFilter');if(storeSel){const prev=storeSel.value;storeSel.innerHTML='<option value="">Tutti i negozi</option>'+stores.map(s=>`<option value="${s.id}">${esc(s.code||'—')} · ${esc(s.name)}</option>`).join('');if([...storeSel.options].some(o=>o.value===prev))storeSel.value=prev;const addDm=$('#newActionPlanDmBtn');if(addDm)addDm.disabled=false}
 const years=new Set([new Date().getFullYear()]);(actionPlanCache?.plans||[]).forEach(p=>years.add(Number(p.period_year)));const yearSel=$('#actionPlanReportYear');if(yearSel){const prev=yearSel.value;yearSel.innerHTML='<option value="">Tutti</option>'+[...years].filter(Boolean).sort((a,b)=>b-a).map(y=>`<option value="${y}">${y}</option>`).join('');if([...yearSel.options].some(o=>o.value===prev))yearSel.value=prev}
 const regs=[...new Set(stores.map(s=>s.region).filter(Boolean))].sort();const regSel=$('#actionPlanReportRegion');if(regSel){const prev=regSel.value;regSel.innerHTML='<option value="">Tutte le regioni</option>'+regs.map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join('');if([...regSel.options].some(o=>o.value===prev))regSel.value=prev}
 refreshActionPlanPeriodChoices('actionPlanPeriodChoices',actionPlanCache?.plans||[]);
 syncActionPlanReportStoreOptions();
}
function syncActionPlanReportStoreOptions(){const sel=$('#actionPlanReportStore');if(!sel)return;const prev=sel.value,region=$('#actionPlanReportRegion')?.value||'';const stores=(app?.stores||[]).filter(s=>s.active&&(!region||s.region===region)).sort((a,b)=>a.name.localeCompare(b.name));sel.innerHTML='<option value="">Tutti i negozi</option>'+stores.map(s=>`<option value="${s.id}">${esc(s.code||'—')} · ${esc(s.name)}</option>`).join('');if([...sel.options].some(o=>o.value===prev))sel.value=prev}
let actionPlanLoadSequence=0;
async function loadActionPlans(force=false){const seq=++actionPlanLoadSequence;try{const data=await window.agendaCloudApi.request('getActionPlans',{__force:force});if(seq!==actionPlanLoadSequence)return;actionPlanCache=data;initActionPlanControls();renderActionPlans();apUpdateAlertBadge()}catch(err){if(seq===actionPlanLoadSequence)toast(err.message||'Impossibile caricare gli Action Plan',true)}}
/* Tabella Action Plan: una sola implementazione per i profili DM, NEGOZIO e RM.
   Il profilo RM e' in sola consultazione, quindi non ha il tasto Apri: tutto il
   resto, colonne e righe, deve restare identico a quello che vede il DM. */
/* ACTION PLAN · LISTA RECAP (richiesta 10/12/2026). Ogni piano e' una scheda:
   stato (IN CORSO / DA CHIUDERE / CHIUSO / BOZZA), tempo trascorso fra inserimento
   e fine, obiettivi con KPI di partenza, target ed esito, luci dell'ultimo CHECK,
   alert in arrivo o scaduti, avanzamento sugli OBJ attivi e tasti in fondo.
   Stessa scheda per DM, NEGOZIO e RM (per l'RM senza il tasto APRI). */
function apRecapToday(){return typeof apToday==='function'?apToday():new Date().toISOString().slice(0,10)}
function apRecapDays(a,b){const x=Date.parse(String(a||'')+'T12:00:00Z'),y=Date.parse(String(b||'')+'T12:00:00Z');return Number.isFinite(x)&&Number.isFinite(y)?Math.round((x-y)/86400000):null}
function apRecapAmount(n,u){if(n===null||n===undefined||n===''||!Number.isFinite(Number(n)))return '—';return Number(n).toLocaleString('it-IT',{maximumFractionDigits:2})+(u==='€'?' €':u==='%'?'%':u==='capi/scontrino'?' pz':u==='ingressi'?'':'')}
function apPlanInsight(p,today=apRecapToday()){
 const objs=Array.isArray(p?.objectives)?p.objectives:[],meta=o=>typeof apGuidedMeta==='function'?(apGuidedMeta(o?.notes)||{}):{};
 const isOff=o=>typeof apObjDisabled==='function'&&!!apObjDisabled(o),active=objs.filter(o=>!isOff(o));
 const tot=objs.length?active.length:Number(p?.objective_count)||0,ach=objs.length?active.filter(o=>actionPlanStatusKey(o.status)==='ACHIEVED').length:Number(p?.achieved_count)||0;
 const closed=new Map((Array.isArray(p?.close_results)?p.close_results:[]).map(r=>[String(r.objective_id),r])),byStore=new Map((Array.isArray(p?.store_results)?p.store_results:[]).map(r=>[String(r.objective_id),r]));
 let alertsDue=0,nextAlert='',lastCheck='',checks=0;
 const rows=objs.map((o,i)=>{
  const m=meta(o),def=typeof AP_GUIDED_KPIS!=='undefined'?AP_GUIDED_KPIS.find(k=>k.id===m.kpi):null,off=isOff(o);
  const alerts=(typeof apAlertsActive==='function'?apAlertsActive(m.alerts):(Array.isArray(m.alerts)?m.alerts:[])).filter(a=>a&&a.date).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const next=alerts.find(a=>a.date>=today),lastDue=alerts.filter(a=>a.date<today).pop(),due=!off&&!p?.closed&&!next&&!!lastDue;
  const cks=(Array.isArray(m.checks)?m.checks:[]).filter(c=>c&&c.date&&c.saved!==false).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))),last=cks[0]||null;
  if(!off){checks+=cks.length;if(due)alertsDue++;if(next&&!p?.closed&&(!nextAlert||next.date<nextAlert))nextAlert=next.date;if(last&&last.date>lastCheck)lastCheck=last.date}
  const r=closed.get(String(o.objective_id))||(!p?.closed?byStore.get(String(o.objective_id)):null),final=r&&r.final_value!==''&&r.final_value!==null&&r.final_value!==undefined&&Number.isFinite(Number(r.final_value))?Number(r.final_value):null;
  const target=m.target===''||m.target===null||m.target===undefined?null:Number(m.target),ac=Number.isFinite(Number(m.ac))&&m.ac!==''&&m.ac!==null?Number(m.ac):null;
  const dl=final!==null&&typeof apCloseDelta==='function'?apCloseDelta(final,target):{delta:null,pct:null},esito=final!==null&&typeof apCloseEsito==='function'?apCloseEsito(dl.pct):null;
  const lights={GREEN:0,YELLOW:0,RED:0};(last?.rows||[]).forEach(x=>{if(lights[x.light]!==undefined)lights[x.light]++});
  return {o,i,off,def,ac,target,final,delta:dl.delta,esito,status:off?'disabled':actionPlanStatusClass(o.status),label:off?'Disattivato':actionPlanStatusLabel(o.status),next,lastDue,due,last,lights,checks:cks.length,storeFinal:!p?.closed&&!!byStore.get(String(o.objective_id))};
 });
 const start=String(p?.plan_date||''),end=String(p?.end_date||''),span=start&&end?apRecapDays(end,start):null,elapsed=start?apRecapDays(today,start):null,left=end?apRecapDays(end,today):null;
 const state=p?.is_draft?'draft':p?.closed?'closed':end&&end<=today?'due':'open';
 const timePct=p?.closed?100:span&&span>0&&elapsed!==null?Math.max(0,Math.min(100,elapsed/span*100)):null;
 return {tot,ach,pct:actionPlanPct(ach,tot),rows,state,alertsDue,nextAlert,lastCheck,checks,span,elapsed,left,timePct,storeEsito:!!p?.store_esito_at};
}
const AP_RECAP_STATE={open:'IN CORSO',due:'DA CHIUDERE',closed:'CHIUSO',draft:'BOZZA'};
function apRecapTimeLabel(p,x){
 if(p.closed)return 'Chiuso il '+fmtDmy(p.close_date||'')+(p.closed_by?' da '+p.closed_by:'');
 if(p.is_draft)return 'Bozza in compilazione';
 if(x.left===null)return 'Data di fine non indicata';
 if(x.left<0)return 'Scaduto da '+Math.abs(x.left)+(Math.abs(x.left)===1?' giorno':' giorni')+': da chiudere';
 if(x.left===0)return 'Termina oggi';
 return (x.elapsed!==null&&x.span?'Giorno '+Math.max(0,Math.min(x.span,x.elapsed))+' di '+x.span+' · ':'')+x.left+(x.left===1?' giorno':' giorni')+' alla fine';
}
function apRecapObjHtml(r){
 const d=r.def,kpi=d?'<span class="ap-recap-kpi"><b>'+esc(d.label)+'</b> '+esc(apRecapAmount(r.ac,d.unit))+' <i aria-hidden="true">→</i> <b>'+esc(apRecapAmount(r.target,d.unit))+'</b>'+(r.final!==null?' <span class="ap-recap-final ap-recap-esito-'+esc(r.esito?.cls||'na')+'" title="'+esc((r.storeFinal?'Consolidato del negozio · ':'Consolidato · ')+(r.esito?.label||''))+'">'+esc(r.esito?.emoji||'')+' '+esc(apRecapAmount(r.final,d.unit))+'</span>':'')+'</span>':'';
 const lights=r.last?'<span class="ap-recap-lights" title="Ultimo CHECK '+esc(fmtDmy(r.last.date))+'">'+['GREEN','YELLOW','RED'].map(k=>'<i class="l-'+k.toLowerCase()+(r.lights[k]?'':' is-zero')+'">'+r.lights[k]+'</i>').join('')+'</span>':'';
 const alert=r.off?'':r.due?'<span class="ap-recap-tag is-alert" title="'+esc(r.lastDue?.next_steps||'')+'">⏰ alert scaduto '+esc(fmtDmy(r.lastDue.date))+'</span>':r.next?'<span class="ap-recap-tag" title="'+esc(r.next?.next_steps||'')+'">⏰ '+esc(fmtDmy(r.next.date))+'</span>':'';
 return '<li class="ap-recap-obj is-'+esc(r.status)+'"><span class="obj-index">'+(r.i+1)+'</span><div class="ap-recap-obj-body"><span class="ap-recap-obj-text">'+esc(r.o.objective_text||'—')+'</span><span class="ap-recap-obj-meta">'+kpi+lights+alert+'</span></div><span class="ap-recap-obj-state">'+esc(r.label)+'</span></li>';
}
function actionPlanTableMarkup(rows,opts){
 opts=opts||{};const storeColumn=!!opts.storeColumn,storeLabel=opts.storeLabel||actionPlanStoreLabel,premiseHead=opts.premiseHead||'Premessa',draft=!!opts.draftBadge,canOpen=opts.canOpen!==false,today=apRecapToday();
 rows=(rows||[]).slice().sort((a,b)=>String(b.plan_date||'').localeCompare(String(a.plan_date||''))||(storeColumn?String(storeLabel(a.store_id,a)).localeCompare(String(storeLabel(b.store_id,b)),'it',{numeric:true}):0)||String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
 return '<div class="ap-recap-list">'+rows.map(p=>{
  const x=apPlanInsight(p,today),mine=()=>!p.admin_id||String(p.admin_id)===String(currentUser?.admin_id||''),premise=apYtdPremise(p.premise);
  const state=draft&&p.is_draft?'draft':x.state==='draft'?'open':x.state;
  const badges='<span class="ap-recap-state is-'+state+'">'+esc(AP_RECAP_STATE[state])+(state==='closed'&&p.close_date?' '+esc(fmtDmy(p.close_date)):'')+'</span>'
   +(x.alertsDue?'<span class="ap-recap-badge is-alert">'+x.alertsDue+(x.alertsDue===1?' alert scaduto':' alert scaduti')+'</span>':'')
   +(x.storeEsito&&!p.closed?'<span class="ap-recap-badge is-info">esito negozio inserito</span>':'');
  const pct=Math.min(100,Math.max(0,x.pct));
  const actions=(canOpen?'<button class="btn small" data-action-plan-open="'+p.plan_id+'">APRI</button>':'')
   +(p.closed?'<button type="button" class="btn small" data-action-plan-esito="'+p.plan_id+'">ESITO</button>':opts.canClose&&!p.is_draft&&mine()?'<button type="button" class="btn small primary" data-action-plan-close="'+p.plan_id+'">CHIUDI ACTION PLAN</button>':opts.canStoreEsito&&!p.is_draft?'<button type="button" class="btn small primary" data-action-plan-store-esito="'+p.plan_id+'" title="'+(p.store_esito_at?'Esito già inserito: puoi aggiornarlo finché il DM non chiude':'Inserisci consolidati e note del negozio')+'">COMPILA ESITO</button>':'')
   +'<button type="button" class="btn small action-plan-pdf-btn" data-action-plan-pdf="'+p.plan_id+'">CREA PDF</button>'
   +(p.closed&&opts.canClose&&mine()?'<button type="button" class="btn small danger" data-action-plan-delete="'+p.plan_id+'">ELIMINA</button>':'');
  return '<article class="ap-recap-card is-'+state+'" data-ap-recap="'+esc(p.plan_id)+'" data-ap-recap-state="'+state+'"'+(x.alertsDue?' data-ap-recap-alert="1"':'')+'>'
   +'<div class="ap-recap-main"><header class="ap-recap-head"><div class="ap-recap-title">'+(storeColumn?'<h4>'+esc(storeLabel(p.store_id,p))+'</h4>':'')+'<span class="ap-recap-period">'+esc(actionPlanPeriodLabel(p))+'</span></div><div class="ap-recap-badges">'+badges+'</div></header>'
   +'<div class="ap-recap-dates"><span>Inserito <b>'+esc(p.plan_date?fmtDmy(p.plan_date):'—')+'</b></span><span>Fine <b>'+esc(p.end_date?fmtDmy(p.end_date):'—')+'</b></span>'+(p.owner?'<span>Owner <b>'+esc(p.owner)+'</b></span>':'')+'</div>'
   +'<div class="ap-recap-time is-'+state+'"><span class="ap-recap-time-track"><span style="width:'+(x.timePct===null?0:x.timePct.toFixed(1))+'%"></span></span><small>'+esc(apRecapTimeLabel(p,x))+'</small></div>'
   +(premise?'<p class="ap-recap-premise" title="'+esc(premise)+'"><b>'+esc(premiseHead)+'</b> '+esc(premise)+'</p>':'')
   +(x.rows.length?'<ul class="ap-recap-objs">'+x.rows.map(apRecapObjHtml).join('')+'</ul>':'<p class="ap-recap-empty">Nessun obiettivo inserito.</p>')
   +'</div><aside class="ap-recap-side"><div class="ap-recap-ring" style="--p:'+pct.toFixed(1)+'"><strong>'+esc(actionPlanPctFmt(pct))+'</strong><small>'+x.ach+' / '+x.tot+' OBJ</small></div>'
   +'<ul class="ap-recap-facts"><li><span>Prossimo alert</span><b>'+esc(x.nextAlert?fmtDmy(x.nextAlert):'—')+'</b></li><li><span>Ultimo CHECK</span><b>'+esc(x.lastCheck?fmtDmy(x.lastCheck):'—')+'</b></li><li><span>CHECK fatti</span><b>'+x.checks+'</b></li></ul>'
   +'<div class="action-plan-row-actions ap-recap-actions">'+actions+'</div></aside></article>';
 }).join('')+'</div>';
}
/* Riepilogo sopra la lista e filtro per stato. */
let actionPlanRecapFilter='all';
function actionPlanRecapSummary(rows){
 const today=apRecapToday(),xs=(rows||[]).map(p=>({p,x:apPlanInsight(p,today)})),c=k=>xs.filter(r=>r.x.state===k).length;
 const tot=xs.reduce((n,r)=>n+(r.p.closed?r.x.tot:0),0),ach=xs.reduce((n,r)=>n+(r.p.closed?r.x.ach:0),0),alerts=xs.reduce((n,r)=>n+r.x.alertsDue,0);
 const chips=[['all','Tutti',xs.length],['open','In corso',c('open')+c('draft')],['due','Da chiudere',c('due')],['alert','Con alert scaduti',xs.filter(r=>r.x.alertsDue).length],['closed','Chiusi',c('closed')]];
 return '<div class="ap-recap-summary"><div class="ap-recap-kpis">'
  +[['In corso',c('open')+c('draft'),'open'],['Da chiudere',c('due'),'due'],['Alert scaduti',alerts,'alert'],['Chiusi',c('closed'),'closed'],['OBJ raggiunti nei chiusi',tot?actionPlanPctFmt(actionPlanPct(ach,tot)):'—','rate']].map(([l,v,k])=>'<div class="ap-recap-kpi-tile is-'+k+'"><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>').join('')
  +'</div><div class="ap-recap-filters" role="group" aria-label="Filtra gli Action Plan">'+chips.map(([k,l,n])=>'<button type="button" class="ap-recap-chip'+(actionPlanRecapFilter===k?' is-active':'')+'" data-ap-recap-filter="'+k+'" aria-pressed="'+(actionPlanRecapFilter===k)+'">'+esc(l)+' <b>'+n+'</b></button>').join('')+'</div></div>';
}
function actionPlanRecapFilterRows(rows){const today=apRecapToday(),f=actionPlanRecapFilter;if(f==='all')return rows;return rows.filter(p=>{const x=apPlanInsight(p,today);return f==='alert'?x.alertsDue>0:f==='open'?(x.state==='open'||x.state==='draft'):x.state===f})}
function renderActionPlans(){
 const root=$('#actionPlanList');if(!root)return;
 let rows=(actionPlanCache?.plans||[]).slice();
 if(currentUser?.role==='ADMIN'){const sid=$('#actionPlanStoreFilter')?.value||'';if(sid)rows=rows.filter(p=>String(p.store_id)===sid)}
 rows.sort((a,b)=>String(b.plan_date||'').localeCompare(String(a.plan_date||''))||String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
 if(!rows.length){root.innerHTML='<div class="empty">Nessun Action Plan presente.</div>';return}
 const admin=currentUser?.role==='ADMIN',shown=actionPlanRecapFilterRows(rows);
 root.innerHTML=actionPlanRecapSummary(rows)+(shown.length?'':'<div class="empty">Nessun Action Plan per questo filtro.</div>')+actionPlanTableMarkup(shown,{storeColumn:admin,premiseHead:currentUser?.role==='STORE'?'Analisi':'Premessa',draftBadge:currentUser?.role==='STORE',canClose:currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM',canStoreEsito:currentUser?.role==='STORE'});
 root.querySelectorAll('[data-ap-recap-filter]').forEach(b=>b.onclick=()=>{actionPlanRecapFilter=b.dataset.apRecapFilter;renderActionPlans()});
 root.querySelectorAll('[data-action-plan-open]').forEach(b=>b.onclick=()=>openActionPlanEditor(b.dataset.actionPlanOpen));
 const planOf=id=>(actionPlanCache?.plans||[]).find(x=>String(x.plan_id)===String(id));
 root.querySelectorAll('[data-action-plan-delete]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await deleteActionPlanFromEditor(planOf(b.dataset.actionPlanDelete))}finally{b.disabled=false}});
 root.querySelectorAll('[data-action-plan-close]').forEach(b=>b.onclick=()=>apOpenClosePage(planOf(b.dataset.actionPlanClose)));
 root.querySelectorAll('[data-action-plan-esito]').forEach(b=>b.onclick=()=>apOpenClosePage(planOf(b.dataset.actionPlanEsito),{readOnly:!apCanClosePlan(planOf(b.dataset.actionPlanEsito))}));
 root.querySelectorAll('[data-action-plan-store-esito]').forEach(b=>b.onclick=()=>apOpenClosePage(planOf(b.dataset.actionPlanStoreEsito)));
 apUpdateAlertBadge();
 if(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'){const create=$('#newActionPlanDmBtn');if(create)create.disabled=false;}
}
let actionPlanDmConfirmPending=false;
function actionPlanDmConfirm(action,storeId){
 if(!(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'))return Promise.resolve(true);
 if(actionPlanDmConfirmPending)return Promise.resolve(false);
 const store=actionPlanStore(storeId);
 if(!store||!store.active){toast('Negozio del distretto non disponibile o non attivo.',true);return Promise.resolve(false)}
 actionPlanDmConfirmPending=true;
 return new Promise(resolve=>{
  const overlay=document.createElement('div');overlay.className='ap-dm-confirm-backdrop';overlay.setAttribute('role','presentation');
  overlay.innerHTML='<div class="ap-dm-confirm" role="alertdialog" aria-modal="true" aria-labelledby="apDmConfirmTitle" aria-describedby="apDmConfirmText"><h3 id="apDmConfirmTitle">ATTENZIONE · OPERAZIONE PER CONTO DEL NEGOZIO</h3><p id="apDmConfirmText">Stai per <strong>'+esc(action)+'</strong> un Action Plan per il negozio <strong>'+esc(actionPlanStoreLabel(storeId))+'</strong>.</p><p>Verifica che il negozio sia corretto prima di procedere.</p>'+(action.startsWith('ELIMINARE')?'<p><strong>Eliminazione irreversibile:</strong> verranno rimossi anche OBJ, task e note.</p>':'')+'<div class="ap-dm-confirm-actions"><button type="button" class="btn" data-ap-dm-cancel>ANNULLA</button><button type="button" class="btn primary" data-ap-dm-accept>CONFERMA</button></div></div>';
  const prev=document.activeElement,close=(confirmed)=>{document.removeEventListener('keydown',escHandler,true);overlay.remove();actionPlanDmConfirmPending=false;prev?.focus?.();resolve(confirmed)};
  const escHandler=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(false)}};
  overlay.querySelector('[data-ap-dm-cancel]').onclick=()=>close(false);
  overlay.querySelector('[data-ap-dm-accept]').onclick=()=>close(true);
  overlay.onclick=e=>{if(e.target===overlay)close(false)};
  document.body.append(overlay);
  document.addEventListener('keydown',escHandler,true);
  overlay.querySelector('[data-ap-dm-cancel]').focus();
 });
}
function actionPlanDefaultFraction(){const m=new Date().getMonth()+1;return m<=3?'Q1':m<=6?'Q2':m<=9?'Q3':'Q4'}
function openActionPlanEditor(planId=null){if(!planId&&currentUser?.role==='STORE'){const today=isoDate(new Date()),year=new Date().getFullYear(),fraction=actionPlanDefaultFraction(),prev=(actionPlanCache?.plans||[]).filter(p=>p.is_draft&&String(p.store_id)===String(currentUser.store_id)&&Number(p.period_year)===year&&p.period_fraction===fraction&&p.plan_date===today).sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')))[0];if(prev)return openActionPlanEditor(prev.plan_id)}const plan=planId?(actionPlanCache?.plans||[]).find(x=>String(x.plan_id)===String(planId)):null;if(planId&&!plan){toast('Action Plan non disponibile',true);return}if(!plan&&currentUser?.role==='ADMIN'&&currentUser?.profile_role!=='DM'){toast('La creazione per conto del negozio è riservata al DM.',true);return}const storeId=plan?.store_id||(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'?$('#actionPlanStoreFilter')?.value:currentUser?.store_id)||'';
if(!storeId&&!(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM')){toast('Negozio non disponibile.',true);return;}
if(storeId&&currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'&&!actionPlanStore(storeId)){toast('Negozio non autorizzato nel tuo distretto.',true);return;}
actionPlanDraftStoreId=String(storeId);actionPlanDraftObjectives=(plan?.objectives||[]).map(x=>({...x,tasks:Array.isArray(x.tasks)?JSON.parse(JSON.stringify(x.tasks)):[]}));const now=new Date(),date=plan?.plan_date||isoDate(now),year=Number(plan?.period_year)||now.getFullYear(),fraction=plan?.period_fraction||actionPlanDefaultFraction();showModal(`${plan?.is_draft?'Action Plan · BOZZA':plan?'Action Plan':'Nuovo Action Plan'} · ${esc(actionPlanStoreLabel(storeId))}`,`<form id="actionPlanForm"><div class="action-plan-modal-grid"><label>DATA INSERIMENTO<input id="apDate" type="date" value="${esc(date)}" required></label><label>ANNO RIFERIMENTO<input id="apYear" type="number" min="2020" max="2100" value="${year}" required></label><label>OWNER<input id="apOwner" type="text" maxlength="120" placeholder="Nome - Cognome" value="${esc(plan?.owner||'')}"></label><label>PERIODO ACTION PLAN<input id="apFraction" type="text" maxlength="60" value="${esc(fraction)}" placeholder="Es. W45-W49, NOVEMBRE, Q4" required></label><label>DATA FINE ACTION PLAN<input id="apEndDate" type="date" value="${esc(plan?.end_date||'')}" min="${esc(date)}"${plan?'':' required'}></label><label class="full">ANALISI<textarea id="apPremise" rows="5" placeholder="Descrivi il contesto e le ragioni analitiche che hanno portato alla definizione degli OBJ" required>${esc(apYtdPremise(plan?.premise))}</textarea></label></div><div class="action-obj-section"><div class="action-obj-section-head"><div><h4>${currentUser?.role==='STORE'?'OBIETTIVI':'OBJ'}</h4>${currentUser?.role==='STORE'?'<p class="ap-section-caption">Definisci per ogni obiettivo la strategia e le azioni da monitorare.</p>':''}</div><button id="addActionObjectiveBtn" type="button" class="btn primary">${currentUser?.role==='STORE'?'AGGIUNGI OBIETTIVO':'AGGIUNGI OBJ'}</button></div><div id="actionPlanObjectivesDraft" class="action-obj-list"></div><div id="actionObjectiveEditor" class="action-obj-editor hidden"></div></div><div class="modal-actions" style="padding:12px 0 0">${plan?`<button type="button" class="btn action-plan-pdf-btn" id="downloadActionPlanPdfBtn" data-action-plan-pdf="${plan.plan_id}">CREA PDF</button>`:''}${plan&&currentUser?.role==='ADMIN'?`<button type="button" class="btn danger" id="deleteActionPlanBtn">ELIMINA ACTION PLAN</button>`:''}<span class="spacer"></span><button type="button" class="btn" id="cancelActionPlanBtn">Annulla</button>${currentUser?.role==='STORE'?'<button type="button" class="btn" id="saveActionPlanDraftBtn">SALVA BOZZA</button>':''}<button class="btn primary">Salva Action Plan</button></div></form>`,true);$('#modalRoot .modal')?.classList.add('ap-fullpage');actionPlanEditorPlan=plan||null;apYtdSetup(plan);renderActionPlanObjectivesDraft();if(plan?.closed)apApplyClosedReadOnly(plan);$('#addActionObjectiveBtn').onclick=()=>openActionObjectiveDraft();actionPlanPendingMonitoring=false;$('#cancelActionPlanBtn').onclick=()=>{if(!apConfirmDiscardMonitoring())return;actionPlanPendingMonitoring=false;currentUser?.role==='STORE'?requestCloseActionPlanStore():closeModal()};{const x=$('#modalClose');if(x){const prev=x.onclick;x.onclick=e=>{if(!apConfirmDiscardMonitoring())return;actionPlanPendingMonitoring=false;prev?.(e)}}}if($('#deleteActionPlanBtn'))$('#deleteActionPlanBtn').onclick=()=>deleteActionPlanFromEditor(plan);const planForm=$('#actionPlanForm');planForm.dataset.planId=String(plan?.plan_id||'');if($('#saveActionPlanDraftBtn'))$('#saveActionPlanDraftBtn').onclick=e=>saveActionPlanForm(e,planForm.dataset.planId||null,true);planForm.onsubmit=e=>saveActionPlanForm(e,planForm.dataset.planId||null);if(currentUser?.role==='STORE'){actionPlanStoreDirty=false;actionPlanStoreRevision=0;planForm.addEventListener('input',()=>{actionPlanStoreDirty=true;++actionPlanStoreRevision});planForm.addEventListener('change',()=>{actionPlanStoreDirty=true;++actionPlanStoreRevision});planForm.addEventListener('click',e=>{if(e.target.closest('#saveActionObjectiveBtn,#apAddTaskBtn,[data-ap-remove-task],[data-ap-add-checkpoint],[data-ap-remove-checkpoint],#addActionObjectiveBtn')){actionPlanStoreDirty=true;++actionPlanStoreRevision}})}}
/* Action Plan CHIUSO: si consulta, non si modifica. Il DM titolare puo' solo eliminarlo. */
function apApplyClosedReadOnly(plan){
 const page=document.getElementById('ap-objectives-page')||document.getElementById('actionPlanForm');if(!page)return;
 page.querySelector('.ap-closed-banner')?.remove();
 const banner=document.createElement('div');banner.className='ap-closed-banner';banner.innerHTML='<b>ACTION PLAN CHIUSO</b> il '+esc(fmtDmy(plan.close_date||''))+(plan.closed_by?' da '+esc(plan.closed_by):'')+': si consulta in sola lettura. <button type="button" class="btn small">VEDI ESITO</button>';
 banner.querySelector('button').onclick=()=>{closeModal(true);apOpenClosePage(plan,{readOnly:!apCanClosePlan(plan)})};
 (page.querySelector('.apy-hero')||page.firstChild)?.after?.(banner);
 ['#addActionObjectiveBtn','#saveActionPlanDraftBtn',...(apCanClosePlan(plan)?[]:['#deleteActionPlanBtn'])].forEach(q=>document.querySelector(q)?.classList.add('hidden'));
 document.querySelector('#actionPlanForm .modal-actions .btn.primary')?.classList.add('hidden');
 document.querySelectorAll('#ap-details-step input,#ap-details-step select,#ap-details-step textarea,#apPremise').forEach(x=>x.disabled=true);
}
async function deleteActionPlanFromEditor(plan){
 if(currentUser?.role!=='ADMIN'||!plan?.plan_id)return;
 const msg='ATTENZIONE: stai per eliminare definitivamente l’Action Plan del negozio '+actionPlanStoreLabel(plan.store_id)+' ('+actionPlanPeriodLabel(plan)+').\n\nVerranno eliminati anche tutti gli OBJ, i task e le note di monitoraggio collegati.\n\nQuesta operazione è IRREVERSIBILE. Confermi l’eliminazione?';
 if(currentUser?.profile_role==='DM'){if(!(await actionPlanDmConfirm('ELIMINARE definitivamente',plan.store_id)))return;}
 else if(!window.confirm(msg))return;
 const btn=$('#deleteActionPlanBtn');if(btn)btn.disabled=true;
 try{
  const result=await window.agendaCloudApi.request('deleteActionPlan',{plan_id:plan.plan_id});
  if(!result?.deleted)throw new Error('Il server non ha confermato l’eliminazione.');
  actionPlanCache=actionPlanCache||{plans:[]};
  actionPlanCache.plans=(actionPlanCache.plans||[]).filter(x=>String(x.plan_id)!==String(plan.plan_id));
  actionPlanReportCache=null;
  closeModal();renderActionPlans();
  toast('Action Plan eliminato definitivamente.');
  await loadActionPlans(true);
 }catch(err){toast(err.message||'Eliminazione Action Plan non riuscita',true)}
 finally{if(btn&&btn.isConnected)btn.disabled=false}
}
function renderActionPlanObjectivesDraft(){const root=$('#actionPlanObjectivesDraft');if(!root)return;const closed=!!actionPlanEditorPlan?.closed,draft=!actionPlanEditorPlan?.plan_id||!!actionPlanEditorPlan?.is_draft;root.innerHTML=actionPlanDraftObjectives.length?actionPlanDraftObjectives.map((o,i)=>{const off=apObjDisabled(o),guided=!!apGuidedMeta(o.notes)?.kpi;if(guided)return apObjCardHtml(o,i,{closed,draft});return `<div class="action-obj-card${off?' is-disabled':''}"><div><strong>OBJ ${i+1} · ${esc(o.objective_text||'')}</strong>${off?`<p class="action-obj-disabled">DISATTIVATO il ${esc(apCheckStamp(off.at))}${off.by?' da '+esc(off.by):''} · escluso dai monitoraggi</p>`:''}<p><b>${currentUser?.role==='STORE'?'STRATEGIA':'AZIONI'}:</b> ${esc(o.actions||'')}</p>${currentUser?.role==='STORE'?'':`<p><b>STRUMENTI:</b> ${esc(o.tools||'')}</p>`}${apGuidedNotes(o.notes)?`<p class="action-obj-note"><b>NEXT STEPS / NOTE:</b> ${esc(apGuidedNotes(o.notes))}</p>`:''}${currentUser?.role==='STORE'&&Array.isArray(o.tasks)&&o.tasks.length?'<p><b>AZIONI:</b> '+o.tasks.map(t=>esc(t.task||'(da completare)')+(t.tools?' · STRUMENTI: '+esc(t.tools):'')).join(' | ')+'</p>':''}<span class="action-status ${actionPlanStatusClass(o.status)}">${actionPlanStatusLabel(o.status)}</span></div><div class="action-obj-actions">${off||closed?'':`<button type="button" class="btn small" data-ap-obj-edit="${i}">Modifica</button><button type="button" class="btn small danger" data-ap-obj-disable="${i}">DISATTIVA</button>`}</div></div>`}).join(''):'<div class="empty" style="padding:10px">Nessun obiettivo inserito. Usa “AGGIUNGI OBIETTIVO”.</div>';root.querySelectorAll('[data-ap-obj-edit]').forEach(b=>b.onclick=()=>openActionObjectiveDraft(Number(b.dataset.apObjEdit)));root.querySelectorAll('[data-ap-obj-check]').forEach(b=>b.onclick=()=>apOpenCheckWindow(Number(b.dataset.apObjCheck)));root.querySelectorAll('[data-ap-obj-disable]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.apObjDisable),o=actionPlanDraftObjectives[i];if(!o)return;apConfirmDisable('OBJ '+(i+1)+' · '+(o.objective_text||''),()=>{apObjSetDisabled(o);if(currentUser?.role==='STORE'){actionPlanStoreDirty=true;++actionPlanStoreRevision}renderActionPlanObjectivesDraft();$('#actionObjectiveEditor')?.classList.add('hidden');toast('Obiettivo disattivato. Salva l’Action Plan per confermare.')})})}

/* Solo profilo NEGOZIO: task e checkpoint per OBJ. */
let apObjectiveTasks=[],apObjectiveEditingIndex=null,apCheckpointOpenIndex=null;
const AP_TIMING_OPTIONS=['GIORNALIERO','SETTIMANALE','BISETTIMANALE','MENSILE','BIMESTRALE','TRIMESTRALE','QUADRIMESTRALE','SEMESTRALE'];
function apCheckpointTraffic(t){const now=isoDate(new Date());const done=(t?.checkpoints||[]).filter(c=>c.date&&c.date<=now&&String(c.note||'').trim()&&['RED','YELLOW','GREEN'].includes(c.contingency)).sort((a,b)=>a.date.localeCompare(b.date));return done.length?done[done.length-1].contingency:''}
function apUpdateCheckpointBadges(){const rows=document.querySelectorAll('#apTaskList .ap-task-row');rows.forEach(row=>{const b=row.querySelector('[data-ap-toggle-checkpoint]'),detail=row.nextElementSibling;if(!b||!detail)return;const checks=[...detail.querySelectorAll('.ap-checkpoint-row')].map(n=>({date:n.querySelector('[data-ap-checkpoint-field="date"]')?.value||'',note:n.querySelector('[data-ap-checkpoint-field="note"]')?.value||'',contingency:n.querySelector('[data-ap-checkpoint-field="contingency"]')?.value||''}));const color=apCheckpointTraffic({checkpoints:checks});b.dataset.traffic=color||'NONE';b.title='Checkpoint '+(checks.length?'('+checks.length+')':'')+(color?' · ultimo eseguito: '+({RED:'Riapri diagnosi',YELLOW:'Intensifica',GREEN:'Consolida'}[color]):'');b.setAttribute('aria-label',b.title)})}

function apTaskRead(){
 const root=$('#apTaskList');if(!root)return apObjectiveTasks;
 return [...root.querySelectorAll('.ap-task-row')].map(row=>{
  const detail=row.nextElementSibling;
  return {task:row.querySelector('[data-ap-task-field="task"]').value,
   tools:row.querySelector('[data-ap-task-field="tools"]').value,
   owner:row.querySelector('[data-ap-task-field="owner"]').value,
   timing_monitoraggio:row.querySelector('[data-ap-task-field="timing"]').value,
   checkpoints:[...detail.querySelectorAll('.ap-checkpoint-row')].map(n=>({
    date:n.querySelector('[data-ap-checkpoint-field="date"]').value,
    note:n.querySelector('[data-ap-checkpoint-field="note"]').value,
    contingency:n.querySelector('[data-ap-checkpoint-field="contingency"]').value
   }))};
 });
}
function apTaskDraw(){
 const root=$('#apTaskList');if(!root)return;
 root.innerHTML=apObjectiveTasks.length?'<div class="ap-task-scroll"><table class="data-table ap-task-table"><thead><tr><th>AZIONE</th><th>STRUMENTI</th><th>OWNER</th><th>TIMING MONITORAGGIO</th><th>CHECKPOINT</th></tr></thead><tbody>'+
 apObjectiveTasks.map((t,i)=>{
  const traffic=apCheckpointTraffic(t),timing=String(t.timing_monitoraggio||'');
  const options='<option value="">Seleziona</option>'+AP_TIMING_OPTIONS.map(v=>'<option value="'+v+'"'+(v===timing?' selected':'')+'>'+v+'</option>').join('')+(timing&&!AP_TIMING_OPTIONS.includes(timing)?'<option value="'+esc(timing)+'" selected>Legacy: '+esc(timing)+'</option>':'');
  return '<tr class="ap-task-row"><td><textarea rows="2" data-ap-task-field="task" aria-label="Azione '+(i+1)+'">'+esc(t.task||'')+'</textarea></td>'+
   '<td><textarea rows="2" data-ap-task-field="tools" aria-label="Strumenti '+(i+1)+'">'+esc(t.tools||'')+'</textarea></td>'+
   '<td><input data-ap-task-field="owner" aria-label="Owner '+(i+1)+'" value="'+esc(t.owner||'')+'"></td>'+
   '<td><select data-ap-task-field="timing" aria-label="Timing '+(i+1)+'">'+options+'</select></td>'+
   '<td class="ap-task-controls"><button type="button" class="ap-checkpoint-toggle" data-traffic="'+(traffic||'NONE')+'" data-ap-toggle-checkpoint="'+i+'" aria-expanded="'+(apCheckpointOpenIndex===i?'true':'false')+'">🚦 Checkpoint <small>'+(t.checkpoints||[]).length+'</small></button><button class="ap-remove-action" type="button" data-ap-remove-task="'+i+'" aria-label="Rimuovi azione">×</button></td></tr>'+
   '<tr class="ap-task-checkpoints-row'+(apCheckpointOpenIndex===i?'':' hidden')+'"><td colspan="5"><div class="ap-checkpoint-panel"><div class="ap-checkpoint-heading"><strong>CHECKPOINT · AZIONE '+(i+1)+'</strong><button class="btn small" type="button" data-ap-add-checkpoint="'+i+'">+ NUOVO CHECKPOINT</button></div>'+
   (t.checkpoints||[]).map((c,j)=>'<div class="ap-checkpoint-row"><label>Data Checkpoint<input type="date" data-ap-checkpoint-field="date" value="'+esc(c.date||'')+'"></label>'+
    '<label class="ap-checkpoint-note">Note<textarea data-ap-checkpoint-field="note" rows="2">'+esc(c.note||'')+'</textarea></label>'+
    '<label>Contingenza<select data-ap-checkpoint-field="contingency"><option value="">Seleziona</option>'+
    '<option value="RED"'+(c.contingency==='RED'?' selected':'')+'>🔴 Riapri diagnosi</option>'+
    '<option value="YELLOW"'+(c.contingency==='YELLOW'?' selected':'')+'>🟡 Intensifica</option>'+
    '<option value="GREEN"'+(c.contingency==='GREEN'?' selected':'')+'>🟢 Consolida</option></select></label>'+
    '<button type="button" class="ap-remove-checkpoint" data-ap-remove-checkpoint="'+i+'|'+j+'" aria-label="Rimuovi checkpoint">×</button></div>').join('')+
    (!(t.checkpoints||[]).length?'<p class="muted">Nessun checkpoint registrato.</p>':'')+'</div></td></tr>';
 }).join('')+'</tbody></table></div>':'<div class="empty">Nessuna azione. Usa “NUOVA AZIONE”.</div>';
 root.querySelectorAll('[data-ap-remove-task]').forEach(b=>b.onclick=()=>{apObjectiveTasks=apTaskRead();const n=Number(b.dataset.apRemoveTask);apObjectiveTasks.splice(n,1);if(apCheckpointOpenIndex===n)apCheckpointOpenIndex=null;else if(apCheckpointOpenIndex>n)apCheckpointOpenIndex--;apTaskDraw()});
 root.querySelectorAll('[data-ap-toggle-checkpoint]').forEach(b=>b.onclick=()=>{apObjectiveTasks=apTaskRead();const n=Number(b.dataset.apToggleCheckpoint);apCheckpointOpenIndex=apCheckpointOpenIndex===n?null:n;apTaskDraw()});
 root.querySelectorAll('[data-ap-add-checkpoint]').forEach(b=>b.onclick=()=>{apObjectiveTasks=apTaskRead();const n=Number(b.dataset.apAddCheckpoint);apObjectiveTasks[n].checkpoints.push({date:isoDate(new Date()),note:'',contingency:''});apCheckpointOpenIndex=n;apTaskDraw()});
 root.querySelectorAll('[data-ap-remove-checkpoint]').forEach(b=>b.onclick=()=>{apObjectiveTasks=apTaskRead();const [i,j]=b.dataset.apRemoveCheckpoint.split('|').map(Number);apObjectiveTasks[i].checkpoints.splice(j,1);apTaskDraw()});
 root.addEventListener('input',apUpdateCheckpointBadges);root.addEventListener('change',apUpdateCheckpointBadges);apUpdateCheckpointBadges();
}
function apTasksOpen(existing,index){
 apObjectiveEditingIndex=Number.isInteger(index)?index:null;apCheckpointOpenIndex=null;
 apObjectiveTasks=Array.isArray(existing?.tasks)?JSON.parse(JSON.stringify(existing.tasks)):[];
 if(currentUser?.role!=='STORE')return;
 const actions=$('#apObjStatus')?.closest('label');if(!actions)return;
 actions.insertAdjacentHTML('beforebegin','<section class="full ap-task-section"><div class="ap-task-heading"><h4>AZIONI, STRUMENTI E MONITORAGGIO</h4><button id="apAddTaskBtn" type="button" class="btn primary">NUOVA AZIONE</button></div><p class="muted">Ogni azione ha i propri strumenti e può avere più checkpoint con NOTE e CONTINGENZA.</p><div id="apTaskList"></div></section>');
 apTaskDraw();$('#apAddTaskBtn').onclick=()=>{apObjectiveTasks=apTaskRead();apObjectiveTasks.push({task:'',tools:'',owner:'',timing_monitoraggio:'',checkpoints:[]});apTaskDraw()};
}
function apCaptureOpenObjectiveDraft(){
 if(currentUser?.role!=='STORE')return;
 const editor=$('#actionObjectiveEditor');if(!editor||editor.classList.contains('hidden')||editor.querySelector('.ap-guided-objective'))return;
 const existing=Number.isInteger(apObjectiveEditingIndex)?actionPlanDraftObjectives[apObjectiveEditingIndex]:null;
 const next={objective_id:existing?.objective_id||'',objective_text:$('#apObjText')?.value.trim()||'',actions:$('#apObjActions')?.value.trim()||'',tools:$('#apObjTools')?.value.trim()||existing?.tools||'',status:actionPlanStatusKey($('#apObjStatus')?.value),notes:$('#apObjNotes')?.value.trim()||'',tasks:apTaskRead()};
 if(existing)actionPlanDraftObjectives[apObjectiveEditingIndex]=next;
 else if(next.objective_text||next.actions||next.tools||next.notes||next.tasks.length)actionPlanDraftObjectives.push(next);
}
function openActionObjectiveDraft(index=null){const old=Number.isInteger(index)?actionPlanDraftObjectives[index]:null;if((currentUser?.role==='STORE'||(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'))&&(!Number.isInteger(index)||apGuidedMeta(old?.notes)))return openApGuidedObjective(index);const editor=$('#actionObjectiveEditor');if(!editor)return;if(currentUser?.role==='STORE'&&!editor.classList.contains('hidden')){apCaptureOpenObjectiveDraft();renderActionPlanObjectivesDraft();}const existing=Number.isInteger(index)?actionPlanDraftObjectives[index]:null,status=actionPlanStatusKey(existing?.status);editor.classList.remove('hidden');editor.innerHTML=`<div id="actionObjectiveForm" class="form-grid">${currentUser?.role==='STORE'?`<label class="ap-obj-short-field">DATO / OBJ<input id="apObjText" type="text" maxlength="15" placeholder="Max 15 caratteri" value="${esc(existing?.objective_text||'')}" required><small>Indicatore o obiettivo sintetico · max 15 caratteri</small></label>`:`<label class="full">Dato / Obiettivo<textarea id="apObjText" rows="3" required>${esc(existing?.objective_text||'')}</textarea></label>`}<label class="full">${currentUser?.role==='STORE'?'STRATEGIA':'AZIONI'}<textarea id="apObjActions" rows="4" required>${esc(existing?.actions||'')}</textarea></label>${currentUser?.role==='STORE'?'':`<label class="full">STRUMENTI<textarea id="apObjTools" rows="3" required>${esc(existing?.tools||'')}</textarea></label>`}<label>${currentUser?.role==='STORE'?'STATO OBIETTIVO':'Stato OBJ'}<select id="apObjStatus"><option value="IN_PROGRESS" ${status==='IN_PROGRESS'?'selected':''}>In corso</option><option value="ACHIEVED" ${status==='ACHIEVED'?'selected':''}>Raggiunto</option><option value="NOT_ACHIEVED" ${status==='NOT_ACHIEVED'?'selected':''}>Non Raggiunto</option></select></label><label class="full">Note<textarea id="apObjNotes" rows="3" placeholder="Note sullo stato, avanzamento o motivazioni (facoltative)">${esc(existing?.notes||'')}</textarea></label><div class="full" style="display:flex;justify-content:flex-end;gap:6px"><button type="button" id="cancelActionObjectiveBtn" class="btn">Annulla</button><button type="button" id="saveActionObjectiveBtn" class="btn primary">${currentUser?.role==='STORE'?'SALVA OBJ':(existing?'Aggiorna OBJ':'Aggiungi OBJ')}</button></div></div>`;apTasksOpen(existing,index);$('#cancelActionObjectiveBtn').onclick=()=>{editor.classList.add('hidden');editor.innerHTML=''};$('#saveActionObjectiveBtn').onclick=()=>{const obj={objective_id:existing?.objective_id||'',objective_text:$('#apObjText').value.trim(),actions:$('#apObjActions').value.trim(),tools:$('#apObjTools')?.value.trim()||existing?.tools||'',status:actionPlanStatusKey($('#apObjStatus').value),notes:$('#apObjNotes').value.trim(),tasks:currentUser?.role==='STORE'?apTaskRead():(existing?.tasks||[])};if(currentUser?.role==='STORE'&&obj.tasks.some(t=>!t.task.trim()||!String(t.tools||'').trim()||!t.owner.trim()||!AP_TIMING_OPTIONS.includes(String(t.timing_monitoraggio||''))||t.checkpoints.some(c=>(!!c.date||!!String(c.note||'').trim()||!!c.contingency)&&(!c.date||!String(c.note||'').trim()||!c.contingency)))){toast('Completa Azione, Strumenti, Owner, Timing e ogni checkpoint inserito; oppure salva la bozza dall’Action Plan.',true);return}if(!obj.objective_text||!obj.actions||(currentUser?.role!=='STORE'&&!obj.tools)){toast(currentUser?.role==='STORE'?'Compila Dato/Obiettivo e Strategia':'Compila Dato/Obiettivo, Azioni e Strumenti',true);return}if(existing)actionPlanDraftObjectives[index]=obj;else actionPlanDraftObjectives.push(obj);editor.classList.add('hidden');editor.innerHTML='';renderActionPlanObjectivesDraft();toast(existing?'OBJ aggiornato':'OBJ aggiunto')}}
async function saveActionPlanForm(e,planId,isDraft=false){e.preventDefault();if(actionPlanStoreSaving)return;if(document.querySelector('#actionObjectiveEditor .ap-guided-objective')){toast('Conferma o chiudi l’obiettivo prima di salvare.',true);return}if(currentUser?.role==='STORE')apCaptureOpenObjectiveDraft();if(!isDraft&&!String($('#apPremise')?.value||'').trim()){toast('Compila ANALISI prima di salvare.',true);return}if(!isDraft&&!actionPlanDraftObjectives.length){toast('Inserisci almeno un OBJ',true);return}{const ed=$('#apEndDate')?.value||'',dd=$('#apDate')?.value||'';if(!isDraft&&!planId&&!ed){toast('Indica la DATA FINE ACTION PLAN (STEP 01).',true);return}if(ed&&dd&&ed<dd){toast('La data di fine non può essere precedente alla data di inserimento (STEP 01).',true);return}}const payload={plan_id:planId||'',store_id:actionPlanDraftStoreId,plan_date:$('#apDate').value,period_year:Number($('#apYear').value),period_fraction:$('#apFraction').value,end_date:$('#apEndDate')?.value||'',owner:$('#apOwner')?.value.trim()||'',premise:(currentUser?.role==='STORE'||(currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'&&apYtdCalculate(apYtdRead())&&apYtdCalculate(apYtdRead('app-'))))?($('#apPremise').value.trim()+'\n[APYTD1:'+btoa(JSON.stringify({...apYtdRead(),period:apYtdRead('app-')}))+']'):$('#apPremise').value.trim(),is_draft:!!isDraft,objectives:actionPlanDraftObjectives.map(o=>({objective_id:o.objective_id||'',objective_text:o.objective_text,actions:o.actions,tools:o.tools,status:actionPlanStatusKey(o.status),notes:o.notes||'',tasks:o.tasks===undefined?undefined:o.tasks}))};if(currentUser?.role==='STORE'&&(!apYtdCalculate(apYtdRead())||!apYtdCalculate(apYtdRead('app-')))){toast('Completa correttamente sia la PRE-ANALISI YTD sia l’ANALISI PERIODO ACTION PLAN prima di salvare.',true);return}if(!isDraft&&!payload.premise){toast(currentUser?.role==='STORE'?'Inserisci l’ANALISI':'Inserisci la PREMESSA',true);return}if(!isDraft&&currentUser?.role==='STORE'){if(payload.objectives.some(o=>!o.objective_text?.trim()||!o.actions?.trim())){toast('Compila Dato/Obiettivo e Strategia o usa SALVA BOZZA.',true);return}if(payload.objectives.some(o=>!(o.tasks||[]).length||(o.tasks||[]).some(t=>!String(t.task||'').trim()||!String(t.tools||'').trim()||(t.checkpoints||[]).some(c=>(!!c.date||!!String(c.note||'').trim()||!!c.contingency)&&(!c.date||!c.contingency))))){toast('Ogni obiettivo richiede almeno un’azione con il suo strumento. Completa eventuali CHECK (data ed esito) oppure usa SALVA BOZZA.',true);return}}if(currentUser?.role==='ADMIN'&&!(await actionPlanDmConfirm(planId?'MODIFICARE':'CREARE',payload.store_id)))return;const editorForm=$('#actionPlanForm'),submittedRevision=actionPlanStoreRevision,buttons=[...(editorForm?.querySelectorAll('.modal-actions button')||[])];actionPlanStoreSaving=true;const savingButtons=buttons.map(b=>({b,text:b.textContent}));buttons.forEach(b=>b.disabled=true);
const saveButton=buttons.find(b=>b.matches?.('.btn.primary'))||buttons.find(b=>b.type==='submit');
if(saveButton){saveButton.classList.add('ap-save-working');saveButton.setAttribute('aria-busy','true');saveButton.textContent=isDraft?'Salvataggio bozza…':'Salvataggio Action Plan…'}
try{const saved=await window.agendaCloudApi.request('saveActionPlan',payload);
if(!saved?.plan_id||!String(saved.plan_id).trim())throw new Error('Risposta di salvataggio incompleta. Verifica l’Action Plan prima di riprovare: la scrittura potrebbe essere già stata registrata.');
++actionPlanLoadSequence;actionPlanCache=actionPlanCache||{plans:[]};const i=actionPlanCache.plans.findIndex(x=>String(x.plan_id)===String(saved.plan_id));if(i>=0)actionPlanCache.plans[i]=saved;else actionPlanCache.plans.unshift(saved);actionPlanReportCache=null;
if(editorForm?.isConnected)editorForm.dataset.planId=String(saved.plan_id);actionPlanPendingMonitoring=false;
if(currentUser?.role==='STORE'&&actionPlanStoreRevision!==submittedRevision){actionPlanStoreDirty=true;renderActionPlans();toast('Versione precedente salvata. Le modifiche successive sono ancora da salvare: premi SALVA nuovamente.',true)}
else{closeModal(true);renderActionPlans();toast(isDraft?'Bozza Action Plan salvata con successo':'Action Plan salvato con successo')}}catch(err){toast(err.message||'Salvataggio Action Plan non riuscito',true)}finally{actionPlanStoreSaving=false;if(saveButton){saveButton.classList.remove('ap-save-working');saveButton.removeAttribute('aria-busy')}savingButtons.forEach(({b,text})=>{if(b.isConnected){b.disabled=false;b.textContent=text}})}}
function actionPlanPdfImageFit(doc,src,x,y,maxW,maxH){if(!src)return;try{const p=doc.getImageProperties(src),ratio=Math.min(maxW/p.width,maxH/p.height),w=p.width*ratio,h=p.height*ratio;doc.addImage(src,'PNG',x,y+(maxH-h)/2,w,h)}catch(err){console.warn('Logo PDF non disponibile',err)}}
function actionPlanPdfStatusColor(status){const s=actionPlanStatusKey(status);return s==='ACHIEVED'?[78,126,93]:s==='NOT_ACHIEVED'?[160,78,76]:[80,105,130]}
function actionPlanPdfFileName(plan){const st=actionPlanStore(plan.store_id),store=String(st?.code??st?.name??'NEGOZIO').replace(/[^a-z0-9_-]+/gi,'_'),period=String(actionPlanPeriodLabel(plan)||'PERIODO').replace(/\s+/g,'_'),date=String(plan?.plan_date||'').replace(/[^0-9-]+/g,'');return `Action_Plan_${store}_${period}_${date}.pdf`}
const ACTION_PLAN_FR_JPEG_B64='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';
const ACTION_PLAN_MIROGLIO_JPEG_B64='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';
const ACTION_PLAN_FR_JPEG_SIZE=[855,66],ACTION_PLAN_MIROGLIO_JPEG_SIZE=[144,104];
function actionPlanPdfBase64Bytes(b64){const bin=atob(b64),out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
function actionPlanPdfCp1252Char(ch){const c=ch.charCodeAt(0),m={0x20AC:0x80,0x201A:0x82,0x0192:0x83,0x201E:0x84,0x2026:0x85,0x2020:0x86,0x2021:0x87,0x02C6:0x88,0x2030:0x89,0x0160:0x8A,0x2039:0x8B,0x0152:0x8C,0x017D:0x8E,0x2018:0x91,0x2019:0x92,0x201C:0x93,0x201D:0x94,0x2022:0x95,0x2013:0x96,0x2014:0x97,0x02DC:0x98,0x2122:0x99,0x0161:0x9A,0x203A:0x9B,0x0153:0x9C,0x017E:0x9E,0x0178:0x9F};if(m[c]!=null)return m[c];return c<=255?c:63}
function actionPlanPdfBytesFromText(s){s=String(s??'');const out=new Uint8Array(s.length);for(let i=0;i<s.length;i++)out[i]=actionPlanPdfCp1252Char(s[i]);return out}
function actionPlanPdfConcat(parts){const len=parts.reduce((n,p)=>n+p.length,0),out=new Uint8Array(len);let off=0;for(const p of parts){out.set(p,off);off+=p.length}return out}
function actionPlanPdfEscape(s){return String(s??'').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)').replace(/[\r\n\t]+/g,' ')}
function actionPlanPdfWrap(text,maxWidth,fontSize){const raw=String(text??'').trim()||'—',avg=Math.max(1,fontSize*.52),maxChars=Math.max(8,Math.floor(maxWidth/avg)),paras=raw.split(/\n+/),lines=[];for(const para0 of paras){let para=para0.trim();if(!para){lines.push('');continue}const words=para.split(/\s+/);let line='';for(let word of words){while(word.length>maxChars){const chunk=word.slice(0,maxChars);word=word.slice(maxChars);if(line){lines.push(line);line=''}lines.push(chunk)}const cand=line?line+' '+word:word;if(cand.length<=maxChars)line=cand;else{if(line)lines.push(line);line=word}}if(line)lines.push(line)}return lines.length?lines:['—']}
function actionPlanPdfBuildObject(n,body){return actionPlanPdfConcat([actionPlanPdfBytesFromText(`${n} 0 obj\n`),body,actionPlanPdfBytesFromText('\nendobj\n')])}
function actionPlanPdfBuildStreamObject(n,dict,data){return actionPlanPdfConcat([actionPlanPdfBytesFromText(`${n} 0 obj\n<< ${dict} /Length ${data.length} >>\nstream\n`),data,actionPlanPdfBytesFromText('\nendstream\nendobj\n')])}
function actionPlanPdfTasksText(o){const tasks=Array.isArray(o.tasks)?o.tasks:[];const rows=tasks.map((t,i)=>{const cps=(t.checkpoints||[]).map((c,j)=>'  CP '+(j+1)+' - '+(c.date||'senza data')+' - '+({RED:'ROSSO / RIAPRI DIAGNOSI',YELLOW:'GIALLO / INTENSIFICA',GREEN:'VERDE / CONSOLIDA'}[c.contingency]||'NON ASSEGNATA')+' - '+(c.note||'nessuna nota')).join('\n');return 'AZIONE '+(i+1)+': '+(t.task||'—')+'\nSTRUMENTI: '+(t.tools||'—')+'\nOWNER: '+(t.owner||'—')+' | TIMING: '+(t.timing_monitoraggio||'—')+(cps?'\nCHECKPOINT:\n'+cps:'')}).join('\n\n');return rows||o.tools||'—'}
/* PDF ACTION PLAN su una sola pagina A4 (rifatto il 10/12/2026): intestazione con
   stato del piano, striscia con date, tempi e avanzamento, grafici YTD e PERIODO,
   ANALISI, una scheda per obiettivo (KPI di partenza, target ed esito, azioni con
   strumenti, CHECK con le luci, alert) ed ESITO finale. Il corpo si riduce in
   scala per stare sempre in una pagina: nessun contenuto viene omesso. */
const AP_PDF_HELV=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function apPdfClean(s){return String(s??'').replace(/★/g,'*').replace(/[→⟶]/g,'>').replace(/[−‒]/g,'-').replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu,'').replace(/[ \t]+/g,' ')}
function apPdfTextWidth(str,size,bold){let w=0;for(const ch of apPdfClean(str)){const c=ch.charCodeAt(0);let u=c>=32&&c<=126?AP_PDF_HELV[c-32]:/[àáâäèéêëìíîïòóôöùúûü]/i.test(ch)?(ch===ch.toUpperCase()?680:556):c===0x2019||c===0x2018?222:c===0x201C||c===0x201D?333:c===0xB7?278:c===0x2014?1000:c===0x2013?556:c===0x20AC?556:556;w+=u*(bold?1.06:1)}return w*size/1000}
function apPdfWrap(str,width,size,bold){
 const raw=apPdfClean(str).trim();if(!raw)return [];
 const out=[];for(const para of raw.split(/\n+/)){const words=para.trim().split(/\s+/);let line='';for(let w of words){while(apPdfTextWidth(w,size,bold)>width&&w.length>1){let k=w.length;while(k>1&&apPdfTextWidth(w.slice(0,k),size,bold)>width)k--;if(line){out.push(line);line=''}out.push(w.slice(0,k));w=w.slice(k)}const cand=line?line+' '+w:w;if(apPdfTextWidth(cand,size,bold)<=width)line=cand;else{if(line)out.push(line);line=w}}if(line)out.push(line)}
 return out;
}
function apPdfDate(v){const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:'—'}
function apPdfDays(a,b){const x=Date.parse(String(a||'')+'T12:00:00Z'),y=Date.parse(String(b||'')+'T12:00:00Z');return Number.isFinite(x)&&Number.isFinite(y)?Math.round((x-y)/86400000):null}
function apPdfAmount(n,u){if(n===null||n===undefined||n===''||!Number.isFinite(Number(n)))return '—';return Number(n).toLocaleString('it-IT',{maximumFractionDigits:2})+(u==='€'?' EUR':u==='%'?'%':u==='capi/scontrino'?' pz':'')}
function buildActionPlanPdfBytes(plan){
 const W=595.28,H=841.89,M=24,usable=W-2*M,st=actionPlanStore(plan.store_id),objs=Array.isArray(plan.objectives)?plan.objectives:[],content=[];
 const INK=[33,41,49],MUTED=[104,113,122],LINE=[222,226,230],SOFT=[248,249,250],ROSE=[152,66,102],ROSE_SOFT=[248,238,243],GREEN=[47,125,79],GREEN_SOFT=[232,244,236],RED=[180,35,24],RED_SOFT=[253,236,236],ORANGE=[194,65,12],ORANGE_SOFT=[255,241,230],AMBER=[212,160,23],GREY=[154,163,171],GREY_SOFT=[238,240,242],WHITE=[255,255,255],BLUE=[54,77,93];
 const rgb=c=>c.map(n=>(n/255).toFixed(3)).join(' ');
 const today=typeof apToday==='function'?apToday():new Date().toISOString().slice(0,10);
 function rect(x,top,w,h,fill=null,stroke=null,r=0){
  if(w<=0||h<=0)return;if(fill)content.push(rgb(fill)+' rg');if(stroke)content.push(rgb(stroke)+' RG 0.6 w');
  const y=H-top-h,op=fill&&stroke?'B':fill?'f':'S';
  if(r){const rad=Math.min(r,h/2,w/2),k=.5522848*rad,x1=x+w,y1=y+h;content.push([(x+rad),y,'m',(x1-rad),y,'l',(x1-rad+k),y,x1,(y+rad-k),x1,(y+rad),'c',x1,(y1-rad),'l',x1,(y1-rad+k),(x1-rad+k),y1,(x1-rad),y1,'c',(x+rad),y1,'l',(x+rad-k),y1,x,(y1-rad+k),x,(y1-rad),'c',x,(y+rad),'l',x,(y+rad-k),(x+rad-k),y,(x+rad),y,'c',op].map(v=>typeof v==='number'?v.toFixed(2):v).join(' '))}
  else content.push(x.toFixed(2)+' '+y.toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re '+op);
 }
 function line(x1,t1,x2,t2,color=LINE,width=.6){content.push(rgb(color)+' RG '+width+' w '+x1.toFixed(2)+' '+(H-t1).toFixed(2)+' m '+x2.toFixed(2)+' '+(H-t2).toFixed(2)+' l S')}
 function text(x,top,size,str,font='F1',color=INK){content.push('BT /'+font+' '+size.toFixed(2)+' Tf '+rgb(color)+' rg '+x.toFixed(2)+' '+(H-top-size*.86).toFixed(2)+' Td ('+actionPlanPdfEscape(apPdfClean(str))+') Tj ET')}
 function textR(xr,top,size,str,font='F1',color=INK){text(xr-apPdfTextWidth(str,size,font==='F2'),top,size,str,font,color)}
 function textC(xc,top,size,str,font='F1',color=INK){text(xc-apPdfTextWidth(str,size,font==='F2')/2,top,size,str,font,color)}
 function fit(str,width,size,bold){str=apPdfClean(str);if(apPdfTextWidth(str,size,bold)<=width)return str;while(str.length>1&&apPdfTextWidth(str+'…',size,bold)>width)str=str.slice(0,-1);return str+'…'}
 function pill(x,top,label,fg,bg,size=6.6){const w=apPdfTextWidth(label,size,true)+10;rect(x,top,w,size+5.4,bg,null,(size+5.4)/2);text(x+5,top+2.7,size,label,'F2',fg);return w}
 function pillR(xr,top,label,fg,bg,size=6.6){const w=apPdfTextWidth(label,size,true)+10;pill(xr-w,top,label,fg,bg,size);return w}
 function dot(x,top,d,color){rect(x,top,d,d,color,null,d/2)}
 function image(name,x,top,w,h){content.push('q '+w+' 0 0 '+h+' '+x+' '+(H-top-h)+' cm /'+name+' Do Q')}
 function money(n){return Number(n).toLocaleString('it-IT',{maximumFractionDigits:0})+' EUR'}
 function num(n,d=1){return Number(n).toLocaleString('it-IT',{maximumFractionDigits:d})}
 /* --- dati --- */
 const metaOf=o=>typeof apGuidedMeta==='function'?(apGuidedMeta(o?.notes)||{}):{},isOff=o=>typeof apObjDisabled==='function'&&!!apObjDisabled(o);
 const active=objs.filter(o=>!isOff(o)),achieved=active.filter(o=>actionPlanStatusKey(o.status)==='ACHIEVED').length,pct=actionPlanPct(achieved,active.length);
 const state=plan.is_draft?'BOZZA':plan.closed?'CHIUSO':plan.end_date&&plan.end_date<=today?'DA CHIUDERE':'IN CORSO';
 const stateCol={'BOZZA':[GREY,GREY_SOFT],'CHIUSO':[GREEN,GREEN_SOFT],'DA CHIUDERE':[ORANGE,ORANGE_SOFT],'IN CORSO':[ROSE,ROSE_SOFT]}[state];
 const closedRes=new Map((Array.isArray(plan.close_results)?plan.close_results:[]).map(r=>[String(r.objective_id),r])),storeRes=new Map((Array.isArray(plan.store_results)?plan.store_results:[]).map(r=>[String(r.objective_id),r]));
 const kpiDef=id=>typeof AP_GUIDED_KPIS!=='undefined'?AP_GUIDED_KPIS.find(k=>k.id===id):null;
 /* --- intestazione (fissa) --- */
 image('ImFR',M,16,157,12.1);image('ImMI',W-M-32,10,32,23);
 line(M,40,W-M,40,ROSE,1.2);
 text(M,49,18,'ACTION PLAN','F2',INK);
 pillR(W-M,51,state+(plan.closed&&plan.close_date?' '+apPdfDate(plan.close_date):''),stateCol[0],stateCol[1],8);
 text(M,73,11,String(st?.name||'Negozio'),'F2',INK);
 const sub=[st?.code,st?.region,plan.owner?'Owner: '+plan.owner:''].filter(Boolean).join('   |   ');
 text(M,88,8,sub,'F1',MUTED);
 /* striscia con date, tempi e avanzamento */
 const stripTop=103,stripH=44;rect(M,stripTop,usable,stripH,SOFT,LINE,5);
 const cells=[['INSERIMENTO',apPdfDate(plan.plan_date)],['FINE',plan.end_date?apPdfDate(plan.end_date):'—'],['PERIODO',actionPlanPeriodLabel(plan)],['OBJ ATTIVI',String(active.length)],['RAGGIUNTI',String(achieved)],['AVANZAMENTO',actionPlanPctFmt(pct)]],cw=usable/cells.length;
 cells.forEach(([k,v],i)=>{const x=M+i*cw+8;text(x,stripTop+7,6.2,k,'F2',MUTED);text(x,stripTop+17,9,fit(v||'—',cw-14,9,true),'F2',i===5?ROSE:INK);if(i)line(M+i*cw,stripTop+7,M+i*cw,stripTop+30,LINE,.6)});
 const span=plan.plan_date&&plan.end_date?apPdfDays(plan.end_date,plan.plan_date):null,el=plan.plan_date?apPdfDays(today,plan.plan_date):null,left=plan.end_date?apPdfDays(plan.end_date,today):null;
 const tp=plan.closed?1:span&&span>0&&el!==null?Math.max(0,Math.min(1,el/span)):0;
 const barX=M+8,barW=usable*.42,barTop=stripTop+34;rect(barX,barTop,barW,4,[230,232,235],null,2);rect(barX,barTop,Math.max(4,barW*tp),4,stateCol[0],null,2);
 const tl=plan.closed?'Chiuso il '+apPdfDate(plan.close_date)+(plan.closed_by?' da '+plan.closed_by:''):plan.is_draft?'Bozza':left===null?'Data di fine non indicata':left<0?'Scaduto da '+Math.abs(left)+' giorni: da chiudere':left===0?'Termina oggi':(span?'Giorno '+Math.max(0,Math.min(span,el))+' di '+span+'  ·  ':'')+left+' giorni alla fine';
 const pbW=usable*.2,pbX=M+usable-pbW-8,objLbl=achieved+' / '+active.length+' OBJ raggiunti',objLblW=apPdfTextWidth(objLbl,6.6,true);
 text(barX+barW+8,barTop-1.6,6.6,fit(tl,pbX-6-objLblW-14-(barX+barW+8),6.6,true),'F2',stateCol[0]);
 rect(pbX,barTop,pbW,4,[230,232,235],null,2);if(pct>0)rect(pbX,barTop,Math.max(4,pbW*pct/100),4,ROSE,null,2);textR(pbX-6,barTop-1.6,6.6,objLbl,'F2',MUTED);
 /* --- corpo (scalato per stare nella pagina) --- */
 const bodyTop=stripTop+stripH+10,footTop=H-26,available=footTop-6-bodyTop;
 const previous=apYtdPrevious(plan.premise)||{},period=previous.period&&typeof previous.period==='object'?previous.period:null;
 function chart(x,top,w,title,values){
  const h=122,d=values?apYtdCalculate(values):null;
  rect(x,top,w,h,WHITE,LINE,5);rect(x,top,w,17,ROSE_SOFT,null,5);rect(x,top+10,w,7,ROSE_SOFT);text(x+8,top+5,7.4,title,'F2',ROSE);
  if(!d){text(x+8,top+30,7.5,'Dati KPI non disponibili','F1',MUTED);return h}
  text(x+8,top+23,7,'INCASSATO AC: '+money(values.sales),'F2',INK);textR(x+w-8,top+23,7,'AP: '+money(d.salesAP),'F1',MUTED);
  text(x+8,top+34,6.5,'CR '+num(values.cr)+'%   UPT '+num(values.upt,2)+'   ASP '+num(values.asp,2)+' EUR   ATV '+num(values.atv,2)+' EUR   MS '+num(values.ms)+'%','F1',MUTED);
  const vals=d.impacts||[],plotTop=top+44,barH=22,base=plotTop+barH,step=(w-16)/Math.max(1,vals.length),den=Math.max(1,...vals.map(z=>Math.abs(z[1])||0));
  line(x+8,base,x+w-8,base,[170,176,181],.6);
  vals.forEach(([label,val],i)=>{const cx=x+8+step*(i+.5),m=Math.min(barH-2,(Math.abs(val)||0)/den*(barH-2));if(val)rect(cx-5,val>0?base-m:base,10,Math.max(.8,m),val>0?GREEN:RED,null,1.2);
   textC(cx,base+barH+3,5.4,label==='INCASSATO'?'INCASSO':label,'F2',MUTED);textC(cx,base+barH+10.5,5.6,(val>0?'+':'')+num(val/1000,1)+'k',val<0?'F2':'F2',val<0?RED:GREEN)});
  text(x+8,top+h-10,5.4,'Impatto economico del delta KPI vs AP (k EUR). Scenari indipendenti, non sommabili.','F1',MUTED);
  return h;
 }
 function objCard(o,i,w){
  const m=metaOf(o),off=isOff(o),def=kpiDef(m.kpi),sk=off?'OFF':actionPlanStatusKey(o.status),font=7.4,lh=font*1.28,bw=w-16,ops=[];let y=0;
  const push=(h,fn)=>{const at=y;ops.push(top=>fn(top+at));y+=h};
  const col=sk==='ACHIEVED'?[GREEN,GREEN_SOFT]:sk==='NOT_ACHIEVED'?[RED,RED_SOFT]:sk==='OFF'?[GREY,GREY_SOFT]:[ROSE,ROSE_SOFT];
  push(22,t=>{rect(0,0,0,0);});
  const title=apPdfWrap(o.objective_text||'—',bw,8.6,true);push(title.length*10.6+3,t=>title.forEach((l,k)=>text(X+8,t+k*10.6,8.6,l,'F2',INK)));
  /* KPI: AC, target, finale */
  const r=closedRes.get(String(o.objective_id))||(!plan.closed?storeRes.get(String(o.objective_id)):null),fin=r&&r.final_value!==''&&r.final_value!==null&&r.final_value!==undefined&&Number.isFinite(Number(r.final_value))?Number(r.final_value):null;
  if(def){const target=m.target===''||m.target===null||m.target===undefined?null:Number(m.target),boxes=[['AC '+def.label,apPdfAmount(m.ac,def.unit),INK],['TARGET',apPdfAmount(target,def.unit),ROSE]];
   let esito=null;if(fin!==null){const dl=typeof apCloseDelta==='function'?apCloseDelta(fin,target):{delta:null,pct:null},e=typeof apCloseEsito==='function'?apCloseEsito(dl.pct):null;esito={label:e?.label||'',cls:e?.cls||'na',delta:dl.delta,pct:dl.pct};boxes.push([plan.closed?'CONSOLIDATO':'CONSOLIDATO NEGOZIO',apPdfAmount(fin,def.unit),esito.cls==='ok'||esito.cls==='top'?GREEN:esito.cls==='near'?AMBER:esito.cls==='na'?INK:RED])}
   push(28+(esito?11:0),t=>{const bwid=(bw-(boxes.length-1)*4)/boxes.length;boxes.forEach(([k,v,c],j)=>{const bx=X+8+j*(bwid+4);rect(bx,t,bwid,24,SOFT,LINE,3);text(bx+5,t+4,5.6,k,'F2',MUTED);text(bx+5,t+12,8.4,fit(v,bwid-10,8.4,true),'F2',c)});
    if(esito)text(X+8,t+27,6.6,(esito.label||'')+(esito.pct!==null&&esito.pct!==undefined?'  ('+(esito.pct>0?'+':'')+num(esito.pct,1)+'% vs target)':''),'F2',esito.cls==='ok'||esito.cls==='top'?GREEN:esito.cls==='near'?AMBER:esito.cls==='na'?MUTED:RED)});
  }
  /* azioni e strumenti */
  const pairs=typeof apChecksActivePairs==='function'&&typeof apGuidedPairsFromMeta==='function'?apChecksActivePairs(apGuidedPairsFromMeta(m,o),(m.checks||[]).map(c=>({...c,saved:true}))):(Array.isArray(m.pairs)&&m.pairs.length?m.pairs.map(p=>({action:p.action,tool:(Array.isArray(p.tools)?p.tools:[p.tool]).filter(Boolean).join(' · ')})):String(o.actions||'').split(/\n+/).filter(Boolean).map(a=>({action:a,tool:''})));
  const pairsTools=!pairs.some(p=>p.tool)&&o.tools?String(o.tools):'';
  if(pairs.length||pairsTools){push(12,t=>text(X+8,t,6,'AZIONI E STRUMENTI','F2',MUTED));
   pairs.forEach(p=>{const a=apPdfWrap(p.action,bw-8,font,true),tl=p.tool?apPdfWrap(p.tool,bw-8,font-.8,false):[];push(a.length*lh+tl.length*(lh-1)+3,t=>{dot(X+9,t+2.4,3.4,ROSE);a.forEach((l,k)=>text(X+16,t+k*lh,font,l,'F2',INK));tl.forEach((l,k)=>text(X+16,t+a.length*lh+k*(lh-1),font-.8,l,'F1',MUTED))})});
   if(pairsTools){const tl=apPdfWrap('Strumenti: '+pairsTools,bw,font-.8,false);push(tl.length*(lh-1)+3,t=>tl.forEach((l,k)=>text(X+8,t+k*(lh-1),font-.8,l,'F1',MUTED)))}}
  /* CHECK */
  const checks=(Array.isArray(m.checks)?m.checks:[]).filter(c=>c&&c.date&&c.saved!==false).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  push(14,t=>{line(X+8,t+2,X+w-8,t+2,LINE,.5);text(X+8,t+5,6,'CHECK DI MONITORAGGIO ('+checks.length+')','F2',MUTED)});
  if(!checks.length)push(lh+2,t=>text(X+8,t,font-.6,'Nessun CHECK registrato','F1',MUTED));
  const maxChecks=objs.length>3?2:3;
  checks.slice(0,maxChecks).forEach(c=>{const rows=Array.isArray(c.rows)?c.rows:[],note=c.note?apPdfWrap(c.note,bw-6,font-.8,false):[];
   push(lh+rows.length*(lh-.6)+note.length*(lh-1)+3,t=>{text(X+8,t,font,'CHECK '+apPdfDate(c.date),'F2',INK);let xx=X+8+apPdfTextWidth('CHECK '+apPdfDate(c.date),font,true)+6;[['GREEN',[47,158,91]],['YELLOW',AMBER],['RED',[209,69,59]]].forEach(([k,cc])=>{const n=rows.filter(r=>r.light===k).length;dot(xx,t+1.2,5.6,n?cc:[226,229,232]);text(xx+7.4,t+.4,6.4,String(n),'F2',n?INK:GREY);xx+=19});
    rows.forEach((r,k)=>{const cc=r.light==='GREEN'?[47,158,91]:r.light==='YELLOW'?AMBER:r.light==='RED'?[209,69,59]:GREY;dot(X+10,t+lh+k*(lh-.6)+2.2,3.8,cc);text(X+17,t+lh+k*(lh-.6),font-.8,fit((r.action||'')+(r.light==='RED'&&r.newAction?'  >  '+r.newAction:''),bw-12,font-.8,false),'F1',INK)});
    note.forEach((l,k)=>text(X+10,t+lh+rows.length*(lh-.6)+k*(lh-1),font-.8,l,'F3',MUTED))})});
  if(checks.length>maxChecks)push(lh,t=>text(X+8,t,font-1,'+ '+(checks.length-maxChecks)+(checks.length-maxChecks===1?' CHECK precedente':' CHECK precedenti'),'F1',MUTED));
  /* ALERT */
  const alerts=(typeof apAlertsActive==='function'?apAlertsActive(m.alerts):(Array.isArray(m.alerts)?m.alerts:[])).filter(a=>a&&a.date).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const next=alerts.find(a=>a.date>=today),lastDue=alerts.filter(a=>a.date<today).pop(),due=!off&&!plan.closed&&!next&&lastDue;
  const al=next||lastDue;
  push(14,t=>{line(X+8,t+2,X+w-8,t+2,LINE,.5);text(X+8,t+5,6,'ALERT','F2',MUTED)});
  if(al){const ns=al.next_steps?apPdfWrap(al.next_steps,bw,font-.8,false):[];push(lh+ns.length*(lh-1)+2,t=>{text(X+8,t,font,due?'Alert scaduto il '+apPdfDate(al.date):next?'Prossimo alert '+apPdfDate(al.date):'Ultimo alert '+apPdfDate(al.date),'F2',due?RED:INK);ns.forEach((l,k)=>text(X+8,t+lh+k*(lh-1),font-.8,l,'F3',MUTED))})}
  else push(lh+2,t=>text(X+8,t,font-.6,'Nessun alert impostato','F1',MUTED));
  const note=typeof apGuidedNotes==='function'?apGuidedNotes(o.notes):String(o.notes||'');
  if(note){const nl=apPdfWrap(note,bw,font-.8,false);push(12+nl.length*(lh-1),t=>{line(X+8,t+2,X+w-8,t+2,LINE,.5);text(X+8,t+5,6,'NOTE','F2',MUTED);nl.forEach((l,k)=>text(X+8,t+12+k*(lh-1),font-.8,l,'F1',INK))})}
  const height=y+6;let X=0;
  return {height,draw(x,top,h){X=x;rect(x,top,w,h,WHITE,LINE,5);rect(x,top,w,17,col[1],null,5);rect(x,top+10,w,7,col[1]);text(x+8,top+5,7.4,'OBJ '+(i+1),'F2',col[0]);pillR(x+w-6,top+3,off?'DISATTIVATO':actionPlanStatusLabel(o.status).toUpperCase(),WHITE,col[0],6);ops.forEach(fn=>fn(top))}};
 }
 const cols=Math.max(1,Math.min(3,objs.length||1)),gap=8,cardW=(usable-(cols-1)*gap)/cols;
 const cards=objs.map((o,i)=>objCard(o,i,cardW)),rows=[];for(let i=0;i<cards.length;i+=cols)rows.push(cards.slice(i,i+cols));
 const premiseLines=apPdfWrap(apYtdPremise(plan.premise)||'—',usable-18,7.8,false),analysisH=20+premiseLines.length*9.8;
 const closeNote=String(plan.close_note||'').trim(),storeNote=String(plan.store_note||'').trim(),hasEsito=plan.closed||storeNote||plan.store_esito_at;
 const esitoLines=hasEsito?[...(closeNote?apPdfWrap('Note DM: '+closeNote,usable-18,7.4,false):[]),...(storeNote?apPdfWrap('Note negozio: '+storeNote,usable-18,7.4,false):[])]:[];
 const esitoH=hasEsito?24+Math.max(1,esitoLines.length)*9.4:0;
 const objectivesH=16+(rows.length?rows.reduce((n,r)=>n+Math.max(...r.map(c=>c.height))+gap,0):24);
 const bodyH=122+10+analysisH+10+objectivesH+(hasEsito?esitoH+6:0);
 const scale=Math.min(1,available/bodyH);
 content.push('q');
 if(scale<.999)content.push(scale.toFixed(5)+' 0 0 '+scale.toFixed(5)+' '+(M*(1-scale)).toFixed(3)+' '+((H-bodyTop)*(1-scale)).toFixed(3)+' cm');
 let top=bodyTop;const half=(usable-9)/2;
 chart(M,top,half,'YTD · DA INIZIO ANNO',previous&&Object.keys(previous).length?previous:null);chart(M+half+9,top,half,'PERIODO ACTION PLAN · CONFRONTO AP',period);top+=122+10;
 rect(M,top,usable,analysisH,SOFT,LINE,5);text(M+9,top+6,7.2,'ANALISI','F2',ROSE);premiseLines.forEach((l,k)=>text(M+9,top+18+k*9.8,7.8,l,'F1',INK));top+=analysisH+10;
 text(M,top,8.4,'OBIETTIVI, AZIONI E MONITORAGGIO','F2',BLUE);line(M,top+12,W-M,top+12,LINE,.6);top+=16;
 if(!rows.length){rect(M,top,usable,20,SOFT,LINE,4);text(M+9,top+6,7.6,'Nessun obiettivo inserito.','F1',MUTED);top+=24}
 rows.forEach(row=>{const rh=Math.max(...row.map(c=>c.height));row.forEach((c,j)=>c.draw(M+j*(cardW+gap),top,rh));top+=rh+gap});
 if(hasEsito){top+=-2;rect(M,top,usable,esitoH,plan.closed?GREEN_SOFT:SOFT,LINE,5);text(M+9,top+6,7.2,plan.closed?'ESITO · CHIUSO IL '+apPdfDate(plan.close_date)+(plan.closed_by?' DA '+String(plan.closed_by).toUpperCase():''):'ESITO DEL NEGOZIO (in attesa di chiusura DM)','F2',plan.closed?GREEN:ROSE);
  (esitoLines.length?esitoLines:['Nessuna nota di chiusura.']).forEach((l,k)=>text(M+9,top+19+k*9.4,7.4,l,'F1',INK))}
 content.push('Q');
 line(M,footTop,W-M,footTop,LINE,.65);
 text(M,footTop+6,6.6,'MIROGLIO FASHION  |  FIORELLA RUBINO  |  ACTION PLAN','F2',MUTED);
 textR(W-M,footTop+6,6.6,'Creato il '+apPdfDate(today)+'  ·  1 / 1 · A4','F1',MUTED);
 const stream=actionPlanPdfBytesFromText(content.join('\n')),frBytes=actionPlanPdfBase64Bytes(ACTION_PLAN_FR_JPEG_B64),miBytes=actionPlanPdfBase64Bytes(ACTION_PLAN_MIROGLIO_JPEG_B64),objsPdf=[];
 objsPdf[1]=actionPlanPdfBuildObject(1,actionPlanPdfBytesFromText('<< /Type /Catalog /Pages 2 0 R >>'));objsPdf[2]=actionPlanPdfBuildObject(2,actionPlanPdfBytesFromText('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));objsPdf[3]=actionPlanPdfBuildObject(3,actionPlanPdfBytesFromText(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> /XObject << /ImFR 7 0 R /ImMI 8 0 R >> >> /Contents 9 0 R >>`));objsPdf[4]=actionPlanPdfBuildObject(4,actionPlanPdfBytesFromText('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));objsPdf[5]=actionPlanPdfBuildObject(5,actionPlanPdfBytesFromText('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));objsPdf[6]=actionPlanPdfBuildObject(6,actionPlanPdfBytesFromText('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>'));objsPdf[7]=actionPlanPdfBuildStreamObject(7,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_FR_JPEG_SIZE[0]} /Height ${ACTION_PLAN_FR_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,frBytes);objsPdf[8]=actionPlanPdfBuildStreamObject(8,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[0]} /Height ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,miBytes);objsPdf[9]=actionPlanPdfBuildStreamObject(9,'',stream);objsPdf[10]=actionPlanPdfBuildObject(10,actionPlanPdfBytesFromText(`<< /Title (${actionPlanPdfEscape('Action Plan - '+(st?.name||'Negozio'))}) /Author (Miroglio Fashion - Fiorella Rubino) /Creator (AGENDA DM) >>`));
 const header=new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10]),parts=[header],offsets=[0];let pos=header.length;for(let i=1;i<=10;i++){offsets[i]=pos;parts.push(objsPdf[i]);pos+=objsPdf[i].length}const xrefPos=pos;let xref='xref\n0 11\n0000000000 65535 f \n';for(let i=1;i<=10;i++)xref+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';xref+=`trailer\n<< /Size 11 /Root 1 0 R /Info 10 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;parts.push(actionPlanPdfBytesFromText(xref));return actionPlanPdfConcat(parts)
}
function actionPlanPdfBytesToBase64(bytes){let binary='',chunk=0x8000;for(let i=0;i<bytes.length;i+=chunk){const part=bytes.subarray(i,Math.min(i+chunk,bytes.length));binary+=String.fromCharCode.apply(null,part)}return btoa(binary)}
function triggerActionPlanPdfDownload(bytes,fileName){if(!(bytes instanceof Uint8Array)||bytes.length<8)throw new Error('PDF vuoto o non valido');const signature=String.fromCharCode(...bytes.slice(0,5));if(signature!=='%PDF-')throw new Error('Firma PDF non valida');const a=document.createElement('a');const supportsDownload='download' in a;const dataUrl='data:application/pdf;base64,'+actionPlanPdfBytesToBase64(bytes);if(supportsDownload){a.href=dataUrl;a.download=fileName;a.rel='noopener';a.target='_self';a.setAttribute('aria-hidden','true');a.style.position='fixed';a.style.left='-10000px';a.style.top='0';a.style.width='1px';a.style.height='1px';document.body.appendChild(a);a.dispatchEvent(new MouseEvent('click',{view:window,bubbles:true,cancelable:true}));setTimeout(()=>a.remove(),1200);return true}const opened=window.open(dataUrl,'_blank','noopener,noreferrer');if(!opened)throw new Error('Il browser ha bloccato il download del PDF');return true}
async function downloadActionPlanPdf(planId,sourceButton=null){const plan=[...(actionPlanCache?.plans||[]),...(rmActionPlansCache?.plans||[])].find(x=>String(x.plan_id)===String(planId));if(!plan){toast('Action Plan non disponibile',true);return false}const btn=sourceButton||null,oldText=btn?.textContent||'';try{if(btn){btn.disabled=true;btn.classList.add('ap-save-working');btn.setAttribute('aria-busy','true');btn.textContent='Creazione PDF…';await new Promise(resolve=>setTimeout(resolve,40))}const bytes=buildActionPlanPdfBytes(plan);triggerActionPlanPdfDownload(bytes,actionPlanPdfFileName(plan));toast('PDF Action Plan creato e scaricato');return true}catch(err){console.error('Errore PDF Action Plan',err);toast('Creazione PDF non riuscita: '+(err?.message||'errore imprevisto'),true);return false}finally{if(btn){btn.classList.remove('ap-save-working');btn.removeAttribute('aria-busy');btn.disabled=false;btn.textContent=oldText||'CREA PDF'}}}
function wireActionPlanPdfDownload(){if(document.body.dataset.actionPlanPdfBound==='1')return;document.body.dataset.actionPlanPdfBound='1';document.addEventListener('click',e=>{const btn=e.target.closest?.('[data-action-plan-pdf]');if(!btn)return;e.preventDefault();e.stopPropagation();const planId=String(btn.dataset.actionPlanPdf||'').trim();if(planId)downloadActionPlanPdf(planId,btn)},true)}


async function loadActionPlanReport(force=false){if(currentUser?.role!=='ADMIN')return;const params={year:$('#actionPlanReportYear')?.value||'',fraction:$('#actionPlanReportFraction')?.value||'',region:$('#actionPlanReportRegion')?.value||'',store_id:$('#actionPlanReportStore')?.value||''};try{actionPlanReportCache=await window.agendaCloudApi.request('getActionPlanReport',{...params,__force:force});renderActionPlanReport()}catch(err){toast(err.message||'Impossibile caricare il Report Action Plan',true)}}
function renderActionPlanReport(){const d=actionPlanReportCache;if(!d)return;const k=d.kpis||{},pct=Number(k.achievement_pct)||0;$('#actionPlanReportKpis').innerHTML=[['Action Plan',k.plans||0],['OBJ totali',k.objectives||0],['OBJ raggiunti',k.achieved||0],['Raggiungimento',actionPlanPctFmt(pct)],['Negozi con piani',k.stores_with_plans||0]].map(([l,v])=>`<div class="card kpi-card"><span>${esc(l)}</span><strong>${esc(v)}</strong></div>`).join('');const stores=(d.stores||[]).slice().sort((a,b)=>b.achievement_pct-a.achievement_pct||b.achieved-a.achieved||a.name.localeCompare(b.name)),regions=(d.regions||[]).slice().sort((a,b)=>b.achievement_pct-a.achievement_pct||a.region.localeCompare(b.region));$('#actionPlanStoreRanking').innerHTML=stores.length?stores.map((x,i)=>`<div class="action-rank-row"><span class="action-rank-pos">${i+1}</span><span>${esc(x.code||'—')} · ${esc(x.name)}</span><div class="action-rank-track"><div class="action-rank-fill" style="width:${Math.min(100,Math.max(0,x.achievement_pct))}%;background:${esc(regionColor(x.region))}"></div></div><span class="action-rank-value">${actionPlanPctFmt(x.achievement_pct)}</span></div>`).join(''):'<div class="empty">Nessun dato.</div>';$('#actionPlanRegionRanking').innerHTML=regions.length?regions.map((x,i)=>`<div class="action-rank-row"><span class="action-rank-pos">${i+1}</span><span>${esc(x.region)}</span><div class="action-rank-track"><div class="action-rank-fill" style="width:${Math.min(100,Math.max(0,x.achievement_pct))}%;background:${esc(regionColor(x.region))}"></div></div><span class="action-rank-value">${actionPlanPctFmt(x.achievement_pct)}</span></div>`).join(''):'<div class="empty">Nessun dato.</div>';$('#actionPlanPeriodChart').innerHTML=(d.periods||[]).length?(d.periods||[]).map(x=>`<div class="action-period-row"><strong>${esc(x.period)}</strong><div class="action-rank-track"><div class="action-rank-fill" style="width:${Math.min(100,Math.max(0,x.achievement_pct))}%"></div></div><span class="action-rank-value">${actionPlanPctFmt(x.achievement_pct)}</span></div>`).join(''):'<div class="empty">Nessun periodo.</div>';const total=Number(k.objectives)||0,ach=Number(k.achieved)||0,inProgress=Number(k.in_progress)||0,notAchieved=Number(k.not_achieved)||0,pctOf=v=>total?v/total*100:0;$('#actionPlanStatusChart').innerHTML=`<div class="action-status-bar"><strong>Raggiunti</strong><div class="action-status-bar-track"><div class="action-status-bar-fill achieved" style="width:${pctOf(ach)}%"></div></div><span>${ach}</span></div><div class="action-status-bar"><strong>In corso</strong><div class="action-status-bar-track"><div class="action-status-bar-fill open" style="width:${pctOf(inProgress)}%"></div></div><span>${inProgress}</span></div><div class="action-status-bar"><strong>Non raggiunti</strong><div class="action-status-bar-track"><div class="action-status-bar-fill not-achieved" style="width:${pctOf(notAchieved)}%"></div></div><span>${notAchieved}</span></div>`;$('#actionPlanReportTable').innerHTML=stores.length?`<table class="data-table"><thead><tr><th>Regione</th><th>Codice</th><th>Negozio</th><th>Action Plan</th><th>OBJ</th><th>Raggiunti</th><th>In corso</th><th>Non raggiunti</th><th>Raggiungimento</th><th>Ultimo aggiornamento</th></tr></thead><tbody>${stores.map(x=>`<tr><td>${esc(x.region)}</td><td>${esc(x.code||'—')}</td><td>${esc(x.name)}</td><td>${x.plan_count}</td><td>${x.objectives}</td><td>${x.achieved}</td><td>${x.in_progress||0}</td><td>${x.not_achieved||0}</td><td><span class="action-status ${x.achievement_pct>=100?'achieved':'in-progress'}">${actionPlanPctFmt(x.achievement_pct)}</span></td><td>${esc(x.last_update?fmtDmy(String(x.last_update)):'—')}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun dato disponibile.</div>'}




let agendaDmCache=null,agendaDmFocusTodayPending=false;
function agendaDmTypeLabel(type){
 const map={STORE_VISIT:'Store Visit',DM_HOLIDAY:'Ferie DM',CALL_DISTRICT:'Call Distretto',SMART_WORKING:'Smartworking',DM_OFFICE:'Sede',DISTRICT_MEETING:'Riunione Distretto',NOTE:'Nota generale'};
 return map[String(type||'')]||String(type||'Evento');
}
function agendaDmChip(type){
 const t=String(type||'');
 if(t==='STORE_VISIT')return '<span class="chip sv">SV</span>';
 if(t==='DM_HOLIDAY')return '<span class="chip dm">F</span>';
 if(t==='CALL_DISTRICT')return `<span class="chip call-district">${typeMeta.CALL_DISTRICT.abbr}</span>`;
 if(t==='SMART_WORKING')return `<span class="chip smart-working">${typeMeta.SMART_WORKING.abbr}</span>`;
 if(t==='DM_OFFICE')return `<span class="chip dm-office">${typeMeta.DM_OFFICE.abbr}</span>`;
 if(t==='DISTRICT_MEETING')return `<span class="chip district-meeting">${typeMeta.DISTRICT_MEETING.abbr}</span>`;
 return '<span class="chip info-general">⚑</span>';
}
function agendaDmStatusForDate(date){
 const today=isoDate(new Date()),d=String(date||'');
 if(d>today)return {key:'future',label:'PROGRAMMATO'};
 if(d===today)return {key:'today',label:'OGGI'};
 return {key:'past',label:'SVOLTO'};
}
function agendaDmLocation(ev){
 if(String(ev.event_type)==='STORE_VISIT'){
  const st=storeById(ev.store_id);
  return {main:st?`${st.code||''}${st.code?' · ':''}${st.name}`:'Negozio',sub:st?.region||''};
 }
 return {main:'INFO VARIE',sub:agendaDmTypeLabel(ev.event_type)};
}
const agendaCommercialWeekMemo=new Map();
function agendaCommercialWeek(ev){const memoKey=String(ev.event_date||'');if(agendaCommercialWeekMemo.has(memoKey))return agendaCommercialWeekMemo.get(memoKey);if(agendaCommercialWeekMemo.size>4000)agendaCommercialWeekMemo.clear();const out=agendaCommercialWeekCompute(ev);agendaCommercialWeekMemo.set(memoKey,out);return out}
function agendaCommercialWeekCompute(ev){const d=parseDate(ev.event_date),w=isoWeekInfo(d),monday=isoMonday(w.year,w.week),sunday=addDays(monday,6);return {key:`${w.year}-${String(w.week).padStart(2,'0')}`,year:w.year,week:w.week,monday,sunday,label:`WK${String(w.week).padStart(2,'0')}`,range:`${monday.toLocaleDateString('it-IT',{day:'2-digit',month:'short'}).toUpperCase()} – ${sunday.toLocaleDateString('it-IT',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase()}`}}
function agendaDmFocusToday(){if(!agendaDmFocusTodayPending||currentUser?.role!=='ADMIN'||!$('#page-agenda')?.classList.contains('active'))return;const host=$('#agendaDmList');if(!host)return;const rows=[...host.querySelectorAll('.agenda-dm-row[data-agenda-date]')];if(!rows.length){agendaDmFocusTodayPending=false;return}const today=isoDate(new Date());let target=rows.find(r=>r.dataset.agendaDate===today);if(!target)target=rows.reduce((best,r)=>{const distance=Math.abs(Date.parse(r.dataset.agendaDate+'T12:00:00')-Date.parse(today+'T12:00:00'));return !best||distance<best.distance?{row:r,distance}:best},null)?.row;agendaDmFocusTodayPending=false;if(target)requestAnimationFrame(()=>{if($('#page-agenda')?.classList.contains('active'))target.scrollIntoView({block:'center',behavior:'instant'})})}
function renderAgendaDm(){
 const host=$('#agendaDmList'),kpis=$('#agendaDmKpis');if(!host||!kpis)return;
 const rows=(agendaDmCache?.events||[]).slice().sort((a,b)=>String(b.event_date||'').localeCompare(String(a.event_date||''))||String(b.created_at||'').localeCompare(String(a.created_at||'')));
 const today=isoDate(new Date()),planned=rows.filter(x=>String(x.event_date)>today).length,todayN=rows.filter(x=>String(x.event_date)===today).length,past=rows.filter(x=>String(x.event_date)<today).length;
 kpis.innerHTML=[['PROGRAMMATI',planned],['OGGI',todayN],['GIÀ SVOLTI',past],['TOTALE',rows.length]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');
 if(!rows.length){host.innerHTML='<div class="empty">Nessun appuntamento disponibile.</div>';agendaDmFocusTodayPending=false;return}
 const groups=[];let current=null;
 rows.forEach(ev=>{const wk=agendaCommercialWeek(ev);if(!current||current.key!==wk.key){current={...wk,items:[]};groups.push(current)}current.items.push(ev)});
 host.innerHTML=groups.map(g=>{const body=g.items.map(ev=>{const st=agendaDmStatusForDate(ev.event_date),loc=agendaDmLocation(ev),note=String(ev.note||ev.raw_text||'').trim(),d=parseDate(ev.event_date),dateLabel=d.toLocaleDateString('it-IT',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});return `<div class="agenda-dm-row ${st.key}" data-agenda-date="${esc(ev.event_date||'')}"><div class="agenda-dm-date"><strong>${esc(dateLabel)}</strong><span><span class="agenda-dm-status ${st.key}">${st.label}</span></span></div><div class="agenda-dm-type">${agendaDmChip(ev.event_type)}<strong>${esc(agendaDmTypeLabel(ev.event_type))}</strong></div><div class="agenda-dm-location"><strong>${esc(loc.main)}</strong>${loc.sub?`<span>${esc(loc.sub)}</span>`:''}</div><div class="agenda-dm-note ${note?'':'empty-note'}">${note?esc(note):'Nessuna nota'}</div></div>`}).join('');return `<section class="agenda-dm-week"><div class="agenda-dm-week-head"><strong>${g.label}</strong><span>${esc(g.range)}</span><span class="week-count">${g.items.length} attività</span></div><div class="agenda-dm-week-body">${body}</div></section>`}).join('');agendaDmFocusToday();
}
async function loadAgendaDm(force=false){
 if(currentUser?.role!=='ADMIN')return;
 const host=$('#agendaDmList');if(host&&!agendaDmCache)host.innerHTML='<div class="empty">Caricamento…</div>';
 try{
  agendaDmCache=await window.agendaCloudApi.request('getAgendaEvents',{force:!!force,__force:!!force});
  renderAgendaDm();
 }catch(err){if(host)host.innerHTML=`<div class="empty">Impossibile caricare l’Agenda: ${esc(err.message||'errore')}</div>`;toast(err.message||'Impossibile caricare l’Agenda',true)}
}


function rmPct(v){const n=Number(v)||0;return `${n.toFixed(1)}%`}
function rmHours(v){const n=Number(v)||0;return n.toLocaleString('it-IT',{minimumFractionDigits:0,maximumFractionDigits:1})}
function rmDirectoryDms(){return profileDirectory?.dms||[]}
function rmSelectedDm(){return rmDirectoryDms().find(d=>String(d.dm_id)===String(rmSelectedDmId))||null}
function initRM(){if(!isRetailManager())return;rmCalendarAnchorDate=rmCalendarAnchorDate||isoDate(new Date());const years=[2024,2025,2026,2027,2028,2029],cy=new Date().getFullYear();if($('#rmHolidayYear'))$('#rmHolidayYear').innerHTML=years.map(y=>`<option ${y===cy?'selected':''}>${y}</option>`).join('');if($('#rmActionYear'))$('#rmActionYear').innerHTML='<option value="">Tutti</option>'+years.map(y=>`<option>${y}</option>`).join('');syncRMDirectoryControls();syncRMCalendarControls()}
function syncRMDirectoryControls(){const dms=rmDirectoryDms();if(!rmSelectedDmId&&dms.length)rmSelectedDmId=String(dms[0].dm_id);const options=dms.map(d=>`<option value="${esc(d.dm_id)}">${esc(d.display_name||d.username)}</option>`).join('');$$('.rm-supervision-dm').forEach(sel=>{if(sel.id==='rmActionDm')return;sel.innerHTML=options;sel.value=rmSelectedDmId});const holiday=$('#rmHolidayDm');if(holiday){const prev=holiday.value;holiday.innerHTML='<option value="">TUTTA LA CATENA · Tutti i DM</option>'+options;holiday.value=[...holiday.options].some(o=>o.value===prev)?prev:''}const ot=$('#rmOvertimeDm');if(ot){const old=ot.value;ot.innerHTML='<option value="">TUTTA LA CATENA · Tutti i DM</option>'+options;ot.value=[...ot.options].some(x=>x.value===old)?old:''}const ap=$('#rmActionDm');if(ap){const old=ap.value;ap.innerHTML='<option value="">TUTTA LA CATENA · Tutti i DM</option>'+options;ap.value=[...ap.options].some(x=>x.value===old)?old:''}const cal=rmCalEl('dm');if(cal){cal.innerHTML='<option value="">Tutti i DM</option>'+options;cal.value=rmCalendarDmId}syncRMHolidayStoreOptions()}
function setRMDmScope(dmId,reload=false){rmSelectedDmId=String(dmId||rmSelectedDmId||rmDirectoryDms()[0]?.dm_id||'');$$('.rm-supervision-dm').forEach(sel=>{if(sel.id!=='rmActionDm')sel.value=rmSelectedDmId});rmHolidayReportCache=rmHolidayConsolidatedCache=rmHolidayConsolidatedReportCache=rmHolidayPlanningCache=rmOvertimeCache=rmActionPlansCache=rmActionReportCache=null;syncRMHolidayStoreOptions();if(reload){const active=document.querySelector('.page.active')?.id||'';if(active==='page-rmactionplans')loadRMActionPlans(true)}}
function syncRMHolidayStoreOptions(){const sel=$('#rmHolidayStore');if(!sel)return;const dm=rmSelectedDm(),old=sel.value;sel.innerHTML='<option value="">Seleziona negozio</option>'+((dm?.stores||[]).map(st=>`<option value="${esc(st.store_id)}">${esc([st.store_code,st.name].filter(Boolean).join(' · '))}</option>`).join(''));if([...sel.options].some(o=>o.value===old))sel.value=old;else sel.value=''}
/* La stessa vista serve due pagine: CALENDARIO DM per il profilo RM e OVERVIEW DM
   per il profilo DM. Un utente e' sempre di un solo profilo, quindi basta scegliere
   gli id a seconda di chi guarda: una sola implementazione, nessuna divergenza. */
const RM_CAL_IDS={
 rm:{prev:'rmCalPrev',today:'rmCalToday',next:'rmCalNext',view:'rmCalendarView',date:'rmCalendarDate',
     dm:'rmCalendarDm',fit:'rmCalFitBtn',reload:'reloadRMCalendarBtn',kpis:'rmCalendarKpis',
     label:'rmCalendarRangeLabel',grid:'rmCalendarGrid'},
 dm:{prev:'dmOvPrev',today:'dmOvToday',next:'dmOvNext',view:'dmOvView',date:'dmOvDate',
     dm:'dmOvDm',fit:'dmOvFitBtn',reload:'reloadDmOverviewBtn',kpis:'dmOvKpis',
     label:'dmOvRangeLabel',grid:'dmOvGrid'}};
function rmCalEl(k){const set=RM_CAL_IDS[isRetailManager()?'rm':'dm'];return set&&set[k]?$('#'+set[k]):null}
function rmCalendarRange(){const anchor=parseDate(rmCalendarAnchorDate||isoDate(new Date()));if(rmCalendarView==='day'){const d=isoDate(anchor);return {from:d,to:d,dates:[d],label:fmtDate(d)}}if(rmCalendarView==='month'){const start=new Date(anchor.getFullYear(),anchor.getMonth(),1),end=new Date(anchor.getFullYear(),anchor.getMonth()+1,0),dates=[];for(let d=new Date(start);d<=end;d=addDays(d,1))dates.push(isoDate(d));return {from:isoDate(start),to:isoDate(end),dates,label:start.toLocaleDateString('it-IT',{month:'long',year:'numeric'})}}const start=mondayOf(anchor),dates=Array.from({length:7},(_,i)=>isoDate(addDays(start,i)));return {from:dates[0],to:dates[6],dates,label:`${fmtDate(dates[0])} — ${fmtDate(dates[6])}`}}
function syncRMCalendarControls(){if(rmCalEl('date'))rmCalEl('date').value=rmCalendarAnchorDate||isoDate(new Date());if(rmCalEl('view'))rmCalEl('view').value=rmCalendarView}
function applyRMCalendarFit(){
 const host=rmCalEl('grid'),table=host?.querySelector('.rm-calendar-table'),btn=rmCalEl('fit');
 if(btn){btn.setAttribute('aria-pressed',String(rmCalendarFitActive));btn.title=rmCalendarFitActive?'Ripristina le dimensioni del calendario':'Adatta tutte le righe del calendario all’altezza dello schermo';}
 if(!host)return;
 host.classList.toggle('rm-fit-active',rmCalendarFitActive);
 host.style.maxHeight='';
 if(!table)return;
 table.style.zoom='1';
 if(!rmCalendarFitActive)return;
 const naturalHeight=table.getBoundingClientRect().height;
 const availableHeight=Math.max(1,Math.floor(window.innerHeight-host.getBoundingClientRect().top-14));
 host.style.maxHeight=availableHeight+'px';
 if(naturalHeight>availableHeight){
  const ratio=Math.min(1,Math.max(0.08,(availableHeight-4)/naturalHeight));
  table.style.zoom=String(ratio);
 }
}
function toggleRMCalendarFit(){rmCalendarFitActive=!rmCalendarFitActive;requestAnimationFrame(applyRMCalendarFit)}
function shiftRMCalendar(dir){const d=parseDate(rmCalendarAnchorDate||isoDate(new Date()));if(rmCalendarView==='month')d.setMonth(d.getMonth()+dir);else d.setDate(d.getDate()+dir*(rmCalendarView==='week'?7:1));rmCalendarAnchorDate=isoDate(d);syncRMCalendarControls();loadRMCalendar(true)}
let rmCalendarRequestSequence=0;
async function loadRMCalendar(force=false){if(!currentUser||(currentUser.role!=='ADMIN'&&!isRetailManager()))return;{const g=rmCalEl('grid');if(g)delete g.dataset.todayScrollKey}const requestSequence=++rmCalendarRequestSequence,range=rmCalendarRange();try{const data=await window.agendaCloudApi.request('getRMCalendar',{from:range.from,to:range.to,__force:force});if(requestSequence!==rmCalendarRequestSequence)return;rmCalendarCache=data;renderRMCalendar()}catch(err){if(requestSequence!==rmCalendarRequestSequence)return;const errHost=rmCalEl('grid');if(errHost)errHost.innerHTML=`<div class="empty">${esc(err.message||'Impossibile caricare il calendario')}</div>`;toast(err.message||'Impossibile caricare il calendario RM',true)}}
function rmEventLabel(e){if(e.event_type==='STORE_VISIT')return `SV · ${String(e.store_name||'').trim()||String(e.store_code||'').trim()||'Negozio'}`;if(e.event_type==='DM_HOLIDAY')return 'FERIE DM · '+ferieHoursLabel(e.hours);if(e.event_type==='CALL_DISTRICT')return 'CALL';if(e.event_type==='DM_OFFICE')return 'SEDE'+(e.note?' · '+String(e.note).trim():'');if(e.event_type==='DISTRICT_MEETING')return 'RIUNIONE DISTRETTO'+(e.note?' · '+String(e.note).trim():'');if(e.event_type==='SMART_WORKING')return 'SMARTWORKING'+(e.note?' · '+String(e.note).trim():'');if(e.event_type==='NOTE')return String(e.note||e.raw_text||'NOTE').trim()||'NOTE';return e.event_type||'—'}
function renderRMCalendar(){const d=rmCalendarCache,host=rmCalEl('grid');if(!d||!host)return;const range=rmCalendarRange(),dmFilter=String(rmCalEl('dm')?.value||rmCalendarDmId||'');rmCalendarDmId=dmFilter;const dms=(d.dms||[]).filter(x=>!dmFilter||String(x.dm_id)===dmFilter),events=(d.events||[]).filter(e=>!dmFilter||String(e.dm_id)===dmFilter),by=new Map();events.forEach(e=>{const k=`${e.dm_id}|${e.event_date}`,a=by.get(k)||[];a.push(e);by.set(k,a)});const visits=events.filter(e=>e.event_type==='STORE_VISIT').length,hol=events.filter(e=>e.event_type==='DM_HOLIDAY').length,other=events.length-visits-hol;rmCalEl('kpis').innerHTML=[['DM visualizzati',dms.length],['Attività',events.length],['Store Visit',visits],['Ferie DM',hol],['Note / Call',other]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');rmCalEl('label').textContent=range.label;const rmDayMeta=range.dates.map((ds,i)=>{const date=parseDate(ds),week=isoWeekInfo(date),previous=i?isoWeekInfo(parseDate(range.dates[i-1])):null,next=i<range.dates.length-1?isoWeekInfo(parseDate(range.dates[i+1])):null,day=date.getDay();return {ds,date,week,isStart:!previous||week.week!==previous.week||week.year!==previous.year,isEnd:!next||week.week!==next.week||week.year!==next.year,weekend:day===0||day===6,sunday:day===0,holiday:itHolidayName(date)}});const rmWeekGroups=[];rmDayMeta.forEach(day=>{if(day.isStart)rmWeekGroups.push({week:day.week,dates:[],alt:rmWeekGroups.length%2===1});const group=rmWeekGroups[rmWeekGroups.length-1];day.alt=group.alt;group.dates.push(day.ds)});const rmDayCls=day=>`rm-date-col${day.alt?' rm-week-alt':''}${day.weekend?' rm-weekend':''}${day.sunday?' rm-sunday':''}${day.holiday?' rm-holiday':''}${day.isStart?' rm-week-start':''}${day.isEnd?' rm-week-end':''}`;const rmWeekHeader=rmWeekGroups.map(group=>`<th class="rm-week-band${group.alt?' rm-week-alt':''}" scope="colgroup" colspan="${group.dates.length}">SETTIMANA ${String(group.week.week).padStart(2,'0')} · ${parseDate(group.dates[0]).toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit'})} – ${parseDate(group.dates[group.dates.length-1]).toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit'})}</th>`).join('');const th=rmDayMeta.map(day=>`<th class="${rmDayCls(day)}" data-rm-date="${day.ds}"${day.holiday?` title="${esc(day.holiday)}"`:''}><span class="rm-day-label">${day.date.toLocaleDateString('it-IT',{weekday:'short',day:'2-digit',month:'2-digit'})}</span>${day.holiday?`<span class="rm-day-holiday">${esc(itHolidayShort(day.holiday))}</span>`:''}</th>`).join('');const rows=dms.map(dm=>`<tr><td class="rm-dm-col">${esc(dm.display_name||dm.username)}</td>${rmDayMeta.map(day=>{const ds=day.ds,arr=by.get(`${dm.dm_id}|${ds}`)||[],items=arr.map(e=>{const cls=e.event_type==='STORE_VISIT'?'sv':e.event_type==='DM_HOLIDAY'?'holiday':e.event_type==='CALL_DISTRICT'||e.event_type==='DISTRICT_MEETING'?'call':e.event_type==='SMART_WORKING'?'sw':e.event_type==='DM_OFFICE'?'sv':'note',tip=[rmEventLabel(e),e.store_name,e.note||e.raw_text].filter(Boolean).join(' · ');return `<span class="rm-cal-item ${cls}" title="${esc(tip)}">${esc(rmEventLabel(e))}</span>`}).join('');return `<td class="${rmDayCls(day)}"${day.holiday?` title="${esc(day.holiday)}"`:''}><div class="rm-cal-day">${items||'<span class="rm-cal-empty">—</span>'}</div></td>`}).join('')}</tr>`).join('');host.innerHTML=dms.length?`<table class="rm-calendar-table ${rmCalendarView==='month'?'month-view':''}"><thead><tr class="rm-week-row"><th class="rm-dm-col rm-week-corner" rowspan="2" scope="col">DM</th>${rmWeekHeader}</tr><tr class="rm-day-row">${th}</tr></thead><tbody>${rows}</tbody></table>`:'<div class="empty">Nessun DM disponibile.</div>';requestAnimationFrame(()=>{applyRMCalendarFit();rmCalendarScrollToToday(host,`${rmCalendarView}|${range.from}|${range.to}`)})}
/* Overview DM: all'apertura (e a ogni caricamento) il giorno di oggi e' la prima colonna dopo la colonna DM.
   Cambiare filtro DM o ADATTA non sposta la vista scelta dall'utente. */
function rmCalendarScrollToToday(host,key){if(!host||host.dataset.todayScrollKey===key)return;const table=host.querySelector('.rm-calendar-table'),th=host.querySelector(`thead th[data-rm-date="${isoDate(new Date())}"]`);if(!table||!th)return;host.dataset.todayScrollKey=key;table.style.marginRight='';
 /* Tutto visibile (Giorno, Settimana): niente da scorrere. */
 if(host.scrollWidth<=host.clientWidth+1)return;
 const go=()=>{const stick=host.querySelector('thead .rm-dm-col')?.getBoundingClientRect().width||0,target=Math.max(0,host.scrollLeft+th.getBoundingClientRect().left-host.getBoundingClientRect().left-stick),max=host.scrollWidth-host.clientWidth;
  /* Ultimi giorni del mese: spazio vuoto in coda, cosi' oggi resta comunque la prima colonna. */
  const z=Number(table.style.zoom)||1,grow=px=>{table.style.marginRight=Math.ceil((parseFloat(table.style.marginRight)||0)+px/z)+'px'};
  if(target>max)grow(target-max);
  host.scrollLeft=target;
  /* Il massimo reale puo' differire di qualche px (barra di scorrimento): correggo una volta. */
  if(host.scrollLeft<target-1){grow(target-host.scrollLeft);host.scrollLeft=target}};
 go();requestAnimationFrame(go)}

let rmHolidayReportRequest=0,rmHolidayReportData=null;
function rmHolidaySum(rows,k){return rows.reduce((a,r)=>a+(Number(r[k])||0),0)}
function rmHolidayCombine(res,type){
 const stores=res.flatMap(({dm,report})=>(report.stores||[]).map(x=>({...x,dm_name:dm.display_name||dm.username,dm_id:dm.dm_id,consolidated_year:Number(report.meta?.year)||null})));
 const keys=type==='PLANNING'?['employees','total_hours','planned_hours']:['employees','used_hours','residual_ac_hours','residual_ap_hours','remaining_total_hours','entitlement_year_end'];
 const map=new Map();
 for(const x of stores){const k=String(x.region||'DA ASSEGNARE'),r=map.get(k)||{region:k,stores:0};r.stores++;for(const n of keys)r[n]=(r[n]||0)+(Number(x[n])||0);map.set(k,r)}
 const rate=(a,b)=>b>0?a/b*100:0;
 const regions=[...map.values()].map(r=>({...r,residual_hours:(r.total_hours||0)-(r.planned_hours||0),disposal_pct:type==='PLANNING'?rate(r.planned_hours,r.total_hours):holidayConsolidatedDisposal(r.entitlement_year_end,r.residual_ac_hours,r.residual_ap_hours)}));
 const monthly=Array.from({length:12},(_,i)=>({month:i+1,hours:res.reduce((a,x)=>a+(Number((x.report.months||[]).find(m=>Number(m.month)===i+1)?.hours)||0),0)}));
 const monthsByRegion={};for(const {report} of res)for(const [region,months] of Object.entries(report.months_by_region||{})){const tgt=monthsByRegion[region]||(monthsByRegion[region]={});for(const [m,h] of Object.entries(months))tgt[m]=(tgt[m]||0)+(Number(h)||0)}
 return {stores:stores.map(r=>({...r,disposal_pct:type==='PLANNING'?rate(Number(r.planned_hours),Number(r.total_hours)):holidayConsolidatedDisposal(r.entitlement_year_end,r.residual_ac_hours,r.residual_ap_hours)})),regions,months:monthly,months_by_region:monthsByRegion,sources:res.map(x=>({dm:x.dm.display_name||x.dm.username,meta:x.report.meta||null}))};
}
/* RM: i dati di tutti i DM di una sezione con una sola richiesta (getRMMulti).
   Con un backend che non la conosce si torna alle richieste per singolo DM. */
async function rmPerDm(action,dms,params,force){
 if(!dms.length)return [];
 try{
  const r=await window.agendaCloudApi.request('getRMMulti',{inner_action:action,dm_ids:dms.map(d=>String(d.dm_id)),params,__force:force});
  if(r&&r.results)return dms.map(dm=>{const x=r.results[String(dm.dm_id)];if(!x||!x.ok)throw new AgendaApiError(x?.error?.code||'API_ERROR',x?.error?.message||'Dati del DM non disponibili.');return {dm,data:x.data}});
 }catch(err){if(err?.code!=='UNKNOWN_ACTION')throw err}
 const out=[];
 for(let i=0;i<dms.length;i+=4)out.push(...await Promise.all(dms.slice(i,i+4).map(async dm=>({dm,data:await window.agendaCloudApi.request(action,{...params,target_dm_id:dm.dm_id,__force:force})}))));
 return out;
}
async function loadRMHolidays(force=false){
 if(!isRetailManager())return;
 const seq=++rmHolidayReportRequest,selected=$('#rmHolidayDm')?.value||'',type=$('#rmHolidayReportType')?.value||'PLANNING',year=Number($('#rmHolidayYear')?.value)||new Date().getFullYear();
 const dms=rmDirectoryDms().filter(d=>!selected||String(d.dm_id)===selected),action=type==='PLANNING'?'getRMHolidayReport':'getRMHolidayConsolidatedReport';
 $('#rmHolidayReportRegion').disabled=true;
 try{
  const results=(await rmPerDm(action,dms,type==='PLANNING'?{year}:{},force)).map(x=>({dm:x.dm,report:x.data}));
  if(seq!==rmHolidayReportRequest)return;
  rmHolidayReportData={...rmHolidayCombine(results,type),type};
  const sel=$('#rmHolidayReportRegion'),previous=sel.value,regions=rmHolidayReportData.regions.map(r=>r.region).sort((a,b)=>a.localeCompare(b,'it'));
  sel.innerHTML='<option value="">Tutte le regioni</option>'+regions.map(r=>'<option value="'+esc(r)+'">'+esc(r)+'</option>').join('');
  sel.value=regions.includes(previous)?previous:'';
  renderRMHolidayReport();
 }catch(err){if(seq!==rmHolidayReportRequest)return;rmHolidayReportData=null;renderRMHolidayReport();toast(err.message||'Impossibile caricare Report Ferie RM',true)}
 finally{if(seq===rmHolidayReportRequest)$('#rmHolidayReportRegion').disabled=false}
}
function rmConsolidatedPace(year){const y=Number(year),now=new Date();if(!Number.isInteger(y)||y<2000||y>2100)return null;if(y<now.getFullYear())return 100;if(y>now.getFullYear())return 0;return Math.max(0,Math.min(100,100*(Date.UTC(y,now.getMonth(),now.getDate())-Date.UTC(y,0,1)+86400000)/(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))))}
function rmDisposalColor(v,year){const pace=rmConsolidatedPace(year);if(pace===null)return 'pace-unrated';const delta=Number(v)-pace;return delta>=-3?'pace-green':delta>=-12?'pace-amber':'pace-red'}
function renderRMHolidayReport(){
 const d=rmHolidayReportData,type=d?.type||$('#rmHolidayReportType')?.value||'PLANNING',planning=type==='PLANNING';
 $('#rmHolidayReportPlanningSection').classList.toggle('hidden',!planning);$('#rmHolidayReportConsolidatedSection').classList.toggle('hidden',planning);
 const period=$('#rmHolidayConsolidatedPeriod');if(period){period.classList.toggle('hidden',planning);period.innerHTML=planning?'':rmHolidayConsolidatedPeriodBadge(d?.sources)}
 if(!d){$('#'+(planning?'rmHolidayKpis':'rmHolidayConsolidatedKpis')).innerHTML='<div class="empty">Report non disponibile.</div>';return}
 const rgn=$('#rmHolidayReportRegion')?.value||'',stores=d.stores.filter(x=>!rgn||x.region===rgn),regions=d.regions.filter(x=>!rgn||x.region===rgn);
 const fmt=holidayHoursFmt,pct=v=>(Number(v)||0).toFixed(1)+'%',rate=(n,t)=>t>0?n/t*100:0;
 const sorted=rows=>rows.slice().sort((a,b)=>b.disposal_pct-a.disposal_pct||String(a.name||a.region).localeCompare(String(b.name||b.region),'it'));
 const ranks=(rows,byRegion)=>sorted(rows).map((x,i)=>'<div class="holiday-rank-row"><span class="holiday-rank-pos">'+(i+1)+'</span><span>'+esc(byRegion?x.region:x.name+' · '+x.dm_name)+'</span><div class="holiday-rank-track"><div class="holiday-rank-fill" style="width:'+Math.min(100,Math.max(0,Number(x.disposal_pct)||0))+'%;background:'+esc(regionColor(x.region))+'"></div></div><span class="holiday-rank-value">'+holidayConsolidatedFmtPct(x.disposal_pct)+'</span></div>').join('')||'<div class="empty">Nessun dato.</div>';
 const kpis=values=>values.map(([l,v])=>'<div class="card kpi-card"><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>').join('');
 const td=(v,etichetta)=>'<td'+(etichetta?' data-label="'+esc(etichetta)+'"':'')+'>'+esc(v)+'</td>';
 if(planning){
  const total=rmHolidaySum(stores,'total_hours'),used=rmHolidaySum(stores,'planned_hours');
  $('#rmHolidayKpis').innerHTML=kpis([['Dipendenti',rmHolidaySum(stores,'employees')],['Ore Totali AC+AP',fmt(total)],['Ore Programmate/Godute',fmt(used)],['Ore Residue',fmt(total-used)],['Smaltimento',pct(rate(used,total))]]);
  $('#rmHolidayStoreRanking').innerHTML=ranks(stores,false);$('#rmHolidayRegionRanking').innerHTML=ranks(regions,true);
  const months=rgn?Array.from({length:12},(_,i)=>({month:i+1,hours:Number(d.months_by_region[rgn]?.[String(i+1).padStart(2,'0')]||0)})):d.months;
  const max=Math.max(1,...months.map(m=>Number(m.hours)||0));
  $('#rmHolidayMonthlyChart').innerHTML='<div class="holiday-month-bars">'+months.map(x=>'<div class="holiday-month-col"><span class="holiday-month-value">'+fmt(x.hours)+'</span><div class="holiday-month-bar" style="height:'+(Number(x.hours)||0)/max*100+'%"></div><span class="holiday-month-label">'+MONTHS[x.month-1].slice(0,3)+'</span></div>').join('')+'</div>';
  $('#rmHolidayRegionTable').innerHTML='<table class="data-table mobile-cards"><thead><tr><th>Regione</th><th>Negozi</th><th>Dipendenti</th><th>Ore Totali</th><th>Prog./Godute</th><th>Residue</th><th>Smaltimento</th></tr></thead><tbody>'+sorted(regions).map(x=>'<tr><td class="mobile-title" data-label="Regione">'+esc(x.region)+'</td>'+td(x.stores,'Negozi')+td(x.employees,'Dipendenti')+td(fmt(x.total_hours),'Ore totali')+td(fmt(x.planned_hours),'Programmate/Godute')+td(fmt(x.residual_hours),'Residue')+td(pct(x.disposal_pct),'Smaltimento')+'</tr>').join('')+'</tbody></table>';
  $('#rmHolidayStores').innerHTML='<table class="data-table mobile-cards"><thead><tr><th>DM</th><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dipendenti</th><th>Ore Totali AC+AP</th><th>Programmate/Godute</th><th>Residue</th><th>Smaltimento</th></tr></thead><tbody>'+sorted(stores).map(x=>'<tr>'+td(x.dm_name,'DM')+td(x.region,'Regione')+td(x.code||'—','Codice')+'<td class="mobile-title" data-label="Negozio">'+esc(x.name)+'</td>'+td(x.employees,'Dipendenti')+td(fmt(x.total_hours),'Ore totali AC+AP')+td(fmt(x.planned_hours),'Programmate/Godute')+td(fmt(x.total_hours-x.planned_hours),'Residue')+td(pct(x.disposal_pct),'Smaltimento')+'</tr>').join('')+'</tbody></table>';
 }else{
  const used=rmHolidaySum(stores,'used_hours'),ac=rmHolidaySum(stores,'residual_ac_hours'),ap=rmHolidaySum(stores,'residual_ap_hours'),ent=rmHolidaySum(stores,'entitlement_year_end');
  /* Lo smaltimento mostrato dal profilo DM e' ricalcolato sul residuo: il valore
     aggregato dal backend segue ancora la formula precedente. Qui si ricalcola una
     volta sola, cosi classifica, ordinamento e tabella non possono discordare. */
  const withPct=x=>Object.assign({},x,{disposal_pct:holidayConsolidatedDisposal(x.entitlement_year_end,x.residual_ac_hours,x.residual_ap_hours)}),cStores=stores.map(withPct),cRegions=regions.map(withPct);
  const years=d.sources.map(x=>Number(x.meta?.year)),uniformYear=years.length&&years.every(y=>Number.isInteger(y)&&y>=2000&&y===years[0])?years[0]:null;
  const consolidatedValues=[['Dipendenti',rmHolidaySum(stores,'employees')],['Goduto',holidayConsolidatedHoursFmt(used)],['Da smaltire AC',holidayConsolidatedHoursFmt(ac)],['Residuo AP',holidayConsolidatedHoursFmt(ap)],['Da smaltire AC+AP',holidayConsolidatedHoursFmt(ac+ap)],['Smaltimento 31/12',holidayConsolidatedFmtPct(holidayConsolidatedDisposal(ent,ac,ap))]];
  $('#rmHolidayConsolidatedKpis').innerHTML=consolidatedValues.map(([l,v])=>'<div class="card kpi-card '+(l==='Smaltimento 31/12'&&uniformYear?'consolidated-disposal-kpi '+rmDisposalColor(holidayConsolidatedDisposal(ent,ac,ap)??0,uniformYear):'consolidated-regular-kpi')+'"><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>').join('');
  const legend=$('#rmHolidayConsolidatedLegend');if(legend)legend.textContent=uniformYear?'Avanzamento anno '+rmConsolidatedPace(uniformYear).toFixed(1)+'% · Verde: in linea (entro 3 pp) · Giallo: ritardo fino a 12 pp · Rosso: ritardo maggiore.':'Semaforo per negozio riferito all’anno dei rispettivi file. Totale senza semaforo se gli anni differiscono.';
  $('#rmHolidayConsolidatedStoreRanking').innerHTML=ranks(cStores,false);$('#rmHolidayConsolidatedRegionRanking').innerHTML=ranks(cRegions,true);
  $('#rmHolidayConsolidatedReportMeta').innerHTML='<div class="consolidated-meta">'+d.sources.map(x=>'<span><strong>'+esc(x.dm)+':</strong> '+(x.meta?esc(holidayConsolidatedPeriodName(x.meta)||'Periodo non disponibile'):'Nessun consolidato')+'</span>').join('')+'</div>';
  $('#rmHolidayConsolidatedStores').innerHTML='<table class="data-table mobile-cards"><thead><tr><th>DM</th><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dip.</th><th>Goduto</th><th>Da smaltire AC</th><th>Residuo AP</th><th>Da smaltire AC+AP</th><th>Smaltimento</th></tr></thead><tbody>'+sorted(cStores).map(x=>'<tr>'+td(x.dm_name,'DM')+td(x.region,'Regione')+td(x.code||'—','Codice')+'<td class="mobile-title" data-label="Negozio">'+esc(x.name)+'</td>'+td(x.employees,'Dipendenti')+td(holidayConsolidatedHoursFmt(x.used_hours),'Goduto')+('<td data-label="Da smaltire AC" class="'+(x.residual_ac_hours<0?'metric-negative':'')+'">'+holidayConsolidatedHoursFmt(x.residual_ac_hours)+'</td>')+('<td data-label="Residuo AP" class="'+(x.residual_ap_hours<0?'metric-negative':'')+'">'+holidayConsolidatedHoursFmt(x.residual_ap_hours)+'</td>')+('<td data-label="Da smaltire AC+AP" class="'+(x.remaining_total_hours<0?'metric-negative':'')+'">'+holidayConsolidatedHoursFmt(x.remaining_total_hours)+'</td>')+('<td data-label="Smaltimento 31/12"><span class="store-disposal-badge '+rmDisposalColor(x.disposal_pct??0,x.consolidated_year)+'">'+holidayConsolidatedFmtPct(x.disposal_pct)+'</span></td>')+'</tr>').join('')+'</tbody></table>';
 }
}
async function loadRMHolidayPlanning(force=false){const storeId=$('#rmHolidayStore')?.value;if(!storeId||!rmSelectedDmId){$('#rmHolidayPlanningDetail').innerHTML='<div class="empty">Seleziona un negozio.</div>';return}const year=Number($('#rmHolidayYear')?.value)||new Date().getFullYear();try{rmHolidayPlanningCache=await window.agendaCloudApi.request('getRMHolidayPlanning',{target_dm_id:rmSelectedDmId,store_id:storeId,year,__force:force});renderRMHolidayPlanning()}catch(err){toast(err.message||'Impossibile caricare il planning',true)}}
function renderRMHolidays(){const p=rmHolidayReportCache||{},c=rmHolidayConsolidatedReportCache||{},detail=rmHolidayConsolidatedCache||{},pk=p.kpis||{},ck=c.kpis||{};$('#rmHolidayKpis').innerHTML=[['Negozi',pk.stores||0],['Dipendenti',pk.employees||0],['Ore totali',rmHours(pk.total_hours)],['Programmate',rmHours(pk.planned_hours)],['Residue',rmHours(pk.residual_hours)]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');$('#rmHolidayStores').innerHTML=(p.stores||[]).length?`<table class="data-table"><thead><tr><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dip.</th><th>Totale h</th><th>Programmate</th><th>Residue</th><th>Smaltimento</th></tr></thead><tbody>${p.stores.map(x=>`<tr><td>${esc(x.region)}</td><td>${esc(x.code||'—')}</td><td>${esc(x.name)}</td><td>${x.employees||0}</td><td>${rmHours(x.total_hours)}</td><td>${rmHours(x.planned_hours)}</td><td>${rmHours(x.residual_hours)}</td><td>${rmPct(x.disposal_pct)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun dato planning.</div>';$('#rmHolidayConsolidatedKpis').innerHTML=[['Dipendenti',ck.employees||0],['Goduto',rmHours(ck.used_hours)],['Residuo AC',rmHours(ck.residual_ac_hours)],['Residuo AP',rmHours(ck.residual_ap_hours)],['Smaltimento',rmPct(ck.disposal_pct)]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join('');$('#rmHolidayConsolidatedStores').innerHTML=(c.stores||[]).length?`<table class="data-table"><thead><tr><th>Regione</th><th>Codice</th><th>Negozio</th><th>Dip.</th><th>Goduto</th><th>Residuo</th><th>Smaltimento</th></tr></thead><tbody>${c.stores.map(x=>`<tr><td>${esc(x.region)}</td><td>${esc(x.code||'—')}</td><td>${esc(x.name)}</td><td>${x.employees||0}</td><td>${rmHours(x.used_hours)}</td><td>${rmHours(x.remaining_total_hours)}</td><td>${rmPct(x.disposal_pct)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun consolidato.</div>';$('#rmHolidayEmployees').innerHTML=(detail.employees||[]).length?`<table class="data-table"><thead><tr><th>Negozio</th><th>Dipendente</th><th>Ruolo</th><th>Goduto</th><th>Residuo AC</th><th>Residuo AP</th><th>Smaltimento</th></tr></thead><tbody>${detail.employees.map(x=>`<tr><td>${esc(x.source_store_name||'—')}</td><td>${esc(x.employee_name)}</td><td>${esc(x.employee_role||'—')}</td><td>${rmHours(x.total_used)}</td><td>${rmHours(x.residual_ac_year_end)}</td><td>${rmHours(x.residual_ap)}</td><td>${rmPct(x.calculated_disposal_pct||x.disposal_pct)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun dipendente consolidato.</div>'}
function renderRMHolidayPlanning(){const d=rmHolidayPlanningCache||{},plan=d.plan||[],byEmp={};plan.forEach(x=>{const k=String(x.employee_id),a=byEmp[k]||(byEmp[k]={hours:0,rests:0});if(String(x.hours).toUpperCase()==='R')a.rests++;else a.hours+=Number(x.hours)||0});$('#rmHolidayPlanningDetail').innerHTML=(d.employees||[]).length?`<table class="data-table"><thead><tr><th>Dipendente</th><th>Residuo AP</th><th>Proiezione AC</th><th>Ore pianificate</th><th>Riposi</th><th>Residuo stimato</th></tr></thead><tbody>${d.employees.map(e=>{const a=byEmp[String(e.employee_id)]||{hours:0,rests:0},tot=(Number(e.residual_ap_hours)||0)+(Number(e.projected_ac_hours)||0);return `<tr><td>${esc(e.employee_name)}</td><td>${rmHours(e.residual_ap_hours)}</td><td>${rmHours(e.projected_ac_hours)}</td><td>${rmHours(a.hours)}</td><td>${a.rests}</td><td>${rmHours(tot-a.hours)}</td></tr>`}).join('')}</tbody></table>`:'<div class="empty">Nessun dipendente nel planning.</div>'}

let rmOvertimeRequest=0,rmOvertimeCombined=null;
function rmOvertimeCombine(results){
 const num=k=>results.reduce((v,x)=>v+(Number(x.data.kpis?.[k])||0),0);
 const monthMap=new Map(),employees=[],stores=[],sources=[],personnelScopes=[],availableSick=new Set(),availableInjury=new Set();
 for(const {dm,data} of results){
  const dmName=String(dm.display_name||dm.username||''),dmId=String(dm.dm_id);
  if(data.meta)sources.push({dm:dmName,...data.meta});personnelScopes.push(data.personnel_hours||null);
  for(const r of data.stores||[])stores.push({...r,dm_id:dmId,dm_name:dmName});
  for(const r of data.employees||[])employees.push({...r,dm_id:dmId,dm_name:dmName});
  for(const m of data.months||[]){
   const key=String(m.year)+'-'+String(m.month).padStart(2,'0'),row=monthMap.get(key)||{key,year:Number(m.year),month:Number(m.month),overtime_hours:0,sickness_hours:0,injury_hours:0,employees_count:0,stores_count:0,has_sickness_source:false,has_injury_source:false};
   for(const field of ['overtime_hours','sickness_hours','injury_hours','employees_count','stores_count'])row[field]+=(Number(m[field])||0);
   row.has_sickness_source ||= !!m.has_sickness_source;row.has_injury_source ||= !!m.has_injury_source;
   if(m.has_sickness_source)availableSick.add(key);if(m.has_injury_source)availableInjury.add(key);monthMap.set(key,row)
  }
 }
 const months=[...monthMap.values()].sort((a,b)=>a.key.localeCompare(b.key));
 const first=personnelScopes[0],comparable=personnelScopes.length>0&&personnelScopes.every(p=>p?.available&&p.coverage_complete&&Number(p.work_hours)>0&&Number.isFinite(Number(p.overtime_hours))&&Number(p.year)===Number(first?.year)&&Number(p.through_month)===Number(first?.through_month)&&Number(p.budget_pct)===Number(first?.budget_pct));
 const personnelHours=comparable?{available:true,coverage_complete:true,work_hours:personnelScopes.reduce((a,p)=>a+Number(p.work_hours),0),overtime_hours:personnelScopes.reduce((a,p)=>a+Number(p.overtime_hours),0),year:first.year,through_month:first.through_month,budget_pct:first.budget_pct}:{available:false,coverage_complete:false};
 return {months,stores,employees,sources,personnel_hours:personnelHours,kpis:{overtime_hours:num('overtime_hours'),sickness_hours:num('sickness_hours'),injury_hours:num('injury_hours'),employees:employees.length,stores:stores.length,months:months.length},coverage:{month_count:months.length,sickness_months:availableSick.size,injury_months:availableInjury.size,sickness_complete:months.length>0&&results.every(x=>x.data.coverage?.sickness_complete),injury_complete:months.length>0&&results.every(x=>x.data.coverage?.injury_complete)}};
}
async function loadRMOvertime(force=false){
 if(!isRetailManager())return;
 const seq=++rmOvertimeRequest,selected=String($('#rmOvertimeDm')?.value||''),dms=rmDirectoryDms().filter(x=>!selected||String(x.dm_id)===selected);
 $('#reloadRMOvertimeBtn').disabled=true;
 try{
  const results=await rmPerDm('getRMOvertime',dms,{store_id:''},force);
  if(seq!==rmOvertimeRequest)return;
  rmOvertimeCombined=rmOvertimeCombine(results);renderRMOvertime();
 }catch(err){if(seq===rmOvertimeRequest){rmOvertimeCombined=null;renderRMOvertime();toast(err.message||'Impossibile caricare Check Straordinari RM',true)}}
 finally{if(seq===rmOvertimeRequest)$('#reloadRMOvertimeBtn').disabled=false}
}
function renderRMOvertime(){
 const d=rmOvertimeCombined,k=d?.kpis||{},cov=d?.coverage||{},fmt=rmHours,period=$('#rmOvertimePeriod');
 if(period)period.innerHTML=overtimePeriodBadge(d?.months);
 if(!d){for(const id of ['rmOvertimeKpis','rmOvertimeMonthlyChart','rmOvertimeTotalChart','rmOvertimeMonths','rmOvertimeStores','rmOvertimeEmployees'])$('#'+id).innerHTML='<div class="empty">Dati non disponibili.</div>';renderRMOvertimeBudget();$('#rmOvertimeMeta').innerHTML='';$('#rmOvertimeCoverageNote').classList.add('hidden');return}
 const scoped=$('#rmOvertimeDm')?.value?'singolo DM':'CATENA · tutti i DM';
 const latest=d.sources.slice().sort((a,b)=>String(b.imported_at).localeCompare(String(a.imported_at)))[0];
 $('#rmOvertimeMeta').innerHTML='<span><strong>Perimetro:</strong> '+esc(scoped)+'</span><span><strong>Ultimo import:</strong> '+esc(latest?new Date(latest.imported_at).toLocaleString('it-IT'):'N/D')+'</span>';
 const incompleteS=!cov.sickness_complete,incompleteI=!cov.injury_complete;
 const covNote=$('#rmOvertimeCoverageNote');covNote.classList.toggle('hidden',!incompleteS&&!incompleteI);covNote.classList.toggle('warn',incompleteS||incompleteI);
 covNote.textContent=[incompleteS?'Malattia: copertura dati non completa':'',incompleteI?'Infortunio: copertura dati non completa':''].filter(Boolean).join(' · ')+(incompleteS||incompleteI?' · N/D non equivale a zero.':'');
 const hasS=d.months.some(x=>x.has_sickness_source),hasI=d.months.some(x=>x.has_injury_source);
 const sick=hasS?fmt(k.sickness_hours)+' h'+(incompleteS?'*':''):'N/D',injury=hasI?fmt(k.injury_hours)+' h'+(incompleteI?'*':''):'N/D';
 renderRMOvertimeBudget();$('#rmOvertimeKpis').innerHTML=[['Straordinario',fmt(k.overtime_hours)+' h'],['Malattia',sick],['Infortunio',injury],['Mesi',k.months],['Negozi',k.stores],['Dipendenti',k.employees]].map(([label,value])=>'<div class="card kpi-card"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('');
 const monthValue=(m,kind)=>kind==='ot'?fmt(m.overtime_hours)+' h':m[kind==='sick'?'has_sickness_source':'has_injury_source']?fmt(m[kind==='sick'?'sickness_hours':'injury_hours'])+' h':'N/D';
 const monthly=d.months,max=Math.max(1,...monthly.flatMap(m=>[m.overtime_hours,m.has_sickness_source?m.sickness_hours:0,m.has_injury_source?m.injury_hours:0]).map(Number));
 $('#rmOvertimeMonthlyChart').innerHTML=monthly.length?'<div class="overtime-month-chart">'+monthly.map(m=>'<div class="overtime-month-group"><div class="overtime-bars">'+[['ot','overtime_hours'],['sick','sickness_hours'],['injury','injury_hours']].map(([kind,key])=>'<div class="overtime-bar '+kind+((kind==='sick'&&!m.has_sickness_source||kind==='injury'&&!m.has_injury_source)?' na':'')+'" style="height:'+Math.max(2,Math.round((Number(m[key])||0)/max*140))+'px" title="'+esc(monthValue(m,kind))+'"></div>').join('')+'</div><div class="overtime-month-label">'+esc(overtimeMonthLabel(m.year,m.month))+'</div></div>').join('')+'</div>':'<div class="empty">Nessun mese disponibile.</div>';
 const totalMax=Math.max(1,k.overtime_hours||0,hasS?k.sickness_hours:0,hasI?k.injury_hours:0);
 $('#rmOvertimeTotalChart').innerHTML='<div class="overtime-total-chart">'+[['Straordinario','ot',k.overtime_hours,true],['Malattia','sick',k.sickness_hours,hasS],['Infortunio','injury',k.injury_hours,hasI]].map(([label,cls,val,ok])=>'<div class="overtime-total-row"><span>'+label+'</span><div class="overtime-total-track '+(ok?'':'na')+'">'+(ok?'<div class="overtime-total-fill '+cls+'" style="width:'+Math.min(100,(Number(val)||0)/totalMax*100)+'%"></div>':'N/D')+'</div><strong>'+(ok?fmt(val)+' h':'N/D')+'</strong></div>').join('')+'</div>';
 const td=(x,etichetta)=>'<td'+(etichetta?' data-label="'+esc(etichetta)+'"':'')+'>'+esc(x)+'</td>';
 $('#rmOvertimeMonths').innerHTML='<table class="data-table mobile-cards"><thead><tr><th>Periodo</th><th>Dip.</th><th>Negozi</th><th>Straordinario</th><th>Malattia</th><th>Infortunio</th></tr></thead><tbody>'+monthly.map(m=>'<tr><td class="mobile-title" data-label="Periodo">'+esc(overtimeMonthLabel(m.year,m.month))+'</td>'+td(m.employees_count,'Dipendenti')+td(m.stores_count,'Negozi')+td(monthValue(m,'ot'),'Straordinario')+td(monthValue(m,'sick'),'Malattia')+td(monthValue(m,'injury'),'Infortunio')+'</tr>').join('')+'</tbody></table>';
 $('#rmOvertimeStores').innerHTML=overtimeStoresTableMarkup(d.stores,d.coverage,{dmColumn:true});
 $('#rmOvertimeEmployees').innerHTML=overtimeEmployeesTableMarkup(d.employees,d.coverage,{dmColumn:true});
}
/* Il filtro apre su TUTTI I DM: i piani si raccolgono da ogni DM del perimetro,
   a gruppi di quattro, come gia' fanno Report Ferie e Check Straordinari. */
function rmActionCombine(results){ const plans=[],stores=[]; let objectives=0,achieved=0,inProgress=0,notAchieved=0,planCount=0; for(const {dm,report,list} of results){ const dmName=String(dm.display_name||dm.username||''),dmId=String(dm.dm_id),map=new Map((dm.stores||[]).map(st=>[String(st.store_id),st])); for(const pl of (list?.plans||[]))plans.push({...pl,dm_id:dmId,dm_name:dmName,rm_store_label:(m=>m?[m.store_code,m.name].filter(Boolean).join(' · '):'')(map.get(String(pl.store_id)))}); for(const st of (report?.stores||[]))stores.push({...st,dm_id:dmId,dm_name:dmName}); const k=report?.kpis||{}; planCount+=Number(k.plans)||0; objectives+=Number(k.objectives)||0; achieved+=Number(k.achieved)||0; inProgress+=Number(k.in_progress)||0; notAchieved+=Number(k.not_achieved)||0; } return {plans,stores,kpis:{plans:planCount,objectives,achieved,in_progress:inProgress,not_achieved:notAchieved,achievement_pct:objectives>0?achieved/objectives*100:0}}; }
let rmActionRequest=0;
async function loadRMActionPlans(force=false){ if(!isRetailManager())return; const seq=++rmActionRequest,selected=String($('#rmActionDm')?.value||''),dms=rmDirectoryDms().filter(x=>!selected||String(x.dm_id)===selected); const year=$('#rmActionYear')?.value||'',fraction=String($('#rmActionFraction')?.value||'').trim().toUpperCase(); if(!dms.length){rmActionReportCache=rmActionPlansCache=null;renderRMActionPlans();return} try{ const [reports,lists]=await Promise.all([rmPerDm('getRMActionPlanReport',dms,{year,fraction,region:'',store_id:''},force),rmPerDm('getRMActionPlans',dms,{},force)]); if(seq!==rmActionRequest)return; const results=dms.map((dm,i)=>({dm,report:reports[i].data,list:lists[i].data})); const combined=rmActionCombine(results); rmActionReportCache={kpis:combined.kpis,stores:combined.stores}; rmActionPlansCache={plans:combined.plans}; refreshActionPlanPeriodChoices('rmActionPeriodChoices',combined.plans); renderRMActionPlans() }catch(err){ if(seq!==rmActionRequest)return; toast(err.message||'Impossibile caricare gli Action Plan',true) } }
function renderRMActionPlans(){ const r=rmActionReportCache||{},k=r.kpis||{},year=String($('#rmActionYear')?.value||''),fraction=String($('#rmActionFraction')?.value||'').trim().toUpperCase(); $('#rmActionKpis').innerHTML=[['Action Plan',k.plans||0],['OBJ',k.objectives||0],['Raggiunti',k.achieved||0],['In corso',k.in_progress||0],['Raggiungimento',rmPct(k.achievement_pct)]].map(([l,v])=>`<div class="card kpi-card"><span>${l}</span><strong>${v}</strong></div>`).join(''); $('#rmActionStores').innerHTML=(r.stores||[]).length?`<table class="data-table"><thead><tr><th>DM</th><th>Regione</th><th>Codice</th><th>Negozio</th><th>Piani</th><th>OBJ</th><th>Raggiunti</th><th>In corso</th><th>Raggiungimento</th></tr></thead><tbody>${r.stores.map(x=>`<tr><td>${esc(x.dm_name||'—')}</td><td>${esc(x.region)}</td><td>${esc(x.code||'—')}</td><td>${esc(x.name)}</td><td>${x.plan_count||0}</td><td>${x.objectives||0}</td><td>${x.achieved||0}</td><td>${x.in_progress||0}</td><td>${rmPct(x.achievement_pct)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nessun Action Plan.</div>'; const plans=(rmActionPlansCache?.plans||[]).filter(p=>(!year||String(p.period_year)===year)&&(!fraction||String(p.period_fraction)===fraction)).sort((a,b)=>String(b.plan_date||'').localeCompare(String(a.plan_date||''))||String(b.updated_at||'').localeCompare(String(a.updated_at||''))); $('#rmActionPlans').innerHTML=plans.length?actionPlanTableMarkup(plans,{storeColumn:true,canOpen:false,storeLabel:(id,p)=>[p&&p.rm_store_label||'Negozio',p&&p.dm_name].filter(Boolean).join(' · ')}):'<div class="empty">Nessun Action Plan disponibile per i filtri selezionati.</div>'; $('#rmActionPlans')?.querySelectorAll?.('[data-action-plan-esito]')?.forEach(b=>b.onclick=()=>apOpenClosePage(plans.find(x=>String(x.plan_id)===String(b.dataset.actionPlanEsito)),{readOnly:true})) }


const PAGE_NAV_GROUP={calendar:'agenda',agenda:'agenda',dmoverview:'agenda',report:'agenda',stores:'settings',users:'settings',audit:'settings',storemenu:'settings',parameters:'settings',links:'settings',holidays:'store-holidays',holidayperiods:'store-holidays',holidayconsolidated:'store-holidays',holidayreport:'store-holidays',overtimecheck:'store-overtime',actionplans:'action-plans',actionplanreport:'action-plans',briefing:'briefing',rmcalendar:'rm-calendar',rmholidays:'rm-supervision',rmovertime:'rm-supervision',rmactionplans:'rm-supervision'};
function setNavGroupOpen(name,open){const section=$(`.nav-section[data-nav-section="${name}"]`);if(!section||section.dataset.empty==='true')return;if(open)document.querySelectorAll('#sidebar .nav-section.open').forEach(other=>{if(other===section)return;other.classList.remove('open');const prev=other.querySelector('[data-nav-group]');if(prev)prev.setAttribute('aria-expanded','false')});section.classList.toggle('open',!!open);const button=section.querySelector('[data-nav-group]');if(button)button.setAttribute('aria-expanded',String(!!open))}
function toggleNavGroup(name){const section=$(`.nav-section[data-nav-section="${name}"]`);if(!section||section.dataset.empty==='true')return;setNavGroupOpen(name,!section.classList.contains('open'))}
function syncNavGroupForPage(page){const group=page==='links'&&isRetailManager()?'rm-settings':PAGE_NAV_GROUP[page];$$('.nav-section').forEach(section=>section.classList.toggle('active',section.dataset.navSection===group));if(group)setNavGroupOpen(group,true)}
function switchPage(page){if(isRetailManager()&&!['rmcalendar','dmholidays','rmholidays','rmovertime','rmactionplans','storemenu','links'].includes(page))return;if(page==='links'&&!canManageLinks())return;if(page!=='links'&&linksDirty&&$('#page-links')?.classList.contains('active')){if(!confirm('Ci sono link non salvati. Uscire senza salvare?'))return;linksDirty=false}if(!profileMenuAllowed(page)&&page!=='storemenu')return;if(currentUser.role==='STORE'&&!storePageEnabled(page))return;if((page==='storemenu'||page==='parameters')&&!isSuperAdmin())return;if(page==='holidayperiods'&&!canEditHolidayPeriods())return;const target=$(`#page-${page}`);if(!target)return;if(page!=='holidays'&&holidayPlanQueue.size)flushHolidayPlanQueue();$$('.page').forEach(x=>x.classList.remove('active'));target.classList.add('active');updateTopActions(page);$$('.nav-btn[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page));syncNavGroupForPage(page);const titles={calendar:['AGENDA DM','Calendario'],agenda:['AGENDA DM','Agenda'],report:['AGENDA DM','Report Agenda'],dmoverview:['AGENDA DM','Overview DM'],stores:['IMPOSTAZIONI','Negozi'],users:['IMPOSTAZIONI','Account'],audit:['IMPOSTAZIONI','Audit & Export'],storemenu:['IMPOSTAZIONI','Gestione Profili'],parameters:['IMPOSTAZIONI','Parametri'],links:['IMPOSTAZIONI','Gestione Link'],holidays:['FERIE NEGOZI','Planning Ferie'],holidayperiods:['FERIE NEGOZI','PERIODI FERIE'],holidayconsolidated:['FERIE NEGOZI','Ferie Consolidate'],holidayreport:['FERIE NEGOZI','Report Ferie'],overtimecheck:['STRAORDINARI NEGOZI','Check Straordinari Negozi'],actionplans:['ACTION PLAN','Action Plan'],actionplanreport:['ACTION PLAN','Report Action Plan'],briefing:['BRIEFING','Briefing'],rmcalendar:['RETAIL MANAGER','Overview DM'],dmholidays:[isRetailManager()?'RETAIL MANAGER':'AGENDA DM','Ferie DM'],rmholidays:['SUPERVISIONE','Report Ferie'],rmovertime:['SUPERVISIONE','Check Straordinari'],rmactionplans:['SUPERVISIONE','Action Plan']};$('#pageEyebrow').textContent=titles[page][0];$('#pageTitle').textContent=titles[page][1];$('#sidebar').classList.remove('open');if(page==='calendar')void openCalendarOnCurrentWeek();if(page==='agenda')loadAgendaDm();if(page==='report')loadReport();if(page==='stores')renderStoresRegions();if(page==='users'){renderUsers();ensureAdminUsers(false)}if(page==='holidays'){initHolidayControls();if(currentUser?.role==='ADMIN'&&$('#holidayStore'))$('#holidayStore').value='__ALL__';loadHolidayPlanning()}if(page==='holidayconsolidated'){initHolidayControls();loadHolidayConsolidated()}if(page==='holidayperiods')loadHolidayPeriodsEditor();if(page==='links')loadLinksPage();if(page==='holidayreport'){initHolidayControls();loadHolidayReport()}if(page==='overtimecheck'){initOvertimeControls();loadOvertimeCheck()}if(page==='actionplans'){initActionPlanControls();loadActionPlans()}if(page==='actionplanreport'){initActionPlanControls();loadActionPlanReport()}if(page==='briefing'&&typeof loadBriefings==='function'){initBriefingControls();loadBriefings()}if(page==='storemenu')renderStoreMenuSettings();if(page==='parameters')loadAppParameters();if(page==='rmcalendar'||page==='dmoverview')loadRMCalendar();if(page==='dmholidays')loadDmHolidays(false);if(page==='rmholidays')loadRMHolidays();if(page==='rmovertime')loadRMOvertime();if(page==='rmactionplans')loadRMActionPlans();if(page==='audit'){renderAudit();window.agendaCloudApi.request('getAuditBundle',{audit_limit:500,export_limit:500}).then(bundle=>{const auditRows=bundle?.audit||[],exportRows=bundle?.exports||[];app.audit=auditRows.map(a=>({id:a.audit_id,created_at:a.created_at,username:a.actor_user_id||'',store_id:a.store_id||null,action:a.action,entity_type:a.entity_type,entity_id:a.entity_id,event_type:a.event_type}));app.exports=normalizeExportLog(exportRows);renderAudit()}).catch(err=>toast(err.message,true))}}
/* Filtri richiudibili sul telefono. Sotto i 720px le toolbar riempiono la prima
   schermata prima di qualunque dato: il pulsante le chiude lasciando in vista un
   riepilogo delle scelte. Non sposta nulla nel DOM, quindi su desktop la toolbar
   resta esattamente quella di prima; i pulsanti di azione restano sempre visibili. */
const MOBILE_FILTER_BARS='.toolbar,.holiday-toolbar,.action-plan-toolbar,.overtime-toolbar,.rm-toolbar,.holiday-period-toolbar';
function mobileFilterSummary(bar){ const scelte=[...bar.querySelectorAll('select')].map(s=>s.selectedOptions&&s.selectedOptions[0]?s.selectedOptions[0].textContent.trim():'').filter(Boolean); const el=bar.querySelector('.mff-summary'); if(el)el.textContent=scelte.slice(0,3).join(' \u00b7 ')||'Nessun filtro'; }
function setupMobileFilters(root){ (root||document).querySelectorAll(MOBILE_FILTER_BARS).forEach(bar=>{ if(bar.dataset.mobileFilters)return; if(!bar.querySelector('label'))return; bar.dataset.mobileFilters='1'; bar.classList.add('mobile-filters');
  const btn=document.createElement('button'); btn.type='button'; btn.className='mobile-filters-toggle'; btn.setAttribute('aria-expanded','false');
  btn.innerHTML='<span class="mff-label">Filtri</span><span class="mff-summary"></span><span class="mff-chevron" aria-hidden="true">\u2304</span>';
  btn.addEventListener('click',()=>{ const aperto=bar.classList.toggle('open'); btn.setAttribute('aria-expanded',aperto?'true':'false'); mobileFilterSummary(bar) });
  bar.addEventListener('change',()=>mobileFilterSummary(bar));
  bar.insertBefore(btn,bar.firstChild); mobileFilterSummary(bar) }) }
window.setupMobileFilters=setupMobileFilters;
function wire(){
 setupMobileFilters();
 /* Sul telefono il DM vede l'elenco per giorno; il pulsante riporta alla griglia
    per chi la vuole, senza toglierla. */
 if($('#phoneViewToggle'))$('#phoneViewToggle').onclick=()=>{const griglia=document.body.classList.toggle('phone-grid');$('#phoneViewToggle').textContent=griglia?'Vedi l\u2019elenco':'Vedi la griglia';if(griglia)requestAnimationFrame(()=>{calendarInitialTodayFocusPending=true;focusCurrentCalendarWeek(false)})};
 wireHolidayPeriodsEditor();
 wireLinksPage();
 wireHoverTooltip();
 wireActionPlanPdfDownload();
 if($('#reloadHolidayPlanningAudit'))$('#reloadHolidayPlanningAudit').onclick=()=>loadHolidayPlanningAudit(true,true);
 if($('#loadMoreHolidayPlanningAudit'))$('#loadMoreHolidayPlanningAudit').onclick=holidayPlanningAuditShowMore;
 if($('#holidayPlanningAuditClearFilters'))$('#holidayPlanningAuditClearFilters').onclick=holidayPlanningAuditResetFilters;
 for(const [id,type,event] of [['Employee','employee','input'],['Date','date','change'],['Week','week','change'],['Month','month','change'],['Field','field','change']]){const element=$('#holidayPlanningAuditFilter'+id);if(element)element.addEventListener(event,()=>holidayPlanningAuditFilterChanged(type,element.value));}
 if($('#newActionPlanDmBtn'))$('#newActionPlanDmBtn').onclick=()=>openActionPlanEditor();
 if($('#reloadAgendaDmBtn'))$('#reloadAgendaDmBtn').onclick=()=>loadAgendaDm(true);if($('#saveStoreMenuBtn'))$('#saveStoreMenuBtn').onclick=saveStoreMenuSettings;if($('#appParametersForm'))$('#appParametersForm').onsubmit=saveAppParameters;if($('#rmAdminProfileBtn'))$('#rmAdminProfileBtn').onclick=toggleRMAdminMode;
 /* I comandi esistono in entrambe le pagine: si collegano una volta sola per id. */
 Object.values(RM_CAL_IDS).forEach(ids=>{
  const el=k=>$('#'+ids[k]);
  if(el('fit'))el('fit').onclick=toggleRMCalendarFit;
  if(el('prev'))el('prev').onclick=()=>shiftRMCalendar(-1);
  if(el('next'))el('next').onclick=()=>shiftRMCalendar(1);
  if(el('today'))el('today').onclick=()=>{rmCalendarAnchorDate=isoDate(new Date());syncRMCalendarControls();loadRMCalendar(true)};
  if(el('reload'))el('reload').onclick=()=>loadRMCalendar(true);
  if(el('view'))el('view').onchange=e=>{rmCalendarView=e.target.value;loadRMCalendar()};
  if(el('date'))el('date').onchange=e=>{rmCalendarAnchorDate=e.target.value;loadRMCalendar()};
  if(el('dm'))el('dm').onchange=e=>{rmCalendarDmId=e.target.value;renderRMCalendar()};
 });if($('#reloadRMHolidayBtn'))$('#reloadRMHolidayBtn').onclick=()=>loadRMHolidays(true);if($('#rmHolidayYear'))$('#rmHolidayYear').onchange=()=>loadRMHolidays();if($('#rmHolidayDm'))$('#rmHolidayDm').onchange=()=>loadRMHolidays();if($('#rmHolidayReportType'))$('#rmHolidayReportType').onchange=()=>loadRMHolidays();if($('#rmHolidayReportRegion'))$('#rmHolidayReportRegion').onchange=()=>renderRMHolidayReport();if($('#reloadRMOvertimeBtn'))$('#reloadRMOvertimeBtn').onclick=()=>loadRMOvertime(true);if($('#rmOvertimeDm'))$('#rmOvertimeDm').onchange=()=>loadRMOvertime();if($('#reloadRMActionBtn'))$('#reloadRMActionBtn').onclick=()=>loadRMActionPlans(true);if($('#rmActionYear'))$('#rmActionYear').onchange=()=>loadRMActionPlans();if($('#rmActionFraction'))$('#rmActionFraction').onchange=()=>loadRMActionPlans();$$('.rm-supervision-dm').forEach(sel=>sel.onchange=e=>setRMDmScope(e.target.value,true));
 if(!window.__agendaCalendarResizeBound){window.__agendaCalendarResizeBound=true;window.addEventListener('resize',()=>{requestAnimationFrame(applyCalendarZoom);if(rmCalendarFitActive)requestAnimationFrame(applyRMCalendarFit)})}
 $('#loginForm').onsubmit=login;$('#logoutBtn').onclick=logout;$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');$('#mobileNavBackdrop').onclick=()=>$('#sidebar').classList.remove('open');$$('[data-nav-group]').forEach(b=>b.onclick=()=>toggleNavGroup(b.dataset.navGroup));$$('[data-external-url]').forEach(b=>{try{const site=new URL(b.dataset.externalUrl,location.href),own=linkFaviconOverride(b.dataset.externalUrl);const img=document.createElement('img');img.src=own||site.origin+'/favicon.ico';img.className='nav-launch-favicon';img.alt='';img.setAttribute('aria-hidden','true');img.onerror=()=>{if(!img.dataset.faviconFallback){img.dataset.faviconFallback='1';img.src='https://www.google.com/s2/favicons?domain='+encodeURIComponent(site.hostname)+'&sz=32'}else img.hidden=true};b.prepend(img)}catch(_){}});$$('[data-external-url]').forEach(b=>b.onclick=()=>{if(b.hasAttribute('data-dm-dashboard'))updateDmDashboardLink();if(b.dataset.profileLink)applyAccountLinkTo(b);const w=window.open(b.dataset.externalUrl,'_blank');if(w)w.opener=null;else toast('Il browser ha bloccato l’apertura della nuova scheda.',true)});$$('[data-page]').forEach(b=>b.onclick=()=>switchPage(b.dataset.page));$('#todayBtn').onclick=goToToday;$('#storeVisitVisibilityBtn').onclick=toggleStoreVisitVisibility;$('#calendarZoom').oninput=e=>setCalendarZoom(e.target.value);$('#fitCalendarBtn').onclick=()=>fitCalendarVisual();$('#calendarLockBtn').onclick=()=>{if(agendaBootStale&&calendarLocked){toast('Sto aggiornando i dati dall’ultimo accesso: tra un istante potrai modificare.');return}calendarLocked=!calendarLocked;updateCalendarLockUI();toast(calendarLocked?'Calendario bloccato: sola consultazione':'Calendario sbloccato: modifiche abilitate')};$('#newVisitBtn').onclick=newVisit;$('#openOutlookBtn').onclick=openOutlook;$('#exportPlanningBtn').onclick=exportPlanning;$('#loadReportBtn').onclick=()=>loadReport(true);$('#exportReportBtn').onclick=exportReport;$('#backupBtn').onclick=backup;$('#newStoreRegionBtn').onclick=addStore;if($('#duplicateStoresBtn'))$('#duplicateStoresBtn').onclick=openDuplicateStores;$('#createAdminBtn').onclick=createAdmin;$('#importStoresBtn').onclick=()=>$('#importStoresFile').click();$('#importStoresUsersBtn').onclick=()=>$('#importStoresFile').click();$('#importStoresFile').onchange=e=>{const f=e.target.files[0];if(f)importStoresExcel(f);e.target.value=''};$('#changePasswordBtn').onclick=changeOwnPassword;$('#rmChangePasswordBtn').onclick=changeOwnPassword;$('#storeChangePasswordBtn').onclick=changeOwnPassword;$('#toggleMigrationBtn').onclick=()=>$('#migrationPanel').classList.toggle('hidden');dbBackupWire();$('#holidayYear').onchange=loadHolidayPlanning;$('#holidayStore').onchange=loadHolidayPlanning;$('#reloadHolidayBtn').onclick=()=>loadHolidayPlanning(true);if($('#retryHolidaySaveBtn'))$('#retryHolidaySaveBtn').onclick=()=>{void flushHolidayPlanQueue(true)};$('#addHolidayEmployeeBtn').onclick=addHolidayEmployee;$('#holidayReportType').onchange=()=>loadHolidayReport(false);$('#holidayReportYear').onchange=loadHolidayReport;$('#holidayReportRegion').onchange=()=>{if(holidayReportCache)renderHolidayReport();if(holidayConsolidatedReportCache)renderHolidayConsolidatedReport();applyHolidayReportTypeFilter()};$('#loadHolidayReportBtn').onclick=()=>loadHolidayReport(true);$('#reloadHolidayConsolidatedBtn').onclick=()=>loadHolidayConsolidated(true);$('#holidayConsolidatedStore').onchange=loadHolidayConsolidated;$('#importHolidayConsolidatedBtn').onclick=()=>$('#holidayConsolidatedFile').click();$('#holidayConsolidatedFile').onchange=e=>{const f=e.target.files[0];if(f)importHolidayConsolidatedFile(f);e.target.value=''};$('#reloadOvertimeBtn').onclick=()=>loadOvertimeCheck(true);$('#overtimeStore').onchange=loadOvertimeCheck;$('#importOvertimeBtn').onclick=()=>$('#overtimeFile').click();$('#overtimeFile').onchange=e=>{const fs=[...(e.target.files||[])];e.target.value='';if(fs.length)importOvertimeFiles(fs)};$('#newActionPlanBtn').onclick=()=>openActionPlanEditor();$('#reloadActionPlansBtn').onclick=()=>loadActionPlans(true);$('#actionPlanStoreFilter').onchange=()=>{renderActionPlans();const b=$('#newActionPlanDmBtn');if(b)b.disabled=false};$('#actionPlanReportYear').onchange=loadActionPlanReport;$('#actionPlanReportFraction').onchange=loadActionPlanReport;$('#actionPlanReportRegion').onchange=()=>{syncActionPlanReportStoreOptions();loadActionPlanReport()};$('#actionPlanReportStore').onchange=loadActionPlanReport;$('#loadActionPlanReportBtn').onclick=()=>loadActionPlanReport(true)}
/* Sessione scaduta durante l'uso: si torna al login con un messaggio, invece
   di lasciare l'app aperta con letture che falliscono in silenzio. */
/* Una sezione mostrata dalla copia locale si ridisegna quando arrivano i dati
   aggiornati, ma non mentre si sta scrivendo in un campo o con una finestra aperta. */
const agendaPendingRefresh=new Set();
const AGENDA_REFRESH_PAGES={getAgendaEvents:[['agenda'],()=>loadAgendaDm()],getReportData:[['report'],()=>loadReport()],getHolidayConsolidated:[['holidayconsolidated'],()=>loadHolidayConsolidated()],getHolidayReport:[['holidayreport'],()=>loadHolidayReport()],getHolidayConsolidatedReport:[['holidayreport'],()=>loadHolidayReport()],getStoreOvertimeCheck:[['overtimecheck'],()=>loadOvertimeCheck()],getActionPlans:[['actionplans'],()=>loadActionPlans()],getActionPlanReport:[['actionplanreport'],()=>loadActionPlanReport()],getBriefings:[['briefing'],()=>{if(typeof loadBriefings==='function')loadBriefings()}],getRMCalendar:[['rmcalendar','dmoverview'],()=>loadRMCalendar()],getDmHolidayPlanning:[['dmholidays'],()=>{if(typeof dmFerieQueue==='undefined'||!dmFerieQueue.size)loadDmHolidays(false)}]};
function agendaRefreshBusy(){if($('#modalRoot')?.children.length)return true;const f=document.activeElement;return !!(f&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)&&$('.page.active')?.contains(f)&&f.type!=='button')}
function agendaApplyRefresh(a){if(!currentUser)return;const page=($('.page.active')?.id||'').replace('page-',''),hit=AGENDA_REFRESH_PAGES[a];if(!hit||!hit[0].includes(page))return;if(agendaRefreshBusy()){agendaPendingRefresh.add(a);return}agendaPendingRefresh.delete(a);try{hit[1]()}catch(_){}}
function agendaFlushPendingRefresh(){if(!agendaPendingRefresh.size)return;setTimeout(()=>{if(agendaRefreshBusy())return;[...agendaPendingRefresh].forEach(agendaApplyRefresh)},0)}
window.addEventListener('agenda-data-refreshed',e=>agendaApplyRefresh(e.detail?.action));
document.addEventListener('focusout',agendaFlushPendingRefresh);
window.addEventListener('agenda-session-expired',()=>{if(!currentUser||$('#appShell')?.classList.contains('hidden'))return;try{closeModal(true)}catch(_){}resetSessionUi('Sessione scaduta: accedi di nuovo.')});
/* Barra azioni in alto: ogni tasto solo nelle pagine dove serve. */
function updateTopActions(page){const bar=document.querySelector('.top-actions');if(!bar)return;let any=false;bar.querySelectorAll('[data-top-pages]').forEach(b=>{const on=String(b.dataset.topPages).split(/\s+/).includes(page);b.classList.toggle('top-action-off',!on);if(on)any=true});bar.classList.toggle('top-actions-empty',!any)}
/* VELOCITA': i file dell'app restano sul dispositivo (sw.js), cosi' la riapertura non li riscarica. Solo su https (GitHub Pages). */
function agendaRegisterServiceWorker(){try{if(!('serviceWorker' in navigator)||location.protocol!=='https:')return;const go=()=>navigator.serviceWorker.register('./sw.js').catch(()=>{});if(document.readyState==='complete')setTimeout(go,1500);else window.addEventListener('load',()=>setTimeout(go,1500),{once:true})}catch(_){}}
async function boot(){agendaRegisterServiceWorker();wire();await waitForCloud();await loadState();const saved=window.AgendaSession.getUser();const bootToken=window.AgendaSession.getToken();const snap=bootToken&&saved&&String(saved.role||'')!=='STORE'?agendaBootSnapshotLoad(bootToken):null;if(snap){try{currentUser=normalizeCurrentUser(saved);storeCalendarDirectory=[];storeCalendarContract=null;agendaPrefetchStarted=false;calendarRangeFreshUntil.clear();prepareCalendarDefaultsForSession();const sessionPromise=window.agendaCloudApi.request('getSession',{__silent:true}).catch(e=>({__err:e}));agendaBootSeed={key:snap.key,data:snap.data};await refreshCloudState();const fromSnapshot=agendaBootLastFromSeed;agendaBootStale=fromSnapshot;showApp();void agendaBootRevalidate(saved,sessionPromise,fromSnapshot);return}catch(err){console.warn('Avvio rapido non riuscito: caricamento completo.',err);agendaBootSeed=null;agendaBootStale=false;if(window.AgendaSession.getToken()!==bootToken)return}}if(bootToken&&saved){try{/* Riapertura dopo il background: la rete del telefono puo' impiegare qualche secondo a tornare, quindi si riprova prima di chiedere il login. VELOCITA': il calendario si carica in parallelo alla verifica della sessione (stesso profilo salvato); se il profilo risulta cambiato si ricarica. */currentUser=normalizeCurrentUser(saved);storeCalendarDirectory=[];storeCalendarContract=null;agendaPrefetchStarted=false;calendarRangeFreshUntil.clear();prepareCalendarDefaultsForSession();const parallelRefresh=refreshCloudState().then(()=>null,e=>e);let serverSession=null;for(let attempt=0;;attempt++){try{serverSession=await window.agendaCloudApi.request('getSession',{});break}catch(e){if(e?.code!=='API_UNAVAILABLE'||attempt>=2||window.AgendaSession.getToken()!==bootToken)throw e;await new Promise(r=>setTimeout(r,1500*(attempt+1)))}}const next=normalizeCurrentUser({...saved,...serverSession}),changed=['role','admin_enabled','admin_id','store_id','profile_role'].some(k=>String(currentUser?.[k]??'')!==String(next?.[k]??''));const parallelErr=await parallelRefresh;if(window.AgendaSession.getToken()!==bootToken)return;currentUser=next;if(changed||parallelErr){storeCalendarDirectory=[];storeCalendarContract=null;calendarRangeFreshUntil.clear();prepareCalendarDefaultsForSession();await refreshCloudState()}showApp();return}catch(err){console.warn('Ripristino sessione non riuscito',err);/* Nel frattempo l'utente ha gia' fatto login: non toccare la nuova sessione. */const tokenNow=window.AgendaSession.getToken();if(err?.code==='STALE_SESSION'||(tokenNow&&tokenNow!==bootToken))return;/* Rete assente: la sessione resta salvata, alla prossima apertura si rientra senza login. */if(err?.code!=='API_UNAVAILABLE')window.AgendaSession.clearSession();currentUser=null;storeCalendarDirectory=[];storeCalendarContract=null;app=emptyCloudCache();if($('#loginError')&&err?.code==='API_UNAVAILABLE'){$('#loginView').classList.remove('hidden');$('#loginError').textContent=err.timeout?'Il servizio non ha risposto in tempo: ricarica la pagina per rientrare oppure accedi di nuovo.':'Connessione non riuscita: controlla la rete e ricarica la pagina per rientrare, oppure accedi di nuovo.';return}}}if($('#loginError')){$('#loginError').textContent='';$('#loginError').classList.remove('login-error-fun')}$('#loginView').classList.remove('hidden')}
/* AUDIT & EXPORT › BACKUP DATABASE (richiesta 10/12/2026, backend V41, solo profilo ADMIN).
   ESPORTA scarica l'intero database dell'app (tutti i fogli, esclusi i token di
   sessione) come file JSON. IMPORTA sostituisce l'intero database con quello del
   file: il backend salva prima una copia di sicurezza del Google Sheet su Drive,
   chiude tutte le altre sessioni e invalida la cache; l'app poi si ricarica, cosi'
   ogni pagina riparte dai dati importati. */
const DB_BACKUP_FORMAT='AGENDA_DM_DATABASE_BACKUP',DB_BACKUP_MAX_BYTES=15*1024*1024;
const DB_BACKUP_LABELS={ADMINS:'account',STORES:'negozi',CALENDAR_EVENTS:'eventi a calendario',HOLIDAY_PLAN:'giorni di ferie pianificati',ACTION_PLANS:'action plan'};
function dbBackupFileName(d=new Date()){const p=n=>String(n).padStart(2,'0');return `AGENDA_DM_backup_${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.json`}
function dbBackupSummary(b){const counts=b?.counts&&typeof b.counts==='object'?b.counts:Object.fromEntries(Object.entries(b?.sheets||{}).map(([k,v])=>[k,Array.isArray(v?.rows)?v.rows.length:0]));return {counts,sheets:Object.keys(b?.sheets||counts).length,total:Object.values(counts).reduce((a,n)=>a+(Number(n)||0),0)}}
function dbBackupParse(text){let b;try{b=JSON.parse(text)}catch(_){throw new Error('Il file non è un JSON valido.')}if(!b||b.format!==DB_BACKUP_FORMAT||!b.sheets||typeof b.sheets!=='object'||Array.isArray(b.sheets))throw new Error('Il file non è un backup del database AGENDA DM.');if(!b.sheets.ADMINS||!b.sheets.STORES)throw new Error('Backup incompleto: mancano account o negozi.');for(const [n,t] of Object.entries(b.sheets))if(!t||!Array.isArray(t.headers)||!Array.isArray(t.rows))throw new Error('Foglio '+n+' non valido nel backup.');return b}
function dbBackupStatus(html){const box=$('#dbBackupStatus');if(box)box.innerHTML=html}
function dbBackupCountsHtml(sum){return Object.entries(DB_BACKUP_LABELS).filter(([k])=>sum.counts[k]!==undefined).map(([k,l])=>`<li><b>${Number(sum.counts[k])||0}</b> ${esc(l)}</li>`).join('')}
async function dbBackupExport(){
 if(!isSuperAdmin())return;const btn=$('#dbBackupExport');if(btn)btn.disabled=true;dbBackupStatus('<div class="empty">Esportazione del database in corso…</div>');
 try{const b=await window.agendaCloudApi.request('exportDatabaseBackup',{__timeout:180000});if(!b||b.format!==DB_BACKUP_FORMAT)throw new Error('Il backend non ha restituito un backup valido: aggiorna il Code.gs alla V41.');
  const name=dbBackupFileName();downloadBlob(JSON.stringify(b),name,'application/json');const sum=dbBackupSummary(b);
  dbBackupStatus(`<div class="dbbackup-ok">Backup scaricato: <b>${esc(name)}</b> · ${sum.total} righe in ${sum.sheets} fogli.</div>`);toast('Backup del database scaricato')}
 catch(err){dbBackupStatus(`<div class="dbbackup-error">${esc(err.message||'Export non riuscito')}</div>`);toast(err.message||'Export non riuscito',true)}
 finally{if(btn)btn.disabled=false}
}
function dbBackupConfirm(b,fileName,onOk){
 document.querySelector('.ap-confirm-backdrop')?.remove();const sum=dbBackupSummary(b),when=b.exported_at?new Date(b.exported_at):null;
 const box=document.createElement('div');box.className='ap-confirm-backdrop';
 box.innerHTML='<div class="ap-confirm dbbackup-confirm" role="dialog" aria-modal="true" aria-labelledby="dbBackupConfirmTitle"><h3 id="dbBackupConfirmTitle">Sostituire tutti i dati dell’app con il backup?</h3><p class="ap-confirm-obj">'+esc(fileName)+(when&&!isNaN(when)?' · esportato il '+esc(when.toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})):'')+'</p>'
  +'<p class="dbbackup-confirm-sub">Nel backup: '+sum.total+' righe in '+sum.sheets+' fogli, tra cui</p><ul class="dbbackup-counts">'+dbBackupCountsHtml(sum)+'</ul>'
  +'<ul><li><b>Tutti i dati attuali vengono sostituiti</b> da quelli del file: le modifiche fatte dopo l’esportazione del backup si perdono.</li><li>Prima dell’import il database attuale viene copiato su Google Drive, in AGENDA_DM_Database › STORICO_E_BACKUP.</li><li>I registri (log modifiche, storico export, audit ferie, alert inviati) restano quelli attuali.</li><li>Tutti gli altri utenti vengono disconnessi e dovranno accedere di nuovo, con le credenziali presenti nel backup.</li><li>Al termine l’app si ricarica con i dati importati.</li></ul>'
  +'<label><span>Per confermare scrivi <b>IMPORTA</b></span><input type="text" id="dbBackupConfirmInput" autocomplete="off" spellcheck="false"></label><div class="ap-confirm-foot"><button type="button" class="btn small" id="dbBackupConfirmCancel">ANNULLA</button><button type="button" class="btn small danger" id="dbBackupConfirmOk" disabled>IMPORTA</button></div></div>';
 document.body.appendChild(box);const input=box.querySelector('#dbBackupConfirmInput'),ok=box.querySelector('#dbBackupConfirmOk'),close=()=>box.remove();
 input.oninput=()=>{ok.disabled=input.value.trim()!=='IMPORTA'};box.querySelector('#dbBackupConfirmCancel').onclick=close;box.addEventListener('click',e=>{if(e.target===box)close()});
 ok.onclick=()=>{if(input.value.trim()!=='IMPORTA')return;close();onOk()};setTimeout(()=>input.focus(),0);
}
async function dbBackupImport(file){
 if(!isSuperAdmin()||!file)return;
 try{if(file.size>DB_BACKUP_MAX_BYTES)throw new Error('File troppo grande per l’import.');const text=await file.text(),b=dbBackupParse(text);
  dbBackupConfirm(b,file.name,async()=>{
   const label=$('#dbBackupImportLabel');label?.classList.add('export-busy');dbBackupStatus('<div class="empty">Import del database in corso: non chiudere la pagina…</div>');
   try{const r=await window.agendaCloudApi.request('importDatabaseBackup',{backup:b,confirm:'IMPORTA',__timeout:390000});if(!r?.imported)throw new Error('Import non confermato dal backend.');
    dbBackupStatus(`<div class="dbbackup-ok">Database importato: ${Number(r.rows)||0} righe. Copia di sicurezza su Drive: <b>${esc(r.safety_copy?.name||'')}</b>. Ricarico l’app…</div>`);toast('Database importato: ricarico l’app');
    try{window.agendaCloudApi.clearCache()}catch(_){}setTimeout(()=>location.reload(),1500)}
   catch(err){dbBackupStatus(`<div class="dbbackup-error">${esc(err.message||'Import non riuscito')}</div>`);toast(err.message||'Import non riuscito',true)}
   finally{label?.classList.remove('export-busy')}
  });
 }catch(err){dbBackupStatus(`<div class="dbbackup-error">${esc(err.message||'Import non riuscito')}</div>`);toast(err.message||'Import non riuscito',true)}
}
function dbBackupWire(){const ex=$('#dbBackupExport'),im=$('#dbBackupImport');if(ex)ex.onclick=dbBackupExport;if(im)im.onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';dbBackupImport(f)}}
boot();
