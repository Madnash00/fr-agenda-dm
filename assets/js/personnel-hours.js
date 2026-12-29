
/* Independent additive module: stays hidden until upgraded Apps Script supports personnel_hours. */
(function(){
 'use strict';
 const find=s=>document.querySelector(s);
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('it-IT').replace(/\s+/g,' ').trim();
 const storeKey=v=>norm(v).replace(/FIORELLA RUBINO|FIORELLA|RUBINO/g,' ').replace(/[^A-Z0-9]+/g,' ').replace(/\s+/g,' ').trim();
 /* Il nome del punto vendita non e' uniforme fra i file aziendali: la riconduzione
    all'anagrafica e' condivisa con gli altri due import (agendaResolveStoreName in
    app.js), cosi' le tre importazioni agganciano i negozi con la stessa regola. */
 const canonicalStoreName=(name,code)=>
  typeof window.agendaResolveStoreName==='function'?window.agendaResolveStoreName(name,code):name;
 const round=x=>Math.round(x*100)/100;
 function encodeFile(bytes){
  if(bytes.length>18500000)throw Error('Dimensione massima XLSX: 18 MB.');
  const chunks=[];for(let i=0;i<bytes.length;i+=24576)chunks.push(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return btoa(chunks.join(''));
 }
 window.agendaPersonnelBase64=encodeFile;
 async function parseWorkbook(file,periodYear,allowedMonths){
  await ensureXlsx();
  // DB YTD is the monthly, employee-level source (including months excluded from the report).
  // The VENDITRICE pivot is cumulative and must never be used for a partial-year comparison.
  /* Lettura veloce (15/12/2026): solo il foglio DB YTD, in modalita' "dense" e senza
     formati/stili/formule. Le righe vuote in coda al foglio (oltre 480.000 nel file aziendale)
     non vengono nemmeno create: lettura e analisi passano da ~17 s a ~5 s. */
  const workbook=XLSX.read(await file.arrayBuffer(),{type:'array',sheets:['DB YTD'],dense:true,cellFormula:false,cellHTML:false,cellText:false,cellStyles:false,cellNF:false,cellDates:false});
  const sheetName=Object.keys(workbook.Sheets||{}).find(k=>norm(k)==='DB YTD');
  if(!sheetName)throw Error('Nel file manca il foglio DB YTD con le ore del singolo mese.');
  const sheet=workbook.Sheets[sheetName];
  /* Si legge tutto il foglio (colonne A:P). Il filtro automatico del file (_FilterDatabase)
     non delimita i dati: le righe di un mese aggiunte in coda restano fuori dal suo intervallo
     (file del 15/12/2026: filtro fino alla riga 127.948, novembre dalla 127.949). */
  const dense=Array.isArray(sheet)?sheet:(Array.isArray(sheet['!data'])?sheet['!data']:null);
  let matrix;
  if(dense){
   matrix=[];
   for(let r=0;r<dense.length;r++){const row=dense[r];if(!row)continue;const vals=new Array(16);let any=false;
    for(let c=0;c<16;c++){const cell=row[c],v=cell&&cell.v!==undefined&&cell.v!==null?cell.v:'';vals[c]=v;if(v!=='')any=true;}
    if(any)matrix.push(vals);}
  }else{
   const full=XLSX.utils.decode_range(sheet['!ref']||'A1:P1');
   matrix=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,blankrows:false,defval:'',range:{s:{r:0,c:0},e:{r:full.e.r,c:Math.min(full.e.c,15)}}});
  }
  const headerIndex=matrix.findIndex(row=>['MAGA','DESC','NOME','OREL','MESE','DATA'].every(h=>row.some(v=>norm(v)===h)));
  if(headerIndex<0)throw Error('Colonne MAGA, DESC, NOME, DATA, OREL e Mese mancanti nel foglio DB YTD.');
  const cols=matrix[headerIndex].map(norm);
  const codeCol=cols.indexOf('MAGA'),storeCol=cols.indexOf('DESC'),personCol=cols.indexOf('NOME');
  const hoursCol=cols.indexOf('OREL'),monthCol=cols.indexOf('MESE'),dateCol=cols.indexOf('DATA'),statusCol=cols.indexOf('STATUS'),cashCol=cols.indexOf('COMM');
  const monthNames=['GENNAIO','FEBBRAIO','MARZO','APRILE','MAGGIO','GIUGNO','LUGLIO','AGOSTO','SETTEMBRE','OTTOBRE','NOVEMBRE','DICEMBRE'];
  const totals=new Map(),monthsPresent=new Set(),monthsExcluded=new Set();
  for(const row of matrix.slice(headerIndex+1)){
    if(statusCol>=0&&norm(row[statusCol])!=='APERTO')continue;
    const store_name=String(row[storeCol]??'').trim(),store_code=String(row[codeCol]??'').trim();
    const employee_name=String(row[personCol]??'').trim();
    if(!store_name||!employee_name||!store_code||/TOTALE|GRAND TOTAL/i.test(employee_name))continue;
    const month=monthNames.indexOf(norm(row[monthCol]))+1;
    if(month<1)continue;
    const dateDigits=String(row[dateCol]??'').replace(/\D/g,'');
    let year=0,dateMonth=0;
    if(/^\d{6}$/.test(dateDigits)){year=2000+Number(dateDigits.slice(0,2));dateMonth=Number(dateDigits.slice(2,4));}
    else if(/^\d{8}$/.test(dateDigits)){year=Number(dateDigits.slice(0,4));dateMonth=Number(dateDigits.slice(4,6));}
    if(year!==periodYear||dateMonth!==month)continue;
    if(allowedMonths&&!allowedMonths.has(month)){monthsExcluded.add(month);continue;}
    monthsPresent.add(month);
    const raw=row[hoursCol],hours=typeof raw==='number'?raw:Number(String(raw??'').replace(',','.'));
    if(!Number.isFinite(hours))continue;
    const key=store_code.replace(/^0+/,'')+'|'+norm(employee_name);
    /* Codice cassa (COMM): serve all'ACTION PLAN per abbinare la venditrice al fatturato di Snowflake. */
    const cash=cashCol<0?'':String(row[cashCol]??'').trim();
    const old=totals.get(key);
    if(old&&cash&&!old.cashier_codes.includes(cash))old.cashier_codes.push(cash);
    if(old){old.work_hours+=hours;old.monthly_hours[month]=(old.monthly_hours[month]||0)+hours;}
    else totals.set(key,{store_name,store_code,employee_name,work_hours:hours,monthly_hours:{[month]:hours},cashier_codes:cash?[cash]:[]});
  }
  /* 21/12/2026: si leggono tutti i mesi del file; il confronto con gli straordinari si fa alla lettura, per negozio. */
  const throughMonth=Math.max(0,...monthsPresent),expected=allowedMonths?[...allowedMonths]:Array.from({length:throughMonth},(_,i)=>i+1);
  const missing=expected.filter(m=>!monthsPresent.has(m)).sort((a,b)=>a-b);
  if(missing.length)throw Error('Il file non contiene ore lavorate per i mesi '+missing.map(m=>monthNames[m-1]).join(', ')+'/'+periodYear+'.');
  const rows=[...totals.values()].map(r=>({...r,store_name:canonicalStoreName(r.store_name,r.store_code),work_hours:round(r.work_hours),monthly_hours:Object.fromEntries(Object.entries(r.monthly_hours).map(([m,h])=>[m,round(h)]))}));
  if(!rows.length||rows.length>7500)throw Error('Numero dipendenti aggregati non valido (1–7.500): '+rows.length+'.');
  if(rows.some(r=>r.work_hours<0))throw Error('Sono presenti ore lavorate negative dopo la somma mensile.');
  /* Copia di archivio: le ore mensili estratte (CSV, poche centinaia di KB) al posto dei 16 MB
     del file originale, che rendevano l'invio ad Apps Script lento fino al timeout. */
  const csvCell=v=>{const t=String(v??'');return /[;"\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
  const csv=['MAGA;DESC;NOME;MESE;OREL'];
  [...totals.values()].forEach(r=>Object.keys(r.monthly_hours).sort((a,b)=>a-b).forEach(m=>csv.push([r.store_code,r.store_name,r.employee_name,m,round(r.monthly_hours[m])].map(csvCell).join(';'))));
  return {rows,monthsExcluded:[...monthsExcluded].sort((a,b)=>a-b),monthNames,throughMonth,archiveCsv:csv.join('\n')};
 }
async function handleImport(file){
  if(!file||currentUser?.role!=='ADMIN')return;
  const btn=find('#importPersonnelHoursBtn');
  if(!/\.xlsx$/i.test(file.name)||file.size>18500000){toast('Seleziona un XLSX inferiore a 18 MB.',true);return;}
  if(btn){btn.disabled=true;btn.textContent='Verifico il periodo degli straordinari…';}
  try{
   // Always check the entire district, regardless of the store currently selected in the report.
   /* 21/12/2026: l'ordine degli import non conta. Le ore si salvano mese per mese per tutti i
      negozi riconosciuti; il confronto con gli straordinari (solo i mesi presenti per lo stesso
      negozio) si ricalcola da solo a ogni nuovo import di qualunque DM. L'anno e' quello
      dell'ultimo import straordinari, altrimenti l'anno in corso. */
   const check=await window.agendaCloudApi.request('getGlobalImportOvertimePeriods',{__force:true});
   const periods=(check?.periods||[]).filter(k=>/^20\d{2}-\d{2}$/.test(k)).sort().reverse();
   const year=periods.length?Number(periods[0].slice(0,4)):new Date().getFullYear();
   if(btn)btn.textContent='Analizzo le ore mensili del file…';
   const parsed=await parseWorkbook(file,year,null),rows=parsed.rows;
   if(!parsed.throughMonth)throw Error('Il file non contiene ore lavorate per il '+year+'.');
   const latest={year,month:parsed.throughMonth};
   const excluded='';
   const message='Importare '+rows.length+' dipendenti (ore da GENNAIO a '+parsed.monthNames[latest.month-1]+' '+latest.year+')? Per ogni negozio il confronto usa solo i mesi in cui ci sono straordinari dello stesso negozio: se il file straordinari arriva dopo, il confronto si aggiorna da solo per tutti i DM, gli RM e i negozi.'
    +'\nSu Drive viene archiviato il dettaglio delle ore mensili estratte; il precedente YTD sarà sostituito solo per i negozi riconosciuti, distribuiti ai rispettivi DM.';
   if(!confirm(message))return;
   if(btn)btn.textContent='Salvo le ore…';
   const result=await window.agendaCloudApi.request('importPersonnelWorkHoursYtd',{year:latest.year,through_month:latest.month,rows,source_filename:file.name,archive_csv:parsed.archiveCsv,__timeout:300000});
   if(!Number(result?.imported_rows))throw Error('Salvataggio non confermato: nessuna riga importata.');
   await loadOvertimeCheck(true);
   const missing=result.unmatched_stores||[];
   toast('Ore personale: '+result.imported_rows+' dipendenti importati, fino a '+parsed.monthNames[latest.month-1]+' '+latest.year+(missing.length?' · '+missing.length+' negozi non associati':''),!!missing.length);
   if(missing.length)showModal('Negozi non associati','<p>Questi negozi non sono stati associati in modo univoco a un DM della catena:</p><p>'+missing.map(esc).join(', ')+'</p>');
  }catch(e){toast(e.message||'Impossibile importare le ore personale.',true);}
  finally{if(btn){btn.disabled=false;btn.textContent='IMPORTA ORE PERSONALE';}}
 }
function render(){
  const button=find('#importPersonnelHoursBtn'),panel=find('#personnelIncidencePanel'),host=find('#personnelIncidenceContent');
  if(!button||!panel||!host)return;
  const data=overtimeCheckCache?.personnel_hours,ready=currentUser?.role==='ADMIN';
  button.classList.toggle('personnel-ready',ready);panel.classList.toggle('personnel-ready',ready);
  if(!ready)return;
  if(!data||typeof data.available!=='boolean'){host.innerHTML='<div class="empty">Il report delle ore lavorate non è disponibile al momento. Puoi comunque utilizzare IMPORTA ORE PERSONALE.</div>';return;}
  if(!data.available){host.innerHTML='<div class="empty">Non sono state ancora importate ore lavorate YTD. Utilizza IMPORTA ORE PERSONALE.</div>';return;}
  const fmt=x=>Number(x||0).toLocaleString('it-IT',{maximumFractionDigits:2});
  const fmt2=x=>Number(x).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fmtPct=x=>x===null||x===undefined?'N/D':fmt2(x)+'%';
  const budget=Number.isFinite(Number(data.budget_pct))?Number(data.budget_pct):2;
  const formatBudget=budget.toLocaleString('it-IT',{maximumFractionDigits:2})+'%';
  const state=x=>x===null||x===undefined?'na':Number(x)>budget?'over':'ok';
  const missing=(data.months_missing||[]).map(m=>String(m).padStart(2,'0')).join(', ');
  const info=data.coverage_complete?'Gennaio–'+String(data.through_month).padStart(2,'0')+'/'+data.year+' · Budget '+formatBudget+'.':'Confronto incompleto: mancano gli straordinari dei mesi '+missing+'. Incidenze non calcolate.';
  const smMonth=m=>['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][Number(m)-1]+' '+data.year;
  /* Straordinario SM cumulato a un mese successivo alle ore lavorate: incluso e segnalato con l'asterisco. */
  const smLonger=(data.sm_longer_through_months||[]).map(smMonth),smNote=smLonger.length?'<p class="personnel-sm-note">* Straordinario Store Manager dal file FIORELLA_Std_Forf, cumulato fino a '+esc(smLonger.join(', '))+': copre un periodo più lungo delle ore lavorate (fino a '+esc(smMonth(data.through_month))+'). Per un confronto omogeneo importa il FIORELLA_Std_Forf di '+esc(smMonth(data.through_month))+' oppure le ORE PERSONALE aggiornate.</p>':'';
  const employee=overtimeCheckCache?.scope==='STORE',sourceRows=(employee?data.employees:data.stores)||[],rows=employee?sourceRows.filter(x=>Number(x.work_hours)!==0):sourceRows;
  const head='<thead><tr>'+(employee?'<th>Venditrice</th>':'<th>Codice</th><th>Negozio</th>')+'<th class="num">Ore lavorate</th><th class="num">Straordinario</th><th class="num">Incidenza</th><th class="num">Scostamento da BDG</th></tr></thead>';
  const body=rows.map(x=>{
   const over=x.excess_pp!==null&&x.excess_pp!==undefined&&x.excess_pp>0;
   const diff=x.excess_pp===null||x.excess_pp===undefined?'N/D':(x.excess_pp>0?'+':'')+fmt2(x.excess_pp)+' pp';
   return '<tr'+(over?' class="personnel-over-row"':'')+'>'+(employee?'<td><strong>'+esc(x.employee_name)+'</strong></td>':'<td>'+esc(x.store_code||'—')+'</td><td><strong>'+esc(x.store_name||'—')+'</strong></td>')+'<td class="num">'+esc(fmt(x.work_hours))+'</td><td class="num"'+(x.sm_through_month?' title="Straordinario Store Manager dal file FIORELLA_Std_Forf, cumulato fino a '+esc(smMonth(x.sm_through_month))+'"':'')+'>'+esc(fmt(x.overtime_hours))+(x.sm_longer_period?'*':'')+'</td><td class="num"><span class="personnel-rate '+state(x.incidence_pct)+'">'+esc(fmtPct(x.incidence_pct))+'</span></td><td class="num'+(over?' personnel-excess':'')+'">'+esc(diff)+'</td></tr>';
  }).join('');
  host.innerHTML='<div class="personnel-budget'+(data.coverage_complete?'':' warn')+'">'+esc(info)+' · Origine: '+esc(data.source_filename||'—')+'</div>'+(rows.length?'<table class="data-table overtime-table personnel-incidence-table">'+head+'<tbody>'+body+'</tbody></table>'+smNote:'<div class="empty">Non sono disponibili dipendenti o negozi nel periodo.</div>');
 }
 const button=find('#importPersonnelHoursBtn'),picker=find('#personnelHoursFile');
 if(button&&picker){
  button.addEventListener('click',()=>picker.click());
  picker.addEventListener('change',()=>{const file=picker.files[0];picker.value='';if(file)handleImport(file)});
 }
 const originalRender=renderOvertimeCheck;
 renderOvertimeCheck=function(){const result=originalRender.apply(this,arguments);const meta=find('#overtimeMeta');if(meta)for(const span of meta.querySelectorAll('span')){if(span.querySelector('strong')?.textContent.trim()==='Periodo disponibile:')span.classList.add('overtime-period-emphasis');}render();return result;};
})();
