// Check straordinari: ultimo file per tipo nell'intestazione e import SM senza elenco di altri distretti.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('assets/js/app.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
{const m=api.match(/EXPECTED_BACKEND_BUILD='[^']*-v(\d+)'/);assert.ok(m&&Number(m[1])>=46,'frontend allineato a un backend con l\'intestazione per tipo di file (V46 o successivo)');}
const pick=(a,b)=>{const i=app.indexOf(a);assert.ok(i>=0,'manca '+a);return app.slice(i,app.indexOf(b,i))};
const code=pick('function overtimePeriodsLabel(','function renderOvertimeCheck(');
const overtimeMonthLabel=(y,m)=>new Date(Number(y),Number(m)-1,1).toLocaleDateString('it-IT',{month:'short',year:'numeric'}).replace('.','');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f=new Function('overtimeMonthLabel','esc',code+';return {overtimePeriodsLabel,overtimeImportsMetaMarkup}')(overtimeMonthLabel,esc);
const d={imports:{malstrinf:{source_filename:'FR_MalStrInf (6).XLSX',imported_at:'2026-12-15T10:34:00Z',periods:['2026-01','2026-11']},sm_forfait:{source_filename:'FIORELLA_Std_Forf_7.XLSX',imported_at:'2026-12-15T11:37:00Z',periods:['2026-11']},personnel_hours:{source_filename:'Ore.xlsx',imported_at:'2026-11-18T15:08:00Z',year:2026,through_month:10}},personnel_hours:{available:true,year:2026,through_month:10}};
const html=f.overtimeImportsMetaMarkup(d);
for(const t of ['FR_MalStrInf (6).XLSX','FIORELLA_Std_Forf_7.XLSX','Ore.xlsx','15/12/2026','fino a ott 2026','cumulato fino a nov 2026'])assert.ok(html.includes(t),'intestazione: '+t);
assert.equal((html.match(/overtime-import-item/g)||[]).length,3,'una voce per ciascun tipo di file');
assert.ok(f.overtimeImportsMetaMarkup({imports:{malstrinf:null,sm_forfait:null,personnel_hours:null}}).includes('nessun file importato'),'tipo mai importato indicato');
// Straordinario SM cumulato: riga dedicata nel prospetto mensile, asterisco e nota nell'incidenza.
assert.ok(/overtime-sm-ytd-row/.test(app)&&/\$\{smRow\}<\/tbody>/.test(app),'prospetto mensile: riga Store Manager · forfait');
assert.ok(/totalOt=months\.reduce\(\(n,x\)=>n\+overtimeNum\(x\.overtime_hours\),0\)\+\(sm\?overtimeNum\(sm\.hours\):0\)/.test(app),'totale del prospetto mensile comprende il cumulato SM');
const ph=readFileSync('assets/js/personnel-hours.js','utf8');
assert.ok(/x\.sm_longer_period\?'\*':''/.test(ph)&&/personnel-sm-note/.test(ph),'incidenza: asterisco e nota sul cumulato SM');
const imp=pick('async function importOvertimeFile(','async function importOvertimeFiles(');
const smPart=imp.slice(imp.indexOf("request('importStoreManagerOvertime'"),imp.indexOf('return true}'));
assert.ok(/if\(rep\.mine\)\{/.test(smPart)&&!/showModal\('Import straordinari SM',`<p><strong>Import completato\.<\/strong><\/p>\$\{rep\.html\}`\)/.test(smPart),'import SM: niente finestra per i soli punti vendita di altri distretti');
console.log('PASS: intestazione per tipo di file e import SM senza elenco di altri distretti');
