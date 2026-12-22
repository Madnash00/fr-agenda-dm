/* BRIEFING (21/12/2026)
   Sezione sotto ACTION PLAN, per NEGOZIO e DM.
   - NEGOZIO: clic su un giorno libero -> "Vuoi effettuare un briefing col team in questa
     data?" OK = prenotato (ROSSO). Clic su un rosso -> modifica data, cancella o briefing
     effettuato (maschera: data, persone presenti, temi trattati, note) -> VERDE.
   - DM: stessa vista a calendario sui propri negozi, pop-up al passaggio del cursore con
     chi ha prenotato o effettuato, analisi del mese/anno con i negozi mancanti, storico
     dei resoconti da leggere e commentare.
   - Resoconto in PDF con il modello Fiorella Rubino (stesso motore del PDF Action Plan).
   Dati: backend V53 (getBriefings, createBriefing, updateBriefingDate, deleteBriefing,
   completeBriefing, commentBriefing). */
'use strict';
const BF_MONTHS=['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const BF_WEEK=['L','M','M','G','V','S','D'];
let briefingData=null,briefingLoadSeq=0,briefingControlsReady=false,briefingBusy=false,briefingMonth=null;
function bfIsStore(){return currentUser?.role==='STORE'}
function bfIsDm(){return currentUser?.role==='ADMIN'}
function bfToday(){return isoDate(new Date())}
function bfYear(){const v=Number($('#briefingYear')?.value);return v||new Date().getFullYear()}
function bfLongDate(d){const x=parseDate(String(d||'').slice(0,10));if(isNaN(x.getTime()))return '—';const s=x.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1)}
function bfShortDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:'—'}
function bfDateTime(v){const t=Date.parse(String(v||''));return Number.isFinite(t)?new Date(t).toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'})+' '+new Date(t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):''}
function bfPeople(s){return String(s||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean)}
function bfLines(s){return String(s||'').split(/\n+/).map(x=>x.replace(/^[\s•\-–*·]+/,'').trim()).filter(Boolean)}
function bfStoreFilter(){return bfIsDm()?String($('#briefingStoreFilter')?.value||''):''}
function bfAll(){return Array.isArray(briefingData?.briefings)?briefingData.briefings:[]}
function bfVisible(){const f=bfStoreFilter();return bfAll().filter(b=>!f||b.store_id===f)}
function bfStores(){const s=Array.isArray(briefingData?.stores)&&briefingData.stores.length?briefingData.stores:(app?.stores||[]).filter(x=>!!x.active&&!x.hidden_for_me).map(x=>({store_id:String(x.id||x.store_id),name:String(x.name||'')}));return s}
/* 21/12/2026: un resoconto commentato dal DM e' chiuso, il negozio non lo modifica piu'. */
function bfLocked(b){if(!b||b.status!=='DONE')return false;if(typeof b.locked==='boolean')return b.locked;return (b.comments||[]).length>0}
function bfById(id){return bfAll().find(b=>b.briefing_id===String(id))}
function bfStoreLabel(b){return b.store_name||bfStores().find(s=>s.store_id===b.store_id)?.name||'Negozio'}

function initBriefingControls(){
 const ys=$('#briefingYear');
 if(ys&&!ys.options.length){const y=new Date().getFullYear();ys.innerHTML=[y-2,y-1,y,y+1].map(v=>`<option value="${v}" ${v===y?'selected':''}>${v}</option>`).join('')}
 if(briefingControlsReady)return;briefingControlsReady=true;
 ys?.addEventListener('change',()=>{briefingMonth=null;loadBriefings()});
 $('#briefingStoreFilter')?.addEventListener('change',renderBriefings);
 $('#briefingReloadBtn')?.addEventListener('click',()=>loadBriefings(true));
 const cal=$('#briefingCalendar');
 cal?.addEventListener('click',e=>{const d=e.target.closest('[data-bf-date]');if(d)bfDayClick(d.dataset.bfDate)});
 cal?.addEventListener('pointerover',bfShowTip);cal?.addEventListener('pointerout',e=>{if(!e.relatedTarget||!e.relatedTarget.closest?.('[data-bf-date]'))bfHideTip()});
 cal?.addEventListener('scroll',bfHideTip,{passive:true});
 $('#briefingHistory')?.addEventListener('click',e=>{const o=e.target.closest('[data-bf-open]'),p=e.target.closest('[data-bf-pdf]');if(o)bfOpenReport(o.dataset.bfOpen);if(p)bfDownloadPdf(p.dataset.bfPdf,p)});
 $('#briefingAnalysis')?.addEventListener('change',e=>{if(e.target.id==='briefingMonth'){briefingMonth=e.target.value;renderBriefingAnalysis()}});
}
async function loadBriefings(force=false){
 const seq=++briefingLoadSeq,year=bfYear();
 if(!briefingData||briefingData.year!==year)$('#briefingCalendar').innerHTML='<div class="empty">Caricamento briefing…</div>';
 try{const d=await window.agendaCloudApi.request('getBriefings',{year,__force:!!force});if(seq!==briefingLoadSeq)return;briefingData={...d,year};renderBriefings()}
 catch(err){if(seq!==briefingLoadSeq)return;$('#briefingCalendar').innerHTML=`<div class="empty">Briefing non disponibili: ${esc(err?.message||'errore')}</div>`}
}
function renderBriefings(){
 if(!briefingData)return;
 const sel=$('#briefingStoreFilter');
 if(sel&&bfIsDm()){const cur=sel.value;sel.innerHTML='<option value="">Tutti i negozi</option>'+bfStores().map(s=>`<option value="${esc(s.store_id)}">${esc(s.name)}</option>`).join('');sel.value=bfStores().some(s=>s.store_id===cur)?cur:''}
 $('#briefingCalendarTitle').textContent='Calendario briefing '+bfYear();
 $('#briefingCalendarHint').textContent=bfIsStore()?'Clicca su un giorno per prenotare un briefing col team. Clicca su un giorno rosso per spostarlo, cancellarlo o registrare il briefing effettuato.':'Rosso: briefing prenotato. Verde: briefing effettuato. Passa con il cursore su un giorno per vedere i negozi; clicca per aprire i resoconti.';
 $$('#page-briefing .admin-only').forEach(x=>x.classList.toggle('hidden',!bfIsDm()));
 renderBriefingAnalysis();renderBriefingCalendar();renderBriefingHistory();
}
function bfByDate(){const m=new Map();bfVisible().forEach(b=>{const k=b.briefing_date;if(!m.has(k))m.set(k,[]);m.get(k).push(b)});return m}
function renderBriefingCalendar(){
 const year=bfYear(),map=bfByDate(),today=bfToday();
 const months=BF_MONTHS.map((name,mi)=>{
  const first=new Date(year,mi,1),days=new Date(year,mi+1,0).getDate(),offset=(first.getDay()+6)%7;let planned=0,done=0;
  const cells=[];for(let i=0;i<offset;i++)cells.push('<span class="bf-day bf-empty" aria-hidden="true"></span>');
  for(let d=1;d<=days;d++){
   const date=isoDate(new Date(year,mi,d)),list=map.get(date)||[],nd=list.filter(b=>b.status==='DONE').length,np=list.length-nd,dow=(offset+d-1)%7;planned+=np;done+=nd;
   const st=nd&&np?'mixed':nd?'done':np?'planned':'',hol=itHolidayName(new Date(year,mi,d));
   const label=bfLongDate(date)+(st==='done'?' · briefing effettuato':st==='planned'?' · briefing prenotato':st==='mixed'?' · briefing prenotati ed effettuati':'')+(hol?' · '+hol:'');
   cells.push(`<button type="button" class="bf-day ${st} ${date===today?'today':''} ${dow===6||hol?'holiday':''} ${date<today?'past':''}" data-bf-date="${date}" aria-label="${esc(label)}">${d}${list.length>1?`<small class="bf-count">${list.length}</small>`:''}</button>`);
  }
  const sum=planned||done?`<span class="bf-month-sum">${done?`<b class="done">${done}</b>`:''}${planned?`<b class="planned">${planned}</b>`:''}</span>`:'';
  return `<section class="bf-month"><header><h4>${name}</h4>${sum}</header><div class="bf-week">${BF_WEEK.map(w=>`<span>${w}</span>`).join('')}</div><div class="bf-grid">${cells.join('')}</div></section>`;
 });
 $('#briefingCalendar').innerHTML=months.join('');
}
function renderBriefingHistory(){
 const done=bfVisible().filter(b=>b.status==='DONE').sort((a,b)=>b.briefing_date.localeCompare(a.briefing_date)||bfStoreLabel(a).localeCompare(bfStoreLabel(b)));
 const host=$('#briefingHistory');
 if(!done.length){host.innerHTML=`<div class="empty">Nessun briefing effettuato nel ${bfYear()}.</div>`;return}
 host.innerHTML=done.map(b=>{const d=parseDate(b.briefing_date),people=bfPeople(b.attendees).length,topics=bfLines(b.topics),c=b.comments?.length||0;
  return `<article class="bf-hist-row"><div class="bf-hist-date"><b>${String(d.getDate()).padStart(2,'0')}</b><span>${esc(BF_MONTHS[d.getMonth()].slice(0,3))} ${d.getFullYear()}</span></div>
   <div class="bf-hist-main">${bfIsDm()?`<strong>${esc(bfStoreLabel(b))}</strong>`:''}<span class="bf-hist-topics">${esc(topics.slice(0,2).join(' · ')||'—')}${topics.length>2?' …':''}</span><small>${people} ${people===1?'presente':'presenti'}${b.completed_by?' · compilato da '+esc(b.completed_by):''}</small></div>
   <div class="bf-hist-meta">${c?`<span class="bf-comment-badge" title="Commenti del DM">${c} ${c===1?'commento':'commenti'}</span>`:bfIsDm()?'<span class="bf-comment-badge none">Da commentare</span>':''}</div>
   <div class="bf-hist-actions"><button type="button" class="btn small" data-bf-open="${esc(b.briefing_id)}">Apri</button><button type="button" class="btn small" data-bf-pdf="${esc(b.briefing_id)}">PDF</button></div></article>`}).join('');
}
function renderBriefingAnalysis(){
 const host=$('#briefingAnalysis');if(!host)return;if(!bfIsDm()){host.innerHTML='';return}
 const year=bfYear(),now=new Date();if(briefingMonth===null)briefingMonth=year===now.getFullYear()?String(now.getMonth()+1):'';
 const m=Number(briefingMonth)||0,stores=bfStores(),today=bfToday();
 const inPeriod=b=>{const d=b.briefing_date;return d.slice(0,4)===String(year)&&(!m||Number(d.slice(5,7))===m)};
 const rows=bfAll().filter(inPeriod),booked=new Set(rows.map(b=>b.store_id)),done=new Set(rows.filter(b=>b.status==='DONE').map(b=>b.store_id));
 const n=stores.length,pct=x=>n?Math.round(x/n*100):0,missing=stores.filter(s=>!booked.has(s.store_id)),onlyBooked=stores.filter(s=>booked.has(s.store_id)&&!done.has(s.store_id));
 const overdue=rows.filter(b=>b.status==='PLANNED'&&b.briefing_date<today).sort((a,b)=>a.briefing_date.localeCompare(b.briefing_date));
 const period=m?BF_MONTHS[m-1]+' '+year:'Anno '+year;
 const kpi=(cls,label,val,sub)=>`<div class="bf-kpi ${cls}"><span>${label}</span><b>${val}</b><small>${sub}</small></div>`;
 host.innerHTML=`<div class="bf-analysis-head"><div><h3>Analisi briefing · ${esc(period)}</h3><p class="muted">Negozi che hanno prenotato o effettuato almeno un briefing nel periodo, sul totale dei propri negozi.</p></div>
  <label>Mese<select id="briefingMonth"><option value="">Tutto l’anno</option>${BF_MONTHS.map((x,i)=>`<option value="${i+1}" ${String(i+1)===String(briefingMonth)?'selected':''}>${x}</option>`).join('')}</select></label></div>
  <div class="bf-kpis">${kpi('','Negozi',n,'nel perimetro')}${kpi('planned','Hanno prenotato',booked.size,pct(booked.size)+'% del totale')}${kpi('done','Hanno effettuato',done.size,pct(done.size)+'% del totale')}${kpi(missing.length?'alert':'ok','Senza briefing',missing.length,pct(missing.length)+'% del totale')}</div>
  <div class="bf-bar" role="img" aria-label="Effettuati ${pct(done.size)}%, solo prenotati ${pct(onlyBooked.length)}%, mancanti ${pct(missing.length)}%"><i class="done" style="width:${pct(done.size)}%"></i><i class="planned" style="width:${pct(onlyBooked.length)}%"></i></div>
  ${missing.length?`<div class="bf-alert"><b>Negozi senza briefing · ${esc(period)}</b><div class="bf-chips">${missing.map(s=>`<span>${esc(s.name)}</span>`).join('')}</div></div>`:`<div class="bf-alert ok"><b>Tutti i negozi hanno almeno un briefing nel periodo.</b></div>`}
  ${overdue.length?`<div class="bf-alert warn"><b>Prenotati con data passata, ancora senza resoconto</b><div class="bf-chips">${overdue.map(b=>`<span>${esc(bfStoreLabel(b))} · ${bfShortDate(b.briefing_date)}</span>`).join('')}</div></div>`:''}`;
}

/* --- pop-up al passaggio del cursore --- */
function bfShowTip(e){
 if(e.pointerType&&e.pointerType!=='mouse')return;const el=e.target.closest?.('[data-bf-date]');if(!el){bfHideTip();return}
 const list=bfByDate().get(el.dataset.bfDate)||[];if(!list.length){bfHideTip();return}
 let tip=$('#briefingTip');if(!tip){tip=document.createElement('div');tip.id='briefingTip';tip.className='bf-tip hidden';tip.setAttribute('role','tooltip');document.body.appendChild(tip)}
 tip.innerHTML=`<b>${esc(bfLongDate(el.dataset.bfDate))}</b>`+list.map(b=>b.status==='DONE'?`<span class="done"><i></i>${bfIsDm()?esc(bfStoreLabel(b))+' · ':''}Effettuato · ${bfPeople(b.attendees).length} presenti${b.completed_by?' · '+esc(b.completed_by):''}</span>`:`<span class="planned"><i></i>${bfIsDm()?esc(bfStoreLabel(b))+' · ':''}Prenotato${b.planned_by?' da '+esc(b.planned_by):''}</span>`).join('');
 tip.classList.remove('hidden');const r=el.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight;
 let x=r.left+r.width/2-tw/2,y=r.top-th-8;if(y<8)y=r.bottom+8;x=Math.max(8,Math.min(innerWidth-tw-8,x));tip.style.left=x+'px';tip.style.top=y+'px';
}
function bfHideTip(){$('#briefingTip')?.classList.add('hidden')}

/* --- interazioni --- */
function bfDayClick(date){
 bfHideTip();if(briefingBusy)return;const list=bfByDate().get(date)||[];
 if(bfIsStore()){
  if(!list.length){if(date.slice(0,4)!==String(bfYear()))return;bfAskCreate(date);return}
  const b=list[0];if(b.status==='DONE')bfOpenReport(b.briefing_id);else bfAskAction(b);return;
 }
 if(!list.length)return;
 if(list.length===1&&list[0].status==='DONE'){bfOpenReport(list[0].briefing_id);return}
 /* un solo prenotato o piu' briefing: elenco del giorno con Apri / Elimina */
 showModal('Briefing · '+bfLongDate(date),`<div class="bf-day-list">${list.sort((a,b)=>bfStoreLabel(a).localeCompare(bfStoreLabel(b))).map(b=>`<div class="bf-day-item ${b.status==='DONE'?'done':'planned'}"><i></i><div><b>${esc(bfStoreLabel(b))}</b><small>${b.status==='DONE'?'Effettuato · '+bfPeople(b.attendees).length+' presenti':'Prenotato'+(b.planned_by?' da '+esc(b.planned_by):'')}</small></div><span class="bf-day-btns">${b.status==='DONE'?`<button type="button" class="btn small" data-bf-open-modal="${esc(b.briefing_id)}">Apri</button>`:''}<button type="button" class="btn small danger" data-bf-del-modal="${esc(b.briefing_id)}">Elimina</button></span></div>`).join('')}</div>`);
 $$('[data-bf-open-modal]').forEach(x=>x.onclick=()=>bfOpenReport(x.dataset.bfOpenModal));
 $$('[data-bf-del-modal]').forEach(x=>x.onclick=()=>{const it=bfById(x.dataset.bfDelModal);if(it)bfAskDmDelete(it)});
}
async function bfRun(action,payload,okMsg,btn){
 if(briefingBusy)return null;briefingBusy=true;const old=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Salvataggio…'}
 try{const r=await window.agendaCloudApi.request(action,payload);toast(okMsg);closeModal();await loadBriefings(true);return r}
 catch(err){toast(err?.message||'Operazione non riuscita',true);return null}
 finally{briefingBusy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=old}}
}
function bfAskCreate(date){
 showModal('Nuovo briefing',`<div class="bf-confirm"><p class="bf-question">Vuoi effettuare un briefing col team in questa data?</p><p class="bf-date-big">${esc(bfLongDate(date))}</p><div class="bf-actions"><button type="button" class="btn" data-bf-cancel>ANNULLA</button><button type="button" class="btn primary" data-bf-ok>OK</button></div></div>`);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('[data-bf-ok]').onclick=e=>bfRun('createBriefing',{briefing_date:date},'Briefing prenotato',e.currentTarget);
}
function bfAskAction(b){
 showModal('Briefing prenotato',`<div class="bf-confirm"><p class="bf-date-big">${esc(bfLongDate(b.briefing_date))}</p><p class="bf-question">Cosa vuoi fare?</p><div class="bf-choice"><button type="button" class="btn" data-bf-move>Modifica data briefing</button><button type="button" class="btn danger" data-bf-del>Cancella briefing</button><button type="button" class="btn primary" data-bf-done>Briefing effettuato</button></div><div class="bf-actions"><button type="button" class="btn" data-bf-cancel>ANNULLA</button></div></div>`);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('[data-bf-move]').onclick=()=>bfAskMove(b);
 $('[data-bf-del]').onclick=()=>bfAskDelete(b);
 $('[data-bf-done]').onclick=()=>bfOpenForm(b);
}
function bfAskMove(b){
 showModal('Modifica data briefing',`<form class="bf-form" id="bfMoveForm"><label>Nuova data<input type="date" name="d" value="${esc(b.briefing_date)}" required></label><div class="bf-actions"><button type="button" class="btn" data-bf-cancel>ANNULLA</button><button type="submit" class="btn primary">Salva</button></div></form>`);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('#bfMoveForm').onsubmit=e=>{e.preventDefault();const d=e.target.d.value;if(!d)return;bfRun('updateBriefingDate',{briefing_id:b.briefing_id,briefing_date:d},'Data del briefing aggiornata',e.submitter||e.target.querySelector('[type=submit]'))};
}
function bfAskDelete(b){
 showModal('Cancella briefing',`<div class="bf-confirm"><p class="bf-question">Cancellare il briefing di ${esc(bfLongDate(b.briefing_date))}?</p><div class="bf-actions"><button type="button" class="btn" data-bf-cancel>ANNULLA</button><button type="button" class="btn danger" data-bf-ok>Cancella</button></div></div>`);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('[data-bf-ok]').onclick=e=>bfRun('deleteBriefing',{briefing_id:b.briefing_id},'Briefing cancellato',e.currentTarget);
}
/* DM: elimina un briefing del negozio (prenotato o effettuato), con conferma. */
function bfAskDmDelete(b){
 showModal('Elimina briefing',`<div class="bf-confirm"><p class="bf-question">Eliminare il briefing di ${esc(bfStoreLabel(b))} del ${esc(bfLongDate(b.briefing_date))}?</p><p class="bf-date-big">${b.status==='DONE'?'Il resoconto e i commenti non saranno più visibili al negozio e al DM.':'La prenotazione sparirà dal calendario del negozio.'}</p><div class="bf-actions"><button type="button" class="btn" data-bf-cancel>ANNULLA</button><button type="button" class="btn danger" data-bf-ok>Elimina</button></div></div>`);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('[data-bf-ok]').onclick=e=>bfRun('deleteBriefing',{briefing_id:b.briefing_id},'Briefing eliminato',e.currentTarget);
}
function bfOpenForm(b){
 if(bfLocked(b)){toast('Resoconto già commentato dal DM: non è più modificabile.',true);return}
 const edit=b.status==='DONE';
 showModal(edit?'Modifica resoconto briefing':'Briefing effettuato',`<form class="bf-form" id="bfDoneForm">
  <label>Data briefing<input type="date" name="d" value="${esc(b.briefing_date)}" required></label>
  <label>Persone presenti<textarea name="a" rows="3" maxlength="2000" required placeholder="Nomi delle persone presenti, separati da virgola o uno per riga">${esc(b.attendees||'')}</textarea></label>
  <label>Temi trattati<textarea name="t" rows="5" maxlength="4000" required placeholder="Un tema per riga">${esc(b.topics||'')}</textarea></label>
  <label>Note<textarea name="n" rows="4" maxlength="4000" placeholder="Accordi presi, azioni, prossimi passi">${esc(b.notes||'')}</textarea></label>
  <div class="bf-actions"><button type="button" class="btn" data-bf-cancel>ANNULLA</button><button type="submit" class="btn primary">Salva briefing</button></div></form>`,true);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('#bfDoneForm').onsubmit=e=>{e.preventDefault();const f=e.target;if(!f.a.value.trim()||!f.t.value.trim()){toast('Compila persone presenti e temi trattati',true);return}
  bfRun('completeBriefing',{briefing_id:b.briefing_id,briefing_date:f.d.value,attendees:f.a.value,topics:f.t.value,notes:f.n.value},edit?'Resoconto aggiornato':'Briefing effettuato: registrato',e.submitter||f.querySelector('[type=submit]'))};
}
function bfOpenReport(id){
 const b=bfById(id);if(!b){toast('Briefing non disponibile',true);return}
 const people=bfPeople(b.attendees),topics=bfLines(b.topics),comments=b.comments||[];
 showModal('Briefing · '+(bfIsDm()?bfStoreLabel(b)+' · ':'')+bfShortDate(b.briefing_date),`<div class="bf-report">
  <div class="bf-report-head"><span class="bf-pill done">Effettuato</span><b>${esc(bfLongDate(b.briefing_date))}</b><small>${esc(bfStoreLabel(b))}${b.completed_by?' · compilato da '+esc(b.completed_by):''}${b.completed_at?' il '+esc(bfDateTime(b.completed_at)):''}</small></div>
  ${bfIsStore()&&bfLocked(b)?'<p class="bf-locked">Resoconto commentato dal DM: non è più modificabile.</p>':''}${bfIsStore()&&b.reopened?`<p class="bf-locked open">${esc(b.reopened_by||'Il DM')} ha riaperto la modifica del resoconto: dopo il salvataggio tornerà chiuso.</p>`:''}${bfIsDm()&&b.reopened?`<p class="bf-locked open">Modifica riaperta al negozio${b.reopened_at?' il '+esc(bfDateTime(b.reopened_at)):''}: si richiude al prossimo salvataggio del negozio o al tuo prossimo commento.</p>`:''}
  <section><h4>Persone presenti · ${people.length}</h4><div class="bf-chips people">${people.map(p=>`<span>${esc(p)}</span>`).join('')||'<em>—</em>'}</div></section>
  <section><h4>Temi trattati</h4><ol class="bf-topics">${topics.map(t=>`<li>${esc(t)}</li>`).join('')||'<li>—</li>'}</ol></section>
  <section><h4>Note</h4><p class="bf-notes">${esc(b.notes||'—')}</p></section>
  <section class="bf-comments"><h4>Commenti del DM${comments.length?' · '+comments.length:''}</h4>${comments.map(c=>`<div class="bf-comment"><b>${esc(c.by||'DM')}</b><small>${esc(bfDateTime(c.at))}</small><p>${esc(c.text)}</p>${bfIsDm()?bfMailLine(c):''}</div>`).join('')||'<p class="muted">Nessun commento.</p>'}
   ${bfIsDm()?`<form id="bfCommentForm" class="bf-form"><label>Aggiungi un commento<textarea name="c" rows="3" maxlength="2000" required placeholder="Il tuo commento al resoconto"></textarea></label><div class="bf-actions"><button type="submit" class="btn primary">Pubblica commento</button></div></form>`:''}</section>
  <div class="bf-actions">${bfIsDm()?`<button type="button" class="btn danger" data-bf-dm-del>Elimina briefing</button>${bfLocked(b)?'<button type="button" class="btn" data-bf-reopen>Riapri modifica al negozio</button>':''}`:''}<button type="button" class="btn" data-bf-pdf-modal>Scarica PDF</button>${bfIsStore()&&!bfLocked(b)?'<button type="button" class="btn" data-bf-edit>Modifica resoconto</button>':''}<button type="button" class="btn primary" data-bf-cancel>Chiudi</button></div></div>`,true);
 $('[data-bf-cancel]').onclick=()=>closeModal();
 $('[data-bf-pdf-modal]').onclick=e=>bfDownloadPdf(b.briefing_id,e.currentTarget);
 const ed=$('[data-bf-edit]');if(ed)ed.onclick=()=>bfOpenForm(b);
 const ro=$('[data-bf-reopen]');if(ro)ro.onclick=async e=>{const r=await bfRun('reopenBriefing',{briefing_id:b.briefing_id},'Modifica del resoconto riaperta al negozio',e.currentTarget);if(r)bfOpenReport(b.briefing_id)};
 const dd=$('[data-bf-dm-del]');if(dd)dd.onclick=()=>bfAskDmDelete(b);
 const cf=$('#bfCommentForm');if(cf)cf.onsubmit=e=>{e.preventDefault();const t=e.target.c.value.trim();if(t)bfPublishComment(b,t,e.submitter||e.target.querySelector('[type=submit]'))};
 $$('[data-bf-resend]').forEach(x=>x.onclick=()=>bfSendCommentEmail(b,x.dataset.bfResend,x));
}

/* V57: email al negozio per il commento del DM (PDF del briefing allegato) e REINVIA EMAIL. */
function bfMailLine(c){const s=String(c.email_status||'');if(!s)return '';
 if(s==='SENT')return `<span class="bf-mail ok" title="${esc(bfDateTime(c.email_sent_at))}">✓ Email inviata al negozio${c.email_to?' · '+esc(c.email_to):''}</span>`;
 const msg=s==='NO_EMAIL'?'Il negozio non ha un’email: aggiungila in Negozi e reinvia':s==='ERROR'?'Email non inviata'+(c.email_error?': '+esc(c.email_error):''):'Email non ancora inviata';
 return `<span class="bf-mail ${s==='NO_EMAIL'?'warn':'err'}">${msg}</span><button type="button" class="btn small" data-bf-resend="${esc(c.comment_id)}">REINVIA EMAIL</button>`}
function bfMergeBriefing(nb){if(!nb||!briefingData?.briefings)return;const i=briefingData.briefings.findIndex(x=>x.briefing_id===nb.briefing_id);if(i>=0)briefingData.briefings[i]={...briefingData.briefings[i],...nb,store_name:nb.store_name||briefingData.briefings[i].store_name}}
async function bfPublishComment(b,text,btn){
 if(briefingBusy)return;briefingBusy=true;const old=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Pubblicazione…'}
 let saved=null;
 try{saved=await window.agendaCloudApi.request('commentBriefing',{briefing_id:b.briefing_id,text})}
 catch(err){toast(err?.message||'Commento non pubblicato',true);briefingBusy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=old}return}
 bfMergeBriefing(saved);briefingBusy=false;
 const c=(saved?.comments||[]).slice(-1)[0];
 if(c?.comment_id)await bfSendCommentEmail(bfById(b.briefing_id)||saved,c.comment_id,btn,true);
 closeModal();await loadBriefings(true);bfOpenReport(b.briefing_id);
}
async function bfSendCommentEmail(b,commentId,btn,afterPublish=false){
 if(briefingBusy)return;briefingBusy=true;const old=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Invio email…'}
 try{const full={...b,store_name:bfStoreLabel(b)},pdf=actionPlanPdfBytesToBase64(buildBriefingPdfBytes(full));
  const r=await window.agendaCloudApi.request('sendBriefingCommentEmail',{briefing_id:b.briefing_id,comment_id:commentId,pdf_base64:pdf,__timeout:90000});
  bfMergeBriefing(r.briefing);const s=r.email_status,pre=afterPublish?'Commento pubblicato · ':'';
  toast(s==='SENT'?`${pre}email inviata a ${r.email_to}`:s==='NO_EMAIL'?`${pre}il negozio non ha un’email: nessun invio`:`${pre}email non inviata: ${r.email_error||'errore di invio'}`,s!=='SENT');
 }catch(err){toast((afterPublish?'Commento pubblicato, ma ':'')+'email non inviata: '+(err?.message||'errore'),true)}
 finally{briefingBusy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=old}}
 if(!afterPublish){closeModal();await loadBriefings(true);bfOpenReport(b.briefing_id)}
}
/* --- PDF resoconto (modello Fiorella Rubino, A4, piu pagine se serve) --- */
function bfPdfFileName(b){return ('Briefing_'+bfStoreLabel(b)+'_'+b.briefing_date).replace(/[^A-Za-z0-9_-]+/g,'_').replace(/_+/g,'_')+'.pdf'}
function buildBriefingPdfBytes(b){
 const W=595.28,H=841.89,M=30,usable=W-2*M,footTop=H-30,INK=[33,41,49],MUTED=[104,113,122],LINE=[222,226,230],SOFT=[248,249,250],ROSE=[152,66,102],ROSE_SOFT=[248,238,243],GREEN=[47,125,79],GREEN_SOFT=[232,244,236],BLUE=[54,77,93],WHITE=[255,255,255];
 const rgb=c=>c.map(n=>(n/255).toFixed(3)).join(' ');const pages=[];let content=null,top=0;
 const rect=(x,t,w,h,fill=null,stroke=null,r=0)=>{if(w<=0||h<=0)return;if(fill)content.push(rgb(fill)+' rg');if(stroke)content.push(rgb(stroke)+' RG 0.6 w');const y=H-t-h,op=fill&&stroke?'B':fill?'f':'S';if(r){const rad=Math.min(r,h/2,w/2),k=.5522848*rad,x1=x+w,y1=y+h;content.push([(x+rad),y,'m',(x1-rad),y,'l',(x1-rad+k),y,x1,(y+rad-k),x1,(y+rad),'c',x1,(y1-rad),'l',x1,(y1-rad+k),(x1-rad+k),y1,(x1-rad),y1,'c',(x+rad),y1,'l',(x+rad-k),y1,x,(y1-rad+k),x,(y1-rad),'c',x,(y+rad),'l',x,(y+rad-k),(x+rad-k),y,(x+rad),y,'c',op].map(v=>typeof v==='number'?v.toFixed(2):v).join(' '))}else content.push(x.toFixed(2)+' '+y.toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re '+op)};
 const line=(x1,t1,x2,t2,color=LINE,w=.6)=>content.push(rgb(color)+' RG '+w+' w '+x1.toFixed(2)+' '+(H-t1).toFixed(2)+' m '+x2.toFixed(2)+' '+(H-t2).toFixed(2)+' l S');
 const text=(x,t,size,str,font='F1',color=INK)=>content.push('BT /'+font+' '+size.toFixed(2)+' Tf '+rgb(color)+' rg '+x.toFixed(2)+' '+(H-t-size*.86).toFixed(2)+' Td ('+actionPlanPdfEscape(apPdfClean(str))+') Tj ET');
 const textR=(xr,t,size,str,font='F1',color=INK)=>text(xr-apPdfTextWidth(str,size,font==='F2'),t,size,str,font,color);
 const fit=(str,w,size,bold)=>{str=apPdfClean(str);if(apPdfTextWidth(str,size,bold)<=w)return str;while(str.length>1&&apPdfTextWidth(str+'…',size,bold)>w)str=str.slice(0,-1);return str+'…'};
 const image=(name,x,t,w,h)=>content.push('q '+w+' 0 0 '+h+' '+x+' '+(H-t-h)+' cm /'+name+' Do Q');
 const store=bfStoreLabel(b),st=typeof actionPlanStore==='function'?actionPlanStore(b.store_id):null;
 const newPage=first=>{content=[];pages.push(content);image('ImFR',M,16,157,12.1);image('ImMI',W-M-32,10,32,23);line(M,40,W-M,40,ROSE,1.2);
  if(first){text(M,50,19,'BRIEFING DEL TEAM','F2',INK);const lbl='EFFETTUATO',pw=apPdfTextWidth(lbl,8,true)+14;rect(W-M-pw,52,pw,14,GREEN_SOFT,null,7);text(W-M-pw+7,55,8,lbl,'F2',GREEN);text(M,75,12,store,'F2',ROSE);const sub=[st?.code?'Codice '+st.code:'',st?.region||''].filter(Boolean).join('   |   ');if(sub)text(M,91,8,sub,'F1',MUTED);top=106}
  else{text(M,48,9,'BRIEFING DEL TEAM · '+fit(store,260,9,true)+' · '+apPdfDate(b.briefing_date),'F2',MUTED);top=66}};
 const ensure=h=>{if(top+h>footTop-14)newPage(false)};
 newPage(true);
 const people=bfPeople(b.attendees),topics=bfLines(b.topics),comments=b.comments||[];
 const longDate=bfLongDate(b.briefing_date);
 const cells=[['DATA BRIEFING',apPdfDate(b.briefing_date)],['GIORNO',longDate.split(' ')[0]],['PRESENTI',String(people.length)],['COMPILATO DA',b.completed_by||'—'],['COMPILATO IL',b.completed_at?bfDateTime(b.completed_at).slice(0,10):'—']],cw=usable/cells.length;
 rect(M,top,usable,38,SOFT,LINE,6);cells.forEach(([k,v],i)=>{const x=M+i*cw+9;text(x,top+8,6.2,k,'F2',MUTED);text(x,top+19,9.6,fit(v,cw-16,9.6,true),'F2',i===2?ROSE:INK);if(i)line(M+i*cw,top+8,M+i*cw,top+30)});top+=52;
 const section=(title,count)=>{ensure(70);text(M,top,8.6,title+(count!=null?'  ·  '+count:''),'F2',BLUE);line(M,top+13,W-M,top+13);top+=20};
 /* presenti come etichette */
 section('PERSONE PRESENTI',people.length);
 if(!people.length){text(M,top,8.4,'—','F1',MUTED);top+=16}
 else{let x=M;const hgt=17;ensure(hgt+4);people.forEach(p=>{const lbl=fit(p,usable-20,8.2,true),w=apPdfTextWidth(lbl,8.2,true)+18;if(x+w>W-M){x=M;top+=hgt+5;ensure(hgt+4)}rect(x,top,w,hgt,ROSE_SOFT,null,8.5);text(x+9,top+4.6,8.2,lbl,'F2',ROSE);x+=w+6});top+=hgt+16}
 /* temi numerati */
 section('TEMI TRATTATI',topics.length);
 if(!topics.length){text(M,top,8.4,'—','F1',MUTED);top+=16}
 topics.forEach((t,i)=>{const lines=apPdfWrap(t,usable-30,8.8,false),h=Math.max(18,lines.length*11.8+6);ensure(h+4);rect(M,top,16,16,ROSE,null,8);const n=String(i+1);text(M+8-apPdfTextWidth(n,7.6,true)/2,top+4.4,7.6,n,'F2',WHITE);lines.forEach((l,k)=>text(M+26,top+3+k*11.8,8.8,l,'F1',INK));top+=h+4});top+=10;
 /* note */
 section('NOTE',null);
 const noteLines=apPdfWrap(b.notes||'—',usable-22,8.6,false);let k=0;
 while(k<noteLines.length){const room=Math.max(1,Math.floor((footTop-14-top-14)/11.4));if(room<2){newPage(false);continue}const chunk=noteLines.slice(k,k+room),h=chunk.length*11.4+14;rect(M,top,usable,h,SOFT,LINE,6);chunk.forEach((l,j)=>text(M+11,top+8+j*11.4,8.6,l,'F1',b.notes?INK:MUTED));top+=h+6;k+=chunk.length}
 top+=8;
 /* commenti DM */
 section('COMMENTI DEL DM',comments.length);
 if(!comments.length){text(M,top,8.4,'Nessun commento.','F1',MUTED);top+=16}
 comments.forEach(c=>{const lines=apPdfWrap(c.text,usable-22,8.4,false),h=lines.length*11+26;ensure(Math.min(h,200));rect(M,top,usable,h,GREEN_SOFT,null,6);text(M+11,top+7,7.6,(c.by||'DM').toUpperCase()+'  ·  '+bfDateTime(c.at),'F2',GREEN);lines.forEach((l,j)=>{if(top+20+j*11>footTop-16)return;text(M+11,top+19+j*11,8.4,l,'F1',INK)});top+=h+6});
 /* pie' di pagina con numerazione */
 const today=apPdfDate(bfToday());pages.forEach((c,i)=>{content=c;line(M,footTop,W-M,footTop,LINE,.65);text(M,footTop+7,6.6,'MIROGLIO FASHION  |  FIORELLA RUBINO  |  BRIEFING DEL TEAM','F2',MUTED);textR(W-M,footTop+7,6.6,'Creato il '+today+'  ·  '+(i+1)+' / '+pages.length+' · A4','F1',MUTED)});
 /* assemblaggio: 1 catalogo, 2 pagine, 3-5 font, 6-7 loghi, 8 info, poi pagina+contenuto */
 const n=pages.length,objs=[],enc=actionPlanPdfBytesFromText,kids=[];for(let i=0;i<n;i++)kids.push((9+2*i)+' 0 R');
 objs[1]=actionPlanPdfBuildObject(1,enc('<< /Type /Catalog /Pages 2 0 R >>'));
 objs[2]=actionPlanPdfBuildObject(2,enc(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>`));
 objs[3]=actionPlanPdfBuildObject(3,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));
 objs[4]=actionPlanPdfBuildObject(4,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
 objs[5]=actionPlanPdfBuildObject(5,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>'));
 objs[6]=actionPlanPdfBuildStreamObject(6,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_FR_JPEG_SIZE[0]} /Height ${ACTION_PLAN_FR_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,actionPlanPdfBase64Bytes(ACTION_PLAN_FR_JPEG_B64));
 objs[7]=actionPlanPdfBuildStreamObject(7,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[0]} /Height ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,actionPlanPdfBase64Bytes(ACTION_PLAN_MIROGLIO_JPEG_B64));
 objs[8]=actionPlanPdfBuildObject(8,enc(`<< /Title (${actionPlanPdfEscape(apPdfClean('Briefing - '+store+' - '+apPdfDate(b.briefing_date)))}) /Author (Miroglio Fashion - Fiorella Rubino) /Creator (AGENDA DM) >>`));
 pages.forEach((c,i)=>{const po=9+2*i,co=po+1;objs[po]=actionPlanPdfBuildObject(po,enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /ImFR 6 0 R /ImMI 7 0 R >> >> /Contents ${co} 0 R >>`));objs[co]=actionPlanPdfBuildStreamObject(co,'',enc(c.join('\n')))});
 const total=objs.length-1,header=new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10]),parts=[header],offsets=[0];let pos=header.length;
 for(let i=1;i<=total;i++){offsets[i]=pos;parts.push(objs[i]);pos+=objs[i].length}
 let xref=`xref\n0 ${total+1}\n0000000000 65535 f \n`;for(let i=1;i<=total;i++)xref+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
 xref+=`trailer\n<< /Size ${total+1} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${pos}\n%%EOF`;parts.push(enc(xref));return actionPlanPdfConcat(parts);
}
async function bfDownloadPdf(id,btn){
 const b=bfById(id);if(!b){toast('Briefing non disponibile',true);return}
 const old=btn?.textContent;try{if(btn){btn.disabled=true;btn.textContent='Creazione PDF…';await new Promise(r=>setTimeout(r,30))}triggerActionPlanPdfDownload(buildBriefingPdfBytes(b),bfPdfFileName(b));toast('PDF del briefing scaricato')}
 catch(err){console.error('PDF briefing',err);toast('Creazione PDF non riuscita: '+(err?.message||'errore'),true)}
 finally{if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=old}}
}
