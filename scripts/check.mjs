import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read = p => readFileSync(p, 'utf8');
function fp(v) {
 let h=0xcbf29ce484222325n;
 for(let i=0;i<v.length;i++){h^=BigInt(v.charCodeAt(i));h=BigInt.asUintN(64,h*0x100000001b3n)}
 return h.toString(16).padStart(16,'0');
}
execFileSync(process.execPath,['scripts/test-ui-loading-calendar.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-pdf-a4.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-login-progress.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-dmdashboard-link.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-calendar-actionplan-ux.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-holiday-consolidated-math.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-overtime-budget-store-match.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-store-name-resolution.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-import-independence.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-personnel-hours-runtime.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-unmatched-store-report.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-import-parsers-runtime.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-dm-overview-page.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-calendar-week-holidays.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-rm-dm-view-parity.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-rm-action-plan-parity.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-calendar-today-focus.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-mobile-foundations.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-mobile-dense-tables.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-mobile-calendar.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-reset-profile-password.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-account-edit.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-multi-dm-stores.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-store-menu-reserved.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-owner-ms.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-check.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-ferie-dm.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-ferie-dm-export.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-ferie-dm-calendar-sync.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-store-multi-dm-contract.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-profile-exceptions.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-weekly-revenue.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-alerts.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-disable.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-api-timeout.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-snello.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-calendario-festivita.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-periodi-ferie-dm.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-gestione-link.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-esito.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-negozio-teamsystem.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-smartworking.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-info-varie-sede-riunione.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-velocita.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-briefing.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-conferma-ferie.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-email-negozi.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-commenti-ferie.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-overview-oggi-wop.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-import-negozi-intestazioni.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-snowflake.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-negozi-multidm.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-disattiva-per-me.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-negozio-unico.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-chiusura.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-gestione-profili.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-wop-negozio-link.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-backup-database.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-quadro-ferie-anno.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-sessione-persistente.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-periodo-negozi-festivita.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-straordinari-meta.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-action-plan-recap.mjs'],{stdio:'inherit'});
const html=read('index.html');
assert.ok(Buffer.byteLength(html,'utf8')<100000, 'HTML must remain compact; keep application assets external');
assert.doesNotMatch(html,/<style(?:\s|>)/i,'Application CSS must be in the CSS asset');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length,9,'Expected eight ordered external scripts and one data-only seed script');
for(const i of [0,1,2,3,4,5,6,7]) {
 assert.match(scripts[i][1],/\bdefer\b/,'Application script must use defer');
 assert.equal(scripts[i][2].trim(),'','Inline executable JS is forbidden');
}
assert.ok(scripts[0][1].includes('cloud-api.js'),'Cloud API must load first');
assert.ok(scripts[1][1].includes('action-plan-guided.js'),'Guided Action Plan must initialize before app boot');
assert.ok(scripts[2][1].includes('app.js'),'App must initialize after the guided Action Plan module');
assert.ok(scripts[3][1].includes('ferie-dm.js'),'FERIE DM must load after app.js, whose helpers it uses');
assert.ok(scripts[4][1].includes('briefing.js'),'BRIEFING must load after app.js, whose helpers (modali, PDF) it uses');
assert.ok(scripts[5][1].includes('holiday-confirm.js'),'CONFERMA FERIE must load after app.js, whose helpers (modali, PDF) it uses');
assert.ok(scripts[6][1].includes('personnel-hours.js'),'Personnel module must load after app.js');
assert.ok(scripts[7][1].includes('action-plan-data.js'),'ACTION PLAN data module must load after app.js');
assert.match(scripts[8][1],/type="application\/json"/,'Expected inline JSON-only seed script');
const seed=JSON.parse(scripts[8][2]);
for(const key of ['stores','users','events','audit','exports']) assert.ok(Array.isArray(seed[key]),'Missing seed field: '+key);
for(const path of ['assets/css/app.css','assets/css/personnel-hours.css','assets/js/cloud-api.js','assets/js/app.js','assets/js/action-plan-guided.js','assets/js/ferie-dm.js','assets/js/holiday-confirm.js','assets/js/personnel-hours.js','assets/js/action-plan-data.js']) {
 assert.ok(existsSync(path),'Missing resource: '+path);
 assert.ok(statSync(path).size>100,'Empty asset: '+path);
 assert.ok(html.includes('./'+path+'?v='+fp(read(path))),'Stale cache version: '+path+'; run node scripts/bump-asset-versions.mjs');
}
for(const path of ['assets/js/cloud-api.js','assets/js/app.js','assets/js/action-plan-guided.js','assets/js/ferie-dm.js','assets/js/holiday-confirm.js','assets/js/personnel-hours.js','assets/js/action-plan-data.js'])execFileSync(process.execPath,['--check',path],{stdio:'pipe'});
const api=read('assets/js/cloud-api.js'),app=read('assets/js/app.js');
for(const feature of ['function createAgendaApi(', 'window.agendaCloudApi=createAgendaApi('])assert.ok(api.includes(feature),'Cloud API feature missing: '+feature);
for(const feature of ['async function boot()', 'function renderRMCalendar()', 'function renderHolidayConsolidated()', 'function applyRoleNavigation()', 'function showApp()'])assert.ok(app.includes(feature),'Existing app feature missing: '+feature);
assert.match(app,/boot\(\);\s*$/,'Application boot must remain the last operation');
// RM login regression: navigation lists require $$(), not the single-element $() helper.
const rmNavigation = app.split('\n').find(line => line.startsWith('function applyRoleNavigation(){'));
assert.ok(rmNavigation, 'RM navigation entrypoint missing');
assert.ok(rmNavigation.includes("$$('.admin-only,.store-only,.super-admin-only').forEach("), 'RM role buttons must use $$');
assert.ok(rmNavigation.includes("$$('.nav-launch-btn.rm-launch-access').forEach("), 'RM shortcut buttons must use $$');

assert.ok(html.includes('mode=store-calendar'),'Missing store-only WOP link');
assert.ok(html.includes('claude.ai/artifact/K9MFsMHmYkw8yFqw8h4qc4'),'DM Dashboard link missing');
for(const m of html.matchAll(/(?:href|src)="\.\/([^"?#]+)(?:\?[^"]*)?"/g)) assert.ok(existsSync(m[1]),'Broken local resource: '+m[1]);
const manifest=JSON.parse(read('manifest.webmanifest'));
for(const icon of manifest.icons||[])if(icon.src?.startsWith('./'))assert.ok(existsSync(icon.src.slice(2)),'PWA icon missing: '+icon.src);

// Session lifecycle regression invariants.
assert.ok(app.includes("$('.nav-section:not(.rm-only):not(.admin-only):not(.super-admin-only)').forEach("), 'Menus must be rebuilt for every role');
assert.ok(app.includes('const prefetchActive=()'), 'Idle work must retain session identity');
assert.ok(api.includes('assertCurrentSession()'), 'Old session API replies must be discarded');
assert.ok(api.includes('requestEpoch++'), 'Logout must invalidate pending requests');

const incorrectSingleSelectorIterations = [...app.matchAll(/(?<!\$)\$\(\s*(?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60)\s*\)\s*\.forEach\s*\(/g)];
assert.equal(incorrectSingleSelectorIterations.length, 0, 'DOM selector error: $() returns one element; use $$() before .forEach()');
// Focused regressions: ADMIN inherits DM, STORE self-service credentials and RM calendar fit.
assert.ok(html.includes('id="storeChangePasswordBtn"') && html.indexOf('id="storeChangePasswordBtn"')<html.indexOf('id="logoutBtn"'),'STORE password menu must precede logout');
assert.ok(app.includes("$('#storeChangePasswordBtn').onclick=changeOwnPassword"),'Store self-password change must use existing authenticated API');
assert.ok(app.includes("(currentUser?.profile_role==='DM'||currentUser?.profile_role==='ADMIN')"),'ADMIN must inherit DM store visit visibility');
assert.ok(html.includes('id="rmCalFitBtn"') && app.includes('function applyRMCalendarFit()') && app.includes('requestAnimationFrame(applyRMCalendarFit)'),'RM fit control must reflow calendar without altering rows');
assert.ok(html.includes('visual-dashboard-link')&&read('assets/css/app.css').includes('.nav-launch-btn.visual-dashboard-link{justify-content:center'),'Visual Dashboard title should be centered');
assert.ok(app.includes('function outlookSvUid(e)')&&app.includes("latestVisitByDate.get(e.event_date)===e"),'Outlook SVs must be deduplicated per day and use stable identities');
assert.ok(html.includes('sv-visibility-label'),'Store visibility control needs explicit state label');
assert.ok(app.includes("if(typeof cal?.store_visits_visible_to_stores!=='boolean')"),'Store calendar must enforce visibility policy');
const hoursModule=read('assets/js/personnel-hours.js');
assert.ok(hoursModule.includes('monthly_hours')&&hoursModule.includes('const periods=(check?.periods||[])'),'Personnel import retains per-employee monthly totals and uses overtime months');
// Performance regressions: delegated clicks, one date calculation per day, last-request-wins.
assert.ok(app.includes("dayMeta={ds,isWeekend,isSunday,isToday}") && app.includes("renderTransposedStoreCell(st,d,idx,track,regionStartIds.has(st.id),dayMeta)"),'Calendar date metadata must be reused per row');
assert.ok(app.includes("const flag=e.target.closest?.('[data-info-flag]')") && !app.includes("$('[data-info-flag]').forEach"),'Calendar flags use click delegation');
assert.ok(app.includes('ensureMobileAgendaClickDelegation()') && !app.includes("$('[data-mobile-cell]').forEach"),'Store mobile agenda uses click delegation');
for(const k of ['reportRequestSequence','overtimeCheckRequestSequence','rmCalendarRequestSequence','holidayConsolidatedRequestSequence'])assert.ok(app.includes(k),'Latest request guard missing: '+k);
assert.ok(api.includes("if(keys.length<=max)return")&&api.includes("const prunePersistent=(max=48)"),'Avoid parsing persistent cache entries when pruning is not required');
assert.ok(app.includes("if(ev?.event_type==='STORE_VISIT'&&(!storeVisitsVisibilityReady||!storeVisitsVisibleToStores))"),'STORE SV must fail closed before verified visibility');
const storeContractSource=app.slice(app.indexOf('function setStoreCalendarContract('),app.indexOf('function storeCalendarReady()'));assert.ok(storeContractSource.indexOf("if(dir.some(st=>!scopeAdmins.has(String(st.admin_id||''))))")>=0&&storeContractSource.indexOf('storeVisitsVisibleToStores=cal.store_visits_visible_to_stores;')>storeContractSource.indexOf("if(dir.some(st=>!scopeAdmins.has(String(st.admin_id||''))))"),'STORE privacy must be applied only after DM ownership and store scope checks');
// Store-only holiday and overtime UX regression locks.
assert.ok(html.includes('id="holidayPlanningAuditPanel"')&&html.includes('id="holidayPlanningAuditTable"'),'DM planning audit panel must be below the grid');
assert.ok(app.includes("function holidayPlanningAuditIsDm(){return currentUser?.role==='ADMIN'&&currentUser?.profile_role==='DM'}"),'Only DM profile may see planning audit');
assert.ok(app.includes("request('getHolidayPlanningAudit'")&&app.includes("String(event.actor_role||'').toUpperCase()!=='STORE'"),'Planning audit must rely on server actions attributed to STORE');
assert.ok(app.includes("holidayPlanningAuditRequestSequence")&&app.includes("data.next_cursor"),'Planning audit must paginate and ignore stale responses');

assert.ok(html.includes('id="holidayPlanningAuditFilterEmployee"')&&html.includes('id="holidayPlanningAuditFilterDate"')&&html.includes('id="holidayPlanningAuditFilterWeek"')&&html.includes('id="holidayPlanningAuditFilterMonth"')&&html.includes('id="holidayPlanningAuditFilterField"'),'Holiday audit needs 5 independent planning filters');
assert.ok(html.includes('id="holidayPlanningAuditWeeklyChart"')&&html.includes('id="holidayPlanningAuditMonthlyChart"'),'Holiday audit needs weekly and monthly reports');
assert.ok(app.includes('function holidayPlanningAuditGroupRows(')&&app.includes('function holidayPlanningAuditHoursChanged(')&&app.includes('function openHolidayPlanningAuditPeriod('),'Holiday audit grouping, hour delta and period detail must exist');
assert.ok(app.includes('state.complete=true')&&app.includes('while(state.yearIndex<state.operationYears.length)'),'Charts must wait for complete server pagination');
assert.ok(app.includes('indipendentemente dagli altri filtri della tabella'),'Period detail must show all movements of the selected period');
assert.ok(app.includes('values=[...new Set(rows.map(holidayPlanningAuditMonthKey).filter(Boolean))].sort()'),'Month filter options must match YYYY-MM planning month keys');
assert.ok(app.includes('if(state.complete)holidayPlanningAuditUpdateOptions(rows);'),'Partial pagination must not reset planning filters');
assert.ok(app.includes("holidayPlanningAuditState.rows")&&app.includes("holidayPlanningAuditActionYear(e)"),'Cross-year planning changes must be preserved for the report');
assert.ok(app.includes("Math.abs(after-before)"),'Hours changed must use absolute numeric delta');
assert.ok(app.includes("function holidayPlanningAuditShowPeriodModal()"),'Clickable periods must expose detail modal');

assert.ok(read('assets/css/app.css').includes('.holiday-audit-chart-row')&&read('assets/css/app.css').includes('.holiday-audit-filters'),'Holiday audit styles must exist');

assert.ok(app.includes("void loadHolidayPlanningAudit(true,!!force);"),'Planning audit must follow holiday plan selection');
assert.ok(html.includes('store-holiday-disclaimer')&&html.includes('La proiezione dei saldi al 31/12 ha valore esclusivamente indicativo'),'Consolidated holiday disclaimer must remain');
assert.ok(app.includes('store-disposal-badge')&&app.includes('<th>DIPENDENTE</th><th>RUOLO</th><th>RESIDUO AP</th><th>GODUTO</th><th>DA SMALTIRE AC</th><th>DA SMALTIRE AC+AP</th><th>SMALTIMENTO 31/12</th>'),'Store employee consolidated columns must follow the unified requested order');
// Lo smaltimento segue la formula del file aziendale (residuo), non TOT.GODUTO/SPETT:
// la colonna GODUTO comprende anche le ferie AP consumate.
assert.ok(app.includes('function holidayConsolidatedDisposal('),'Consolidated disposal must use the shared residual-based helper');
assert.ok(!/disposal_pct:\s*ent>0\?used\/ent/.test(app)&&!app.includes('pct=ent>0?used/ent*100:0'),'Consolidated disposal must not divide used hours by the entitlement');
assert.ok(app.includes("periodBadge('DATI AGGIORNATI A'"),'Consolidated period badge must state the month the data refers to');
assert.ok(app.includes('function overtimeBudgetUnavailable('),'Overtime budget must explain which prerequisite is missing');
assert.ok(app.includes('store-budget-incidence'),'Overtime budget must render the incidence chart');
assert.ok(read('assets/css/app.css').includes('.store-budget-incidence-threshold'),'Incidence chart styles must exist');
assert.ok(!html.includes('Budget previsto: 3% delle ore lavorate'),'The budget note must not hardcode a percentage that contradicts PARAMETRI');
// Righe ferme a un mese precedente: escluse dai totali e segnalate con popup.
assert.ok(app.includes('function holidayConsolidatedStaleFlag(')&&app.includes('consolidated-stale-flag'),'Stale consolidated rows must be flagged');
// Il totale comprende tutte le risorse: chi non e' stato aggiornato entra con il
// proprio ultimo dato, e l'avviso dichiara chi e a quale mese e' fermo.
assert.ok(app.includes('holidayConsolidatedAggregate(allEmps)')&&app.includes('holidayConsolidatedAggregate(rows),{stale_rows:stale}'),'Totals must include every resource, stale ones comprised');
assert.ok(!app.includes('freshEmps.length?freshEmps:allEmps')&&!app.includes('fresh.length?fresh:rows'),'Stale rows must no longer be excluded from totals');
assert.ok(app.includes('function holidayConsolidatedByDisposalDesc(get)')&&app.includes("$('#holidayConsolidatedStores').innerHTML=stores.length?"),'Consolidated tables must sort by disposal');
assert.ok(app.includes('const emps=(d.employees||[]).slice().sort(holidayConsolidatedByDisposalDesc('),'Employee table must sort by disposal too');
assert.ok(/<strong>\$\{v\}\$\{l==='Smaltimento 31\/12'\?districtFlag:''\}<\/strong>/.test(app),'KPI alert must sit to the right of the value');
assert.ok(app.includes('<svg viewBox="0 0 16 16"')&&app.includes('consolidated-stale-flag'),'Stale alert must use the drawn warning mark');
assert.ok(read('assets/css/app.css').includes('.consolidated-stale-row'),'Stale row styling must exist');
assert.ok(read('assets/js/personnel-hours.js').includes('window.agendaResolveStoreName(name,code)')&&app.includes('function agendaResolveStoreName('),'Worked hours import must reconcile store names through the shared resolver');
/* La tabella di dettaglio e' ora condivisa fra i profili DM e RM: la colonna LIVELLO
   resta esclusa al profilo NEGOZIO tramite showLevel. Il comportamento e' verificato
   eseguendo il costruttore in scripts/test-rm-dm-view-parity.mjs. */
const overtimeDetail=app.slice(app.indexOf('function overtimeEmployeesTableMarkup('),app.indexOf('function normalizeOvertimeImportHeader('));
assert.ok(overtimeDetail.includes("level?'<th>Livello</th>':''")&&overtimeDetail.includes('opts.showLevel!==false'),'Only DM retains LIVELLO; NEGOZIO cannot render it');
assert.ok(overtimeDetail.includes("overtimeEmployeesTableMarkup(d.employees||[],d.coverage,{showLevel:currentUser?.role!=='STORE'})"),'The DM detail table must keep deciding LIVELLO by role');
assert.ok(app.includes('function wireHolidayEmployeeDrag()')&&app.includes("request('saveHolidayEmployeeOrder'"),'Persistent employee ordering required');
assert.ok(app.includes('function renderStoreOvertimeBudget()')&&app.includes("String(d?.store_id||'')!==String(currentUser.store_id||'')")||app.includes("String(d.store_id||'')!==String(currentUser.store_id||'')"),'Store budget must be restricted to authenticated store');
// Strict regression locks: requested overtime filter and consolidated formatting.
const hoursUI=read('assets/js/personnel-hours.js');
assert.ok(hoursUI.includes("employee?sourceRows.filter(x=>Number(x.work_hours)!==0):sourceRows"),'DM selected-store employee report must exclude zero worked hours only');
const consolidated=app.slice(app.indexOf('function renderHolidayConsolidated()'),app.indexOf('async function loadHolidayConsolidatedReport(',app.indexOf('function renderHolidayConsolidated()')));
assert.ok(consolidated.includes('consolidated-disposal-kpi')&&consolidated.includes('consolidated-regular-kpi'),'Holiday KPI colors must share disposal logic');
const expectedHolidayStoreHeaders=['CODICE','NEGOZIO','DIP','RESIDUO AP','GODUTO','DA SMALTIRE AC','DA SMALTIRE AC+AP','SMALTIMENTO 31/12'];
const expectedHolidayEmployeeHeaders=['DIPENDENTE','RUOLO','RESIDUO AP','GODUTO','DA SMALTIRE AC','DA SMALTIRE AC+AP','SMALTIMENTO 31/12'];
const storeHolidayView=consolidated.slice(consolidated.indexOf("$('#holidayConsolidatedStores').innerHTML"),consolidated.indexOf('const emps=d.employees||[]'));
const employeeHolidayView=consolidated.slice(consolidated.indexOf('host.innerHTML=emps.length?'));
const holidayHeaders=view=>[...view.slice(view.indexOf('<thead>'),view.indexOf('</thead>')).matchAll(/<th>([^<]+)<\/th>/g)].map(m=>m[1]);
assert.deepEqual(holidayHeaders(storeHolidayView),expectedHolidayStoreHeaders,'Store consolidated header order must match request');
assert.deepEqual(holidayHeaders(employeeHolidayView),expectedHolidayEmployeeHeaders,'Employee consolidated header order must match request');
const holidayRowCellCount=view=>{const row=view.slice(view.indexOf('<tbody>'),view.indexOf('</tbody>'));return (row.match(/<td\b/g)||[]).length};
assert.equal(holidayRowCellCount(storeHolidayView),expectedHolidayStoreHeaders.length,'Store holiday header and cell counts must align');
assert.equal(holidayRowCellCount(employeeHolidayView),expectedHolidayEmployeeHeaders.length,'Employee holiday header and cell counts must align');
assert.ok(!storeHolidayView.includes('<th>RESIDUO AP+AC</th>')&&!storeHolidayView.includes('holidayHoursFmt(holidayHours(x.remaining_total_hours)-holidayHours(x.used_hours))'),'Store residual AP+AC column must be removed');
assert.ok(!employeeHolidayView.includes('<th>RESIDUO AP+AC</th>')&&!employeeHolidayView.includes('holidayHoursFmt(holidayHours(x.remaining_total_hours)-holidayHours(x.total_used))'),'Employee residual AP+AC column must be removed');

assert.ok(consolidated.includes('<th>SMALTIMENTO 31/12</th>')&&consolidated.includes("store-disposal-badge ${paceClass(holidayConsolidatedDisposal("),'Store summary percent must retain disposal badge with requested heading');
assert.ok(consolidated.includes("if(legend)legend.classList.remove('hidden')"),'DM must see year-progress disposal legend');
const budgetView=app.slice(app.indexOf('function overtimeBudgetPanelMarkup(p)'),app.indexOf('function renderStoreOvertimeBudget()',app.indexOf('function overtimeBudgetPanelMarkup(p)')));
// Le tre schede restano, ma la terza dichiara se si tratta di risparmio o di sforamento.
assert.ok(budgetView.includes("['Budget fino ad oggi',fmt(budget)+' h','']")&&budgetView.includes("[over?'Sforamento':'Risparmio'"),'NEGOZIO budget cards should state saving or overrun');
assert.ok(budgetView.includes("over?'saved-red':'saved-green'"),'Overrun red, saving green');
// Il grafico rappresenta l'incidenza, non lo scostamento percentuale dal budget.
assert.ok(budgetView.includes('store-budget-incidence-threshold')&&budgetView.includes('incidence=worked>0?used/worked*100:0'),'Chart must plot overtime incidence against the budget threshold');
assert.ok(!budgetView.includes('store-budget-deviation')&&!/Math\.abs\(usage-100\)/.test(budgetView),'The deviation-from-budget chart must not come back');
assert.ok(budgetView.includes('over=incidence>pct')&&budgetView.includes('pos(pct)'),'Break-even must be the configured budget percentage');
assert.ok(html.includes('id="rmOvertimeBudgetPanel"')&&html.includes('id="rmHolidayConsolidatedLegend"'),'RM layout panels must exist');
assert.ok(app.includes('function renderRMOvertimeBudget()')&&app.includes('function overtimeBudgetPanelMarkup(p)'),'Shared overtime UI must exist');
assert.ok(!app.slice(app.indexOf('function overtimeBudgetPanelMarkup(p)'),app.indexOf('function renderStoreOvertimeBudget()')).includes('<strong>${usage'),'Do not show oversized budget usage percentage');
assert.ok(app.includes('function rmDisposalColor(v,year)')&&app.includes('consolidated-disposal-kpi'),'RM holiday colors must follow the same progress rules');
assert.ok(app.includes('function placeDmOvertimeBudget()')&&app.includes('toolbar.after(panel)')&&app.includes('incidence.after(panel)'),'DM budget should follow filters and STORE layout should remain unchanged');
assert.ok(!read('assets/js/personnel-hours.js').includes('class="personnel-summary"')&&!read('assets/js/personnel-hours.js').includes("const stats=[["),'Incidence KPI cards should be removed, table retained');
// Targeted UI regressions: holiday period source and DM eye button geometry.
assert.ok(app.includes('function holidayConsolidatedPeriodName(meta)')&&app.includes('function holidayConsolidatedPeriodBadge(meta)'),'Clear consolidated month/year required');
assert.ok(app.includes('rmHolidayConsolidatedPeriodBadge(d?.sources)')&&app.includes('MESI DIVERSI PER DM'),'RM needs explicit uniform/mixed-period indication');
assert.ok(!app.includes("icon.textContent=storeVisitsVisibleToStores?'👁':'◉̸'"),'Do not replace the eye with an unrelated glyph');
assert.ok(html.includes('class="sv-eye-cross"')&&html.includes('class="sv-eye-svg"'),'DM button uses shared SVG eye with centered X');
assert.ok(read('assets/css/app.css').includes('#page-calendar #todayBtn,#page-calendar #storeVisitVisibilityBtn'),'Calendar Today and SV visibility buttons must share height');
// Neutral period badges share one renderer, sourced from actual imported months.
for(const id of ['holidayConsolidatedPeriod','holidayConsolidatedReportPeriod','rmHolidayConsolidatedPeriod','overtimePeriod','rmOvertimePeriod'])assert.ok(html.includes('id="'+id+'" class="period-toolbar-slot'),'Missing filter-toolbar period slot: '+id);
assert.ok(app.includes('function periodBadge(label,value,mixed=false)')&&app.includes('function overtimePeriodBadge(months)')&&app.includes('MESI DIVERSI PER DM'),'Period badges and mixed RM sources must be supported');
assert.ok(app.includes('period.innerHTML=overtimePeriodBadge(d?.months)')&&app.includes('period.innerHTML=holidayConsolidatedPeriodBadge(d?.meta)'),'Period from actual dataset required');
assert.ok(read('assets/css/app.css').includes('.consolidated-period-highlight{display:inline-flex;flex-direction:row')&&read('assets/css/app.css').includes('background:#f5f6f7'),'Shared horizontal gray styling required');

// YTD regression: original store permissions and shared Action Plan schema remain untouched.
assert.ok(app.includes('function apYtdCalculate(v)')&&app.includes('function apYtdSetup(plan)'),'Store YTD analysis missing');
assert.ok(app.includes("apYtdSetup(plan);renderActionPlanObjectivesDraft()"),'STORE analysis must open first');
assert.ok(app.includes("'\\n[APYTD1:'+apdEncode(apdSnapshot())+']'"),'YTD and Action Plan period must persist in the existing premise');
assert.ok(!app.includes('actionPlanPdfWrap(plan.premise,premiseW-20,font)'),'PDF must omit structured YTD metadata');
execFileSync(process.execPath,['scripts/test-action-plan-ytd-autoupdate.mjs'],{stdio:'inherit'});
const calcCode=app.slice(app.indexOf('const AP_YTD_DEF='),app.indexOf('function actionPlanStore(id){'));
const calc=new Function(calcCode+';return apYtdCalculate;')();
const base=calc({sales:100000,salesD:-10,visD:-10,cr:20,crD:-5,upt:2,uptD:-5,asp:50,aspD:-5,atv:100,atvD:-5,ms:40,msD:-5});
assert.ok(base&&base.ticketsAC===1000&&base.visitsAC===5000,'AC ticket / visit derivation incorrect');
assert.ok(Math.abs(base.visitsAP-5000/.9)<1e-8&&Math.abs(base.ticketsAP-5000/.9*.2/.95)<1e-8,'AP ticket / visit derivation incorrect');
/* MS in euro (23/11/2026): scontrini multipli in meno x pezzi in piu (k-1) x ASP; k=(UPT-(1-MS))/MS. */
{const msAP=40/.95,k=(2-.6)/.4,atteso=(40-msAP)/100*1000*(k-1)*50;assert.ok(base.levers.length===7&&Math.abs(base.levers[6][1]+atteso)<1e-6&&Math.abs(base.impacts[6][1]-atteso)<1e-6,'MS must follow the documented multi-piece ticket rule');}

// Action Plan: standalone period-analysis step must not overwrite historical YTD input.
const apData=read('assets/js/action-plan-data.js');
assert.ok(!app.includes("body('apy-',saved)"),'I 13 campi manuali sono sostituiti dai report Snowflake');
assert.ok(app.includes("apdFields('apy-')")&&app.includes("apdFields('app-')")&&app.includes('id="apd-ytd"')&&app.includes('id="apd-period"'),'Independent YTD and action-period reports required');
assert.ok(apData.includes('Valori inseriti a mano'),'I vecchi piani manuali restano leggibili');
assert.ok(app.includes("apYtdRead('app-')"),'Action-period KPI values must persist independently of YTD fields');
assert.ok(app.includes('STEP 01 / 04')&&app.includes('STEP 02 / 04')&&app.includes('STEP 03 / 04')&&app.includes('STEP 04 / 04'),'Four-stage Action Plan workflow required');
assert.ok(app.includes("document.getElementById('app-next').onclick")&&app.includes("document.getElementById('app-back').onclick"),'Back/forward navigation must be available on period analysis');
assert.ok(read('assets/css/app.css').includes('.apy-workflow .apy-period-hero'),'Dedicated period-analysis presentation missing');

// Action Plan in-flight changes must remain editable and target the confirmed plan ID.
assert.ok(app.includes('actionPlanStoreRevision!==submittedRevision'),'Must preserve unsaved in-flight Action Plan edits');
assert.ok(app.includes('editorForm.dataset.planId=String(saved.plan_id)'),'Second submit must reuse confirmed plan ID');
assert.ok(app.includes('planForm.dataset.planId||null'),'Submit handler must read updated ID');
assert.ok(app.includes('if(!saved?.plan_id||!String(saved.plan_id).trim())'),'Cannot confirm Action Plan without server plan ID');

assert.ok(app.includes('function submitNewCalendarEvent(payload,temp,successMessage)'),'Shared event-create handler missing');
assert.ok(app.includes('calendarEventRequiresVerification(err)'),'Unconfirmed event state missing');
assert.ok(app.includes('function confirmedCalendarEventId(saved)'),'Server event ID confirmation missing');
assert.ok(app.includes('function unresolvedCalendarEvents()'),'Pending-event unload guard missing');
assert.ok(app.includes('await submitNewCalendarEvent(payload,temp,'),'Event creation must use shared handler');
assert.ok(app.includes("if(!dir.length)throw new AgendaApiError('STORE_CALENDAR_SCOPE_EMPTY'") && app.indexOf('storeVisitsVisibleToStores=cal.store_visits_visible_to_stores;',app.indexOf('function setStoreCalendarContract('))>app.indexOf('if(!dir.length)throw new AgendaApiError',app.indexOf('function setStoreCalendarContract(')),'STORE policy must validate store directory before committing visibility');
assert.ok(app.includes('calendar-pending-event'),'Calendar pending events need desktop state');
console.log('PASS: markup, external assets, script order, cache versions, JavaScript syntax, seed data and required features');

assert.ok(app.includes('function actionPlanDmConfirm(')&&app.includes("await actionPlanDmConfirm(planId?"),'DM explicit confirmation for save required');
assert.ok(app.includes("actionPlanDmConfirm('ELIMINARE")&&html.includes('id="newActionPlanDmBtn"'),'DM deletion confirmation and create button required');
assert.ok(app.includes('const impacts=[')&&app.includes('const max=Math.max(1,...d.impacts.map'),'Signed KPI impact chart required');
assert.ok(read('assets/css/app.css').includes('.apy-impact-chart')&&read('assets/css/app.css').includes('height:calc(100dvh - 16px)'),'Action Plan viewport fit styles required');

// Action Plan initial metadata and 2 review charts must survive the four-stage wizard.
assert.ok(app.includes("details.id='ap-details-step'")&&app.includes("STEP 01 / 04 · DATI ACTION PLAN"),'Action Plan opens with metadata step');
assert.ok(app.includes("id=\"apDetailsStore\"")&&app.includes("selector.querySelector('select').disabled=true"),'DM may select own store for new plan, but not transfer existing plan');
assert.ok(app.includes('analysisGrid.append(analysisField)')&&app.includes('stage.insertBefore(analysisGrid'),'ANALISI remains in final step');
assert.ok(app.includes('PERIODO ACTION PLAN<select id="apFraction" required>')&&app.includes("['Q1','Q2','Q3','Q4',"),'Il periodo Action Plan si sceglie tra Q1 e Q4; i periodi storici restano leggibili');
assert.ok(app.includes("function apYtdRead(prefix='apy-')")&&app.includes("apYtdRead('app-')"),'KPI inputs remain connected');
assert.ok(app.includes("function apYtdReviewCharts()")&&app.includes("id='ap-review-charts'"),'Final stage shows both YTD and AP charts');
assert.ok(['PERFORMANCE','TEAM','STOCK','CLIENTI','CENTRO COMMERCIALE'].every(t=>apData.includes(t)),'I cinque report della PRE-ANALISI YTD devono esserci');
assert.ok(apData.includes("'Da inizio anno')+' a pari giorni"),'YTD source note visible');
assert.ok(app.includes('class="apy-impact-up"')&&app.includes('class="apy-impact-down"'),'Signed KPI bars use common horizontal zero line');
assert.ok(read('assets/css/app.css').includes('#actionPlanForm .apy-review-charts')&&read('assets/css/app.css').includes('#actionPlanForm #apPremise{font-weight:400'),'Action Plan charts readable and ANALISI not bold');

// Action Plan: ricerca dei periodi personalizzati nei report DM e RM.
assert.ok(html.includes('id="actionPlanReportFraction" list="actionPlanPeriodChoices"')&&html.includes('id="rmActionFraction" list="rmActionPeriodChoices"'),'I report devono consentire periodi Action Plan personalizzati');
assert.ok(app.includes('function refreshActionPlanPeriodChoices(')&&app.includes("refreshActionPlanPeriodChoices('actionPlanPeriodChoices'")&&app.includes("refreshActionPlanPeriodChoices('rmActionPeriodChoices'"),'I suggerimenti dei periodi devono derivare dai piani autorizzati');
assert.ok(app.includes("fraction=String($('#rmActionFraction')?.value||'').trim().toUpperCase()"),'RM deve normalizzare il filtro periodo');

execFileSync(process.execPath,['scripts/test-action-plan-guided.mjs'],{stdio:'inherit'});
const guided=read('assets/js/action-plan-guided.js');
assert.ok(app.includes("objectivePage.id='ap-objectives-page'")&&app.includes('id="ap-open-objectives"'),'Pagine ANALISI e OBIETTIVI distinte');
assert.ok(app.includes("review.id='ap-review-charts'")&&app.includes('id="ap-objectives-charts"'),'Due grafici disponibili in entrambe le pagine');
assert.ok(guided.includes('function openApGuidedObjective(')&&guided.includes('KPI E TARGET')&&guided.includes('AZIONI E STRUMENTI')&&guided.includes('MONITORAGGIO'),'Tre schermate del wizard guidato');
assert.ok(guided.includes('function apGuidedProjection(')&&guided.includes('VARIAZIONE POTENZIALE'),'Stima economica KPI');
assert.ok(guided.includes('AP_CHECK_LIGHTS')&&guided.includes('SALVA CHECK'),'Sessioni di CHECK con semaforo');
assert.ok(guided.includes('const AP_GUIDED_MAX_ACTIONS=3,AP_GUIDED_MAX_TOOLS=3;'),'Massimo tre azioni, ciascuna con il suo strumento');
const ideas=guided.slice(guided.indexOf('const AP_GUIDED_IDEAS='),guided.indexOf('const AP_GUIDED_ACTION_TOOLS='));
for(const kpi of ['sales','visits','cr','upt','asp','atv','ms']) {
 const match=ideas.match(new RegExp('(?:^|\\n) '+kpi+':\\{actions:\\[(.*?)\\],tools:\\[(.*?)\\]\\}', 's'));
 assert.ok(match,'Proposte KPI mancanti: '+kpi);
 assert.equal((match[1].match(/','/g)||[]).length+1,6,'Sei azioni per '+kpi);
 assert.equal((match[2].match(/','/g)||[]).length+1,6,'Sei strumenti per '+kpi);
}
