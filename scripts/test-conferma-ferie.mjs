/* Richiesta del 21/12/2026: Planning Ferie · INVIA CONFERMA (DM), storico CONFERMA FERIE, email con PDF. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('index.html','utf8'),app=readFileSync('assets/js/app.js','utf8'),hc=readFileSync('assets/js/holiday-confirm.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
assert.ok(html.includes('<button id="reloadHolidayBtn" class="btn">Aggiorna</button>\n   <button id="holidayConfirmBtn" class="btn primary hidden" type="button">INVIA CONFERMA</button>'),'INVIA CONFERMA accanto ad AGGIORNA, nascosto di default');
const cp=html.indexOf('id="holidayConfirmPanel"'),ap=html.indexOf('id="holidayPlanningAuditPanel"');
assert.ok(cp>0&&ap>cp&&html.slice(cp,ap).includes('<h3>CONFERMA FERIE</h3>'),'card CONFERMA FERIE prima del Registro attivita');
assert.ok(app.includes("if(typeof holidayConfirmSync==='function')holidayConfirmSync(!!force);"),'aggancio al caricamento del planning');
assert.ok(hc.includes("if(btn)btn.classList.toggle('hidden',!(dm&&single));"),'pulsante solo per il DM con un negozio selezionato');
assert.ok(api.includes('getHolidayConfirmations:0,')&&api.includes("confirmHolidayPlan:['audit']"),'storico senza cache, invalidazione dopo la conferma');
assert.ok(hc.includes("api.request('previewHolidayConfirmation'")&&hc.includes("api.request('confirmHolidayPlan'")&&hc.includes('preview_token:sum.token'),'anteprima dal backend, poi conferma con token');
assert.ok(hc.includes('>INVIA CONFERMA<')&&hc.includes('data-hc-month'),'maschera con mesi cliccabili e INVIA CONFERMA');
assert.ok(/\.hc-month\.selected \.hc-week\{/.test(css),'settimane evidenziate con il mese');
/* Regola settimane: mese del giovedi' = mese con piu' giorni */
const ctx={};vm.createContext(ctx);vm.runInContext(hc.replace(/document\.addEventListener[\s\S]*$/,'')+';this.hcWeeks=hcWeeks;this.hcMonthsLabel=hcMonthsLabel;',ctx);
const w26=ctx.hcWeeks(2026);
assert.equal(w26.length,53,'2026 ha 53 settimane ISO');
assert.equal(JSON.stringify([w26[0].from,w26[0].month]),JSON.stringify(['2025-12-29',1]),'W01 2026 (29/12-04/01) a gennaio');
const aug=w26.filter(w=>w.month===8).map(w=>w.label);assert.equal(aug.join(),'W32,W33,W34,W35','agosto 2026 = W32-W35');
assert.equal(w26.find(w=>w.week===31).month,7,'W31 (27/07-02/08, 4 giorni a luglio) a luglio');
assert.equal(w26.find(w=>w.week===36).month,9,'W36 (31/08-06/09, 6 giorni a settembre) a settembre');
for(const y of [2025,2026,2027,2028])for(const w of ctx.hcWeeks(y)){let c={};for(let i=0;i<7;i++){const d=new Date(Date.parse(w.from+'T00:00:00Z')+i*864e5);c[d.getUTCMonth()+1]=(c[d.getUTCMonth()+1]||0)+1}assert.equal(Number(Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0]),w.month,'mese con piu giorni '+y+' '+w.label)}
assert.equal(ctx.hcMonthsLabel([7,8,9],2026),'Luglio – Settembre 2026');assert.equal(ctx.hcMonthsLabel([1,3],2026),'Gennaio, Marzo 2026');
console.log('Conferma Ferie (Planning Ferie DM): OK');
