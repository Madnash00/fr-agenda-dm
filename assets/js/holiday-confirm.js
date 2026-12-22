/* CONFERMA FERIE (21/12/2026) · Planning Ferie, solo DM.
   - Con un negozio selezionato compare INVIA CONFERMA accanto ad AGGIORNA.
   - Maschera: i 12 mesi con le loro settimane ISO; una settimana a cavallo di due mesi
     appartiene al mese con piu' giorni (quello del giovedi'). Cliccando un mese si
     selezionano le sue settimane.
   - INVIA CONFERMA: riepilogo calcolato dal backend (V56), PDF Fiorella Rubino generato
     qui con il motore del PDF Action Plan, email al negozio con il PDF allegato.
   - Card CONFERMA FERIE prima del Registro attivita': storico delle conferme. */
'use strict';
const HC_MONTHS=['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const HC_WD=['D','L','M','M','G','V','S'];
let hcState={rows:[],key:'',loading:false,error:'',seq:0},hcBusy=false,hcPick=new Set();
function hcIsDm(){return typeof holidayPlanningAuditIsDm==='function'&&holidayPlanningAuditIsDm()}
function hcYear(){return Number($('#holidayYear')?.value)||new Date().getFullYear()}
function hcStoreId(){return typeof holidayCurrentStoreId==='function'?holidayCurrentStoreId():''}
function hcSingleStore(){const id=hcStoreId();return id&&id!=='__ALL__'?id:''}
function hcUtc(y,m,d){return new Date(Date.UTC(y,m-1,d))}
function hcKey(d){return d.toISOString().slice(0,10)}
function hcAdd(d,n){return new Date(d.getTime()+n*86400000)}
function hcIt(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:'—'}
function hcItShort(d){const m=String(d||'').match(/^\d{4}-(\d{2})-(\d{2})/);return m?`${m[2]}/${m[1]}`:''}
function hcDateTime(v){const t=Date.parse(String(v||''));if(!Number.isFinite(t))return '—';const d=new Date(t);return d.toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'})+' '+d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}
function hcHours(n){const v=Math.round((Number(n)||0)*100)/100;return v.toLocaleString('it-IT',{maximumFractionDigits:2})}
/* Settimane ISO dell'anno con il mese del giovedi' (stessa regola del backend). */
function hcWeeks(year){const j4=hcUtc(year,1,4),mon=hcAdd(j4,-((j4.getUTCDay()+6)%7)),n4=hcUtc(year+1,1,4),end=hcAdd(n4,-((n4.getUTCDay()+6)%7)),out=[];let n=1;
 for(let d=mon;d<end;d=hcAdd(d,7),n++)out.push({week:n,label:'W'+String(n).padStart(2,'0'),month:hcAdd(d,3).getUTCMonth()+1,from:hcKey(d),to:hcKey(hcAdd(d,6))});return out}
function hcPeriods(weeks){const out=[];weeks.forEach(w=>{const l=out[out.length-1];if(l&&hcKey(hcAdd(new Date(l.to+'T00:00:00Z'),1))===w.from)l.to=w.to;else out.push({from:w.from,to:w.to})});return out}
function hcPeriodsText(ps){return (ps||[]).map(p=>hcIt(p.from)+' – '+hcIt(p.to)).join(' · ')}
function hcRowPeriods(r){return r.summary?.periods?.length?r.summary.periods:hcPeriods(hcWeeks(Number(r.year)).filter(w=>(r.months||[]).includes(w.month)))}
function hcMonthsLabel(months,year){const g=[];months.forEach(m=>{const l=g[g.length-1];if(l&&m===l[1]+1)l[1]=m;else g.push([m,m])});return g.map(x=>x[0]===x[1]?HC_MONTHS[x[0]-1]:HC_MONTHS[x[0]-1]+' – '+HC_MONTHS[x[1]-1]).join(', ')+' '+year}

/* --- Pulsante e storico --- */
function holidayConfirmSync(force=false){
 const dm=hcIsDm(),id=hcStoreId(),single=hcSingleStore(),btn=$('#holidayConfirmBtn'),panel=$('#holidayConfirmPanel');
 if(btn)btn.classList.toggle('hidden',!(dm&&single));
 $('#holidayCommentBtn')?.classList.toggle('hidden',!(dm&&single));$('#holidayCommentPanel')?.classList.toggle('hidden',!(dm&&id));
 if(panel)panel.classList.toggle('hidden',!(dm&&id));
 if(!dm||!id){hcState={rows:[],key:'',loading:false,error:'',seq:hcState.seq};hcmState={rows:[],key:'',loading:false,error:'',seq:hcmState.seq};return}
 const key=id+'|'+hcYear();if(force||key!==hcState.key)void hcLoad(force);if(force||key!==hcmState.key)void hcmLoad(force);
}
async function hcLoad(force=false){
 const id=hcStoreId(),year=hcYear(),key=id+'|'+year,seq=++hcState.seq;
 hcState={rows:hcState.key===key?hcState.rows:[],key,loading:true,error:'',seq};hcRender();
 try{const d=await window.agendaCloudApi.request('getHolidayConfirmations',{store_id:id,year,__force:force});if(seq!==hcState.seq)return;hcState.rows=Array.isArray(d?.confirmations)?d.confirmations:[];hcState.loading=false}
 catch(e){if(seq!==hcState.seq)return;hcState.loading=false;hcState.error=e?.message||'Storico conferme non disponibile'}
 hcRender();
}
function hcEmailCell(r){const s=String(r.email_status||'');
 if(s==='SENT')return `<span class="hc-mail ok" title="Inviata il ${esc(hcDateTime(r.email_sent_at))}${r.email_cc?' · copia a '+esc(r.email_cc):''}">✓ Inviata</span><small>${esc(r.email_to||'')}</small>`;
 const again=`<button type="button" class="btn small hc-resend" data-hc-resend="${esc(r.confirmation_id)}">REINVIA EMAIL</button>`;
 if(s==='NO_EMAIL')return '<span class="hc-mail warn">Nessuna email negozio</span><small>Aggiungi l’email in Negozi, poi reinvia</small>'+again;
 if(s==='ERROR')return `<span class="hc-mail err" title="${esc(r.email_error||'')}">Invio non riuscito</span><small>${esc(r.email_error||'')}</small>${again}`;
 return '<span class="hc-mail">In invio</span>'}
function hcRender(){
 const host=$('#holidayConfirmList');if(!host)return;const all=hcStoreId()==='__ALL__',rows=hcState.rows;
 const meta=$('#holidayConfirmMeta');if(meta)meta.textContent=rows.length?`${rows.length} ${rows.length===1?'conferma':'conferme'} · ${hcYear()}`:'';
 if(hcState.loading&&!rows.length){host.innerHTML='<div class="empty">Caricamento conferme…</div>';return}
 if(hcState.error){host.innerHTML=`<div class="empty">${esc(hcState.error)}</div>`;return}
 if(!rows.length){host.innerHTML=`<div class="empty">Nessuna conferma ferie inviata per il ${hcYear()}.${all?'':' Usa INVIA CONFERMA per confermare uno o più mesi al negozio.'}</div>`;return}
 host.innerHTML=`<table class="hc-table"><thead><tr><th>Confermato il</th>${all?'<th>Negozio</th>':''}<th>Mesi confermati</th><th>Periodo</th><th>Settimane</th><th class="num">Dipendenti in ferie</th><th class="num">Giorni</th><th class="num">Ore</th><th>Confermato da</th><th>Email al negozio</th><th></th></tr></thead><tbody>${rows.map(r=>{const t=r.summary?.totals||{};return `<tr>
  <td><strong>${esc(hcDateTime(r.created_at))}</strong></td>${all?`<td>${esc(r.store_name||'—')}</td>`:''}
  <td><span class="hc-months">${esc(r.months_label||hcMonthsLabel(r.months||[],r.year))}</span>${r.dm_comment?`<small class="hc-row-comment" title="${esc(r.dm_comment)}">💬 ${esc(r.dm_comment.length>90?r.dm_comment.slice(0,90)+'…':r.dm_comment)}</small>`:''}</td>
  <td>${hcRowPeriods(r).map(p=>`<span class="hc-period">${esc(hcIt(p.from))} – ${esc(hcIt(p.to))}</span>`).join('')}</td><td>${esc(r.weeks_label||'—')}</td>
  <td class="num">${t.with_holidays!=null?`${Number(t.with_holidays)} / ${Number(r.employees_count)}`:Number(r.employees_count)}</td><td class="num">${Number(r.holiday_days)}</td><td class="num"><strong>${hcHours(r.holiday_hours)}</strong></td>
  <td>${esc(r.confirmed_by||'—')}</td><td class="hc-mail-cell">${hcEmailCell(r)}</td>
  <td>${r.summary?`<button type="button" class="btn small" data-hc-pdf="${esc(r.confirmation_id)}">PDF</button>`:''}</td></tr>`}).join('')}</tbody></table>`;
}

/* --- Maschera di scelta dei mesi --- */
function hcEstimate(weeks){
 const cache=typeof holidayPlanningCache!=='undefined'?holidayPlanningCache:null,dayMonth={},per={};weeks.forEach(w=>{for(let d=new Date(w.from+'T00:00:00Z'),i=0;i<7;i++,d=hcAdd(d,1))dayMonth[hcKey(d)]=w.month});
 for(const [k,v] of cache?.planMap||[]){const [id,d]=k.split('|'),m=dayMonth[d];if(!m||v==='R'||!(Number(v)>0))continue;const x=per[m]||(per[m]={hours:0,emps:new Set()});x.hours+=Number(v);x.emps.add(id)}
 return per}
function hcConfirmedMonths(){const out={};for(const r of hcState.rows)for(const m of r.months||[]){if(!out[m]||String(r.created_at)>String(out[m].created_at))out[m]=r}return out}
function hcOpenModal(){
 const id=hcSingleStore(),year=hcYear();if(!id)return;
 const cache=typeof holidayPlanningCache!=='undefined'?holidayPlanningCache:null;
 if(!cache||cache.all_stores||String(cache.store?.store_id||'')!==id||Number(cache.year)!==year){toast('Attendi il caricamento del planning del negozio.',true);return}
 hcPick=new Set();const weeks=hcWeeks(year),est=hcEstimate(weeks),done=hcConfirmedMonths(),st=cache.store||{};
 const cards=HC_MONTHS.map((name,i)=>{const m=i+1,ws=weeks.filter(w=>w.month===m),e=est[m],c=done[m];
  return `<button type="button" class="hc-month" data-hc-month="${m}" aria-pressed="false"><span class="hc-month-head"><b>${name}</b>${c?`<em title="Ultima conferma: ${esc(hcDateTime(c.created_at))}">Confermato ${esc(hcItShort(String(c.created_at).slice(0,10)))}</em>`:''}</span>
   <span class="hc-weeks">${ws.map(w=>`<span class="hc-week"><b>${w.label}</b>${esc(hcItShort(w.from))}–${esc(hcItShort(w.to))}</span>`).join('')}</span>
   <span class="hc-month-foot">${e?`${hcHours(e.hours)} h · ${e.emps.size} dip.`:'Nessuna ferie inserita'}</span></button>`}).join('');
 showModal('Invia conferma ferie · '+(st.name||'Negozio'),`<div class="hc-modal">
  <p class="muted hc-intro">Seleziona i mesi da confermare: con il mese si selezionano le sue settimane. Le settimane a cavallo di due mesi sono attribuite al mese con più giorni.</p>
  <div class="hc-tools"><button type="button" class="btn small" data-hc-all>Seleziona tutto</button><button type="button" class="btn small" data-hc-none>Azzera</button></div>
  <div class="hc-calendar">${cards}</div>
  <div class="hc-summary" id="hcSummary"></div>
  <label class="hc-comment-field">Commento per il negozio <small>(facoltativo: comparirà nell’email e nel PDF di conferma)</small><textarea id="hcConfirmComment" rows="3" maxlength="2000" placeholder="Es. Grazie per la puntualità! Ricordiamoci di…"></textarea></label>
  <div class="bf-actions"><button type="button" class="btn" data-hc-cancel>Annulla</button><button type="button" class="btn primary" id="hcSendBtn" disabled>INVIA CONFERMA</button></div></div>`,true);
 const root=$('.hc-modal');
 root.addEventListener('click',e=>{const mb=e.target.closest('[data-hc-month]');if(mb){const m=Number(mb.dataset.hcMonth);hcPick.has(m)?hcPick.delete(m):hcPick.add(m);hcPaint(weeks,est,st);return}
  if(e.target.closest('[data-hc-all]')){for(let m=1;m<=12;m++)hcPick.add(m);hcPaint(weeks,est,st)}
  if(e.target.closest('[data-hc-none]')){hcPick.clear();hcPaint(weeks,est,st)}
  if(e.target.closest('[data-hc-cancel]'))closeModal()});
 $('#hcSendBtn').onclick=e=>hcSend(id,year,e.currentTarget);
 hcPaint(weeks,est,st);
}
function hcPaint(weeks,est,st){
 $$('.hc-month').forEach(b=>{const on=hcPick.has(Number(b.dataset.hcMonth));b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on?'true':'false')});
 const months=[...hcPick].sort((a,b)=>a-b),sel=weeks.filter(w=>hcPick.has(w.month)),box=$('#hcSummary'),btn=$('#hcSendBtn');if(btn)btn.disabled=!months.length||hcBusy;
 if(!box)return;const mail=String(st.email||'').trim();
 if(!months.length){box.innerHTML='<span class="muted">Nessun mese selezionato.</span>';return}
 let h=0;const emps=new Set();months.forEach(m=>{const e=est[m];if(e){h+=e.hours;e.emps.forEach(x=>emps.add(x))}});
 box.innerHTML=`<div><span>Periodo</span><b>${esc(hcMonthsLabel(months,hcYear()))}</b><small>${hcPeriods(sel).map(p=>'dal '+esc(hcIt(p.from))+' al '+esc(hcIt(p.to))).join(' e ')} · ${sel.length} settimane</small></div>
  <div><span>Ferie nel periodo</span><b>${hcHours(h)} h</b><small>${emps.size} dipendenti</small></div>
  <div><span>Email di conferma</span>${mail?`<b>${esc(mail)}</b><small>con il PDF del solo periodo confermato</small>`:'<b class="hc-warn">Email negozio mancante</b><small>la conferma resta nello storico, senza invio</small>'}</div>`;
}
async function hcSend(id,year,btn){
 if(hcBusy)return;const months=[...hcPick].sort((a,b)=>a-b);if(!months.length)return;hcBusy=true;const comment=String($('#hcConfirmComment')?.value||'').trim();
 const api=window.agendaCloudApi,old=btn.textContent;btn.disabled=true;
 try{
  let res=null;
  for(let attempt=0;attempt<2&&!res;attempt++){
   btn.textContent='Preparazione PDF…';
   const pv=await api.request('previewHolidayConfirmation',{store_id:id,year,months,__force:true});
   const sum=pv.summary,doc=hcDoc(sum,{confirmed_by:pv.confirmed_by,confirmed_at:new Date().toISOString(),region:actionPlanStore?.(id)?.region||'',comment});
   const pdf=actionPlanPdfBytesToBase64(buildHolidayConfirmPdfBytes(doc));
   btn.textContent='Invio in corso…';
   try{res=await api.request('confirmHolidayPlan',{store_id:id,year,months,pdf_base64:pdf,preview_token:sum.token,comment,__timeout:90000})}
   catch(e){if(e?.code!=='CONFLICT'||attempt)throw e}
  }
  closeModal();
  const s=res.email_status;toast(s==='SENT'?`Conferma inviata a ${res.email_to}`:s==='NO_EMAIL'?'Conferma registrata: il negozio non ha un’email, nessun invio':'Conferma registrata, ma l’email non è partita: '+(res.email_error||'errore di invio'),s!=='SENT');
  if(res.confirmation){hcState.rows=[res.confirmation,...hcState.rows.filter(r=>r.confirmation_id!==res.confirmation.confirmation_id)];hcRender()}else void hcLoad(true);
 }catch(e){toast(e?.message||'Conferma non inviata',true);btn.textContent=old;btn.disabled=false}
 finally{hcBusy=false}
}

/* --- PDF (modello Fiorella Rubino, A4) --- */
function hcDoc(sum,extra){const weeks=(sum.weeks&&sum.weeks.length?sum.weeks:hcWeeks(Number(sum.year)).filter(w=>(sum.months||[]).includes(w.month))).map(w=>({...w,label:w.label||'W'+String(w.week).padStart(2,'0')}));return {store:sum.store||{},year:sum.year,months:sum.months||[],months_label:sum.months_label,weeks_label:sum.weeks_label,weeks,periods:sum.periods&&sum.periods.length?sum.periods:hcPeriods(weeks),period_from:sum.period_from,period_to:sum.period_to,employees:sum.employees||[],totals:sum.totals||{},confirmed_by:extra.confirmed_by||'',confirmed_at:extra.confirmed_at||'',region:extra.region||'',comment:extra.comment||''}}
function hcDocFromRow(r){const s=r.summary||{},st=actionPlanStore?.(r.store_id);return hcDoc({store:{store_id:r.store_id,name:r.store_name||st?.name||'',code:st?.code||''},year:r.year,months:r.months||[],months_label:s.months_label||r.months_label,weeks_label:s.weeks_label||r.weeks_label,period_from:r.period_from,period_to:r.period_to,employees:s.employees||[],totals:s.totals||{},periods:s.periods||null},{confirmed_by:r.confirmed_by,confirmed_at:r.created_at,region:st?.region||'',comment:r.dm_comment||''})}
function hcPdfName(doc){return ('Conferma_Ferie_'+(doc.store.name||'Negozio')+'_'+doc.months.map(m=>HC_MONTHS[m-1].slice(0,3)).join('-')+'_'+doc.year).replace(/[^A-Za-z0-9_-]+/g,'_').replace(/_+/g,'_')+'.pdf'}
function buildHolidayConfirmPdfBytes(doc){
 const W=595.28,H=841.89,M=30,usable=W-2*M,footTop=H-30,INK=[33,41,49],MUTED=[104,113,122],LINE=[222,226,230],SOFT=[248,249,250],ROSE=[152,66,102],ROSE_SOFT=[248,238,243],GREEN=[47,125,79],GREEN_SOFT=[232,244,236],WEEKEND=[241,243,245],WHITE=[255,255,255];
 const rgb=c=>c.map(n=>(n/255).toFixed(3)).join(' ');const pages=[];let content=null,top=0;
 const rect=(x,t,w,h,fill=null,stroke=null,r=0)=>{if(w<=0||h<=0)return;if(fill)content.push(rgb(fill)+' rg');if(stroke)content.push(rgb(stroke)+' RG 0.6 w');const y=H-t-h,op=fill&&stroke?'B':fill?'f':'S';if(r){const rad=Math.min(r,h/2,w/2),k=.5522848*rad,x1=x+w,y1=y+h;content.push([(x+rad),y,'m',(x1-rad),y,'l',(x1-rad+k),y,x1,(y+rad-k),x1,(y+rad),'c',x1,(y1-rad),'l',x1,(y1-rad+k),(x1-rad+k),y1,(x1-rad),y1,'c',(x+rad),y1,'l',(x+rad-k),y1,x,(y1-rad+k),x,(y1-rad),'c',x,(y+rad),'l',x,(y+rad-k),(x+rad-k),y,(x+rad),y,'c',op].map(v=>typeof v==='number'?v.toFixed(2):v).join(' '))}else content.push(x.toFixed(2)+' '+y.toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re '+op)};
 const line=(x1,t1,x2,t2,color=LINE,w=.6)=>content.push(rgb(color)+' RG '+w+' w '+x1.toFixed(2)+' '+(H-t1).toFixed(2)+' m '+x2.toFixed(2)+' '+(H-t2).toFixed(2)+' l S');
 const text=(x,t,size,str,font='F1',color=INK)=>content.push('BT /'+font+' '+size.toFixed(2)+' Tf '+rgb(color)+' rg '+x.toFixed(2)+' '+(H-t-size*.86).toFixed(2)+' Td ('+actionPlanPdfEscape(apPdfClean(str))+') Tj ET');
 const textR=(xr,t,size,str,font='F1',color=INK)=>text(xr-apPdfTextWidth(str,size,font==='F2'),t,size,str,font,color);
 const textC=(xc,t,size,str,font='F1',color=INK)=>text(xc-apPdfTextWidth(str,size,font==='F2')/2,t,size,str,font,color);
 const fit=(str,w,size,bold)=>{str=apPdfClean(str);if(apPdfTextWidth(str,size,bold)<=w)return str;while(str.length>1&&apPdfTextWidth(str+'…',size,bold)>w)str=str.slice(0,-1);return str+'…'};
 const image=(name,x,t,w,h)=>content.push('q '+w+' 0 0 '+h+' '+x+' '+(H-t-h)+' cm /'+name+' Do Q');
 const store=doc.store.name||'Negozio',t=doc.totals||{},emps=doc.employees||[],wdName=d=>['dom','lun','mar','mer','gio','ven','sab'][new Date(String(d)+'T12:00:00').getDay()];
 const newPage=first=>{content=[];pages.push(content);image('ImFR',M,16,157,12.1);image('ImMI',W-M-32,10,32,23);line(M,40,W-M,40,ROSE,1.2);
  if(first){text(M,50,19,'CONFERMA FERIE','F2',INK);const lbl='CONFERMATO',pw=apPdfTextWidth(lbl,8,true)+14;rect(W-M-pw,52,pw,14,GREEN_SOFT,null,7);text(W-M-pw+7,55,8,lbl,'F2',GREEN);text(M,75,12,store,'F2',ROSE);const sub=[doc.store.code?'Codice '+doc.store.code:'',doc.region||'','Planning Ferie '+doc.year].filter(Boolean).join('   |   ');text(M,91,8,sub,'F1',MUTED);top=106}
  else{text(M,48,9,'CONFERMA FERIE · '+fit(store,240,9,true)+' · '+doc.months_label,'F2',MUTED);top=66}};
 const ensure=h=>{if(top+h>footTop-14)newPage(false)};
 const section=label=>{ensure(40);text(M,top,9.5,label,'F2',ROSE);line(M,top+14,W-M,top+14,LINE,.6);top+=22};
 newPage(true);
 /* Riquadri: periodo e totali */
 const box=(x,y,w,h,label,val,hl,size=11.5)=>{rect(x,y,w,h,hl?ROSE_SOFT:SOFT,null,6);text(x+9,y+7,6.6,label,'F2',MUTED);text(x+9,y+19,size,fit(val,w-16,size,true),'F2',hl?ROSE:INK)},cw=(usable-18)/4,half=cw*2+6;
 box(M,top,half,38,'MESI CONFERMATI',doc.months_label||'—',false);box(M+half+6,top,half,38,'SETTIMANE',doc.weeks_label||'—',false);top+=44;
 const per=(doc.periods||[]).map(p=>'dal '+wdName(p.from)+' '+apPdfDate(p.from)+' al '+wdName(p.to)+' '+apPdfDate(p.to)).join('   ·   ')||'—';box(M,top,usable,38,(doc.periods||[]).length>1?'PERIODI CONFERMATI':'PERIODO CONFERMATO',per,false,per.length>70?9:11.5);top+=44;
 [['DIPENDENTI IN FERIE',`${Number(t.with_holidays||0)} / ${Number(t.employees||emps.length)}`,true],['GIORNI DI FERIE',String(Number(t.days||0)),true],['ORE DI FERIE',hcHours(t.hours)+' h',true],['RIPOSI (R)',String(Number(t.rest_days||0)),false]].forEach((c,i)=>box(M+i*(cw+6),top,cw,38,c[0],c[1],c[2]));
 top+=52;
 text(M,top,7.4,'Le settimane a cavallo di due mesi sono attribuite al mese con più giorni (settimane ISO, dal lunedì alla domenica).','F3',MUTED);top+=18;
 if(doc.comment){const ls=String(doc.comment).split(/\r?\n/).flatMap(l=>apPdfWrap(l,usable-24,9,false));const hh=26+ls.length*12.5+14;ensure(hh);rect(M,top,usable,hh,ROSE_SOFT,null,6);text(M+12,top+8,6.8,'COMMENTO DEL DM','F2',ROSE);ls.forEach((l,i)=>text(M+12,top+22+i*12.5,9,l,'F1',INK));text(M+12,top+22+ls.length*12.5+1,7.2,'— '+(doc.confirmed_by||'DM'),'F3',MUTED);top+=hh+14}
 /* Riepilogo per dipendente */
 section('RIEPILOGO PER DIPENDENTE');
 const months=doc.months||[],showMonths=months.length>1&&months.length<=6,fixW=46,nameW=showMonths?150:usable-3*fixW,mW=showMonths?(usable-nameW-3*fixW)/months.length:0,rowH=17;
 const head=()=>{rect(M,top,usable,rowH,ROSE_SOFT);let x=M+nameW;text(M+6,top+5,7,'DIPENDENTE','F2',ROSE);if(showMonths)months.forEach(m=>{textR(x+mW-6,top+5,7,HC_MONTHS[m-1].slice(0,3).toUpperCase()+' (h)','F2',ROSE);x+=mW});[['GIORNI',0],['ORE',1],['R',2]].forEach(([l,k])=>textR(x+fixW*(k+1)-6,top+5,7,l,'F2',ROSE));top+=rowH};
 ensure(rowH*2);head();
 emps.forEach((e,i)=>{if(top+rowH>footTop-14){newPage(false);head()}if(i%2)rect(M,top,usable,rowH,SOFT);let x=M+nameW;text(M+6,top+5,8.2,fit(e.name,nameW-12,8.2,true),'F2',e.days?INK:MUTED);
  if(showMonths)months.forEach(m=>{const v=Number(e.by_month?.[m]||e.by_month?.[String(m)]||0);textR(x+mW-6,top+5,8.2,v?hcHours(v):'—','F1',v?INK:MUTED);x+=mW});
  textR(x+fixW-6,top+5,8.2,String(e.days||0),'F1');textR(x+2*fixW-6,top+5,8.2,hcHours(e.hours),'F2',e.hours?ROSE:MUTED);textR(x+3*fixW-6,top+5,8.2,String(e.rest_days||0),'F1',MUTED);top+=rowH});
 rect(M,top,usable,rowH+1,ROSE_SOFT);text(M+6,top+5,8.2,'TOTALE','F2',INK);{let x=M+nameW;if(showMonths)months.forEach(m=>{const v=emps.reduce((a,e)=>a+Number(e.by_month?.[m]||e.by_month?.[String(m)]||0),0);textR(x+mW-6,top+5,8.2,hcHours(v),'F2');x+=mW});textR(x+fixW-6,top+5,8.2,String(t.days||0),'F2');textR(x+2*fixW-6,top+5,8.2,hcHours(t.hours),'F2',ROSE);textR(x+3*fixW-6,top+5,8.2,String(t.rest_days||0),'F2',MUTED)}
 top+=rowH+18;
 /* Periodi di ferie */
 section('PERIODI DI FERIE');
 const wd=d=>{const x=new Date(String(d)+'T12:00:00');return ['dom','lun','mar','mer','gio','ven','sab'][x.getDay()]};
 const withRuns=emps.filter(e=>(e.runs||[]).length),none=emps.filter(e=>!(e.runs||[]).length);
 withRuns.forEach(e=>{const lines=e.runs.map(r=>(r.from===r.to?wd(r.from)+' '+apPdfDate(r.from):'dal '+wd(r.from)+' '+apPdfDate(r.from)+' al '+wd(r.to)+' '+apPdfDate(r.to))+'  ·  '+r.days+(r.days===1?' giorno':' giorni')+'  ·  '+hcHours(r.hours)+' h'+(r.rest_days?'  ·  '+r.rest_days+' R':''));
  ensure(14+lines.length*12);text(M,top,8.6,e.name,'F2',INK);textR(W-M,top,8,`${e.days} gg · ${hcHours(e.hours)} h`,'F2',ROSE);top+=13;lines.forEach(l=>{ensure(12);rect(M+4,top+3.4,3,3,ROSE,null,1.5);text(M+13,top,8.2,l,'F1',INK);top+=12});top+=5});
 if(none.length){const ls=apPdfWrap('Nessuna ferie nel periodo: '+none.map(e=>e.name).join(', '),usable,8,false);ensure(ls.length*11+4);ls.forEach(l=>{text(M,top,8,l,'F3',MUTED);top+=11})}
 if(!withRuns.length&&!none.length){text(M,top,8.4,'Nessun dipendente nel planning.','F3',MUTED);top+=12}
 top+=12;
 /* Calendario giornaliero per mese confermato */
 const hasCells=emps.some(e=>e.cells&&Object.keys(e.cells).length);
 if(hasCells){
  months.forEach(m=>{const ws=(doc.weeks||[]).filter(w=>w.month===m);if(!ws.length)return;const days=[];ws.forEach(w=>{for(let d=new Date(w.from+'T00:00:00Z'),i=0;i<7;i++,d=hcAdd(d,1))days.push(hcKey(d))});
   const rows=emps.filter(e=>days.some(d=>e.cells?.[d]!==undefined)),labW=96,cW=(usable-labW)/days.length,rh=13,need=34+Math.max(1,rows.length)*rh;
   if(top+Math.min(need,140)>footTop-14)newPage(false);
   text(M,top,9.5,'CALENDARIO · '+HC_MONTHS[m-1].toUpperCase()+' '+doc.year,'F2',ROSE);textR(W-M,top+1,7.4,ws[0].label+(ws.length>1?'–'+ws[ws.length-1].label:'')+'  ·  '+apPdfDate(days[0])+' – '+apPdfDate(days[days.length-1]),'F1',MUTED);top+=15;
   const headRow=()=>{days.forEach((d,i)=>{const x=M+labW+i*cW,dt=new Date(d+'T12:00:00'),we=dt.getDay()===0||dt.getDay()===6;if(we)rect(x,top,cW,20,WEEKEND);textC(x+cW/2,top+2,5.6,HC_WD[dt.getDay()],'F1',MUTED);textC(x+cW/2,top+10,6.4,String(dt.getDate()),'F2',d.slice(5,7)===String(m).padStart(2,'0')?INK:MUTED)});top+=21};
   headRow();
   if(!rows.length){text(M,top+2,7.8,'Nessuna ferie nelle settimane del mese.','F3',MUTED);top+=rh+12;return}
   rows.forEach((e,ri)=>{if(top+rh>footTop-14){newPage(false);headRow()}if(ri%2)rect(M,top,usable,rh,SOFT);text(M+3,top+3.4,7,fit(e.name,labW-6,7,true),'F2');
    days.forEach((d,i)=>{const x=M+labW+i*cW,v=e.cells?.[d];if(v===undefined)return;if(v==='R'){textC(x+cW/2,top+3.4,6.6,'R','F2',MUTED)}else{rect(x+.8,top+1.2,cW-1.6,rh-2.4,ROSE_SOFT,null,2);textC(x+cW/2,top+3.4,6.6,hcHours(v),'F2',ROSE)}});top+=rh});
   line(M,top+1,W-M,top+1,LINE,.5);top+=14});
  ensure(14);text(M,top,7.2,'Nei calendari: ore di ferie del giorno; R = riposo. I giorni in grigio chiaro appartengono a un mese vicino ma rientrano nelle settimane confermate.','F3',MUTED);top+=12;
 }
 /* Piede */
 const conf=doc.confirmed_at?hcDateTime(doc.confirmed_at):'—';
 pages.forEach((c,i)=>{content=c;line(M,footTop,W-M,footTop,LINE,.65);text(M,footTop+7,6.6,'MIROGLIO FASHION  |  FIORELLA RUBINO  |  CONFERMA FERIE','F2',MUTED);textR(W-M,footTop+7,6.6,'Confermato il '+conf+(doc.confirmed_by?' da '+doc.confirmed_by:'')+'  ·  '+(i+1)+' / '+pages.length,'F1',MUTED)});
 const n=pages.length,objs=[],enc=actionPlanPdfBytesFromText,kids=[];for(let i=0;i<n;i++)kids.push((9+2*i)+' 0 R');
 objs[1]=actionPlanPdfBuildObject(1,enc('<< /Type /Catalog /Pages 2 0 R >>'));
 objs[2]=actionPlanPdfBuildObject(2,enc(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>`));
 objs[3]=actionPlanPdfBuildObject(3,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));
 objs[4]=actionPlanPdfBuildObject(4,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
 objs[5]=actionPlanPdfBuildObject(5,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>'));
 objs[6]=actionPlanPdfBuildStreamObject(6,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_FR_JPEG_SIZE[0]} /Height ${ACTION_PLAN_FR_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,actionPlanPdfBase64Bytes(ACTION_PLAN_FR_JPEG_B64));
 objs[7]=actionPlanPdfBuildStreamObject(7,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[0]} /Height ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,actionPlanPdfBase64Bytes(ACTION_PLAN_MIROGLIO_JPEG_B64));
 objs[8]=actionPlanPdfBuildObject(8,enc(`<< /Title (${actionPlanPdfEscape(apPdfClean('Conferma ferie - '+store+' - '+(doc.months_label||'')))}) /Author (Miroglio Fashion - Fiorella Rubino) /Creator (AGENDA DM) >>`));
 pages.forEach((c,i)=>{const po=9+2*i,co=po+1;objs[po]=actionPlanPdfBuildObject(po,enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /ImFR 6 0 R /ImMI 7 0 R >> >> /Contents ${co} 0 R >>`));objs[co]=actionPlanPdfBuildStreamObject(co,'',enc(c.join('\n')))});
 const total=objs.length-1,header=new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10]),parts=[header],offs=[0];let pos=header.length;for(let i=1;i<=total;i++){offs[i]=pos;parts.push(objs[i]);pos+=objs[i].length}
 let xref=`xref\n0 ${total+1}\n0000000000 65535 f \n`;for(let i=1;i<=total;i++)xref+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
 xref+=`trailer\n<< /Size ${total+1} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${pos}\n%%EOF`;parts.push(enc(xref));return actionPlanPdfConcat(parts);
}
/* V57: REINVIA EMAIL della stessa conferma (stesso riepilogo, PDF rigenerato), senza nuove righe. */
async function hcResend(id,btn){const r=hcState.rows.find(x=>x.confirmation_id===String(id));if(!r?.summary||hcBusy)return;hcBusy=true;const old=btn.textContent;btn.disabled=true;btn.textContent='Invio…';
 try{const doc=hcDocFromRow(r),pdf=actionPlanPdfBytesToBase64(buildHolidayConfirmPdfBytes(doc));
  const res=await window.agendaCloudApi.request('resendHolidayConfirmation',{confirmation_id:r.confirmation_id,pdf_base64:pdf,__timeout:90000});
  const s=res.email_status;toast(s==='SENT'?`Conferma reinviata a ${res.email_to}`:s==='NO_EMAIL'?'Il negozio non ha ancora un’email: aggiungila in Negozi':'Email non inviata: '+(res.email_error||'errore di invio'),s!=='SENT');
  if(res.confirmation){hcState.rows=hcState.rows.map(x=>x.confirmation_id===res.confirmation.confirmation_id?res.confirmation:x);hcRender()}else void hcLoad(true);
 }catch(e){toast(e?.message||'Email non inviata',true);if(btn.isConnected){btn.disabled=false;btn.textContent=old}}
 finally{hcBusy=false}}
function hcDownloadPdf(id,btn){const r=hcState.rows.find(x=>x.confirmation_id===String(id));if(!r?.summary)return;
 try{if(btn)btn.disabled=true;const doc=hcDocFromRow(r);triggerActionPlanPdfDownload(buildHolidayConfirmPdfBytes(doc),hcPdfName(doc));toast('PDF della conferma scaricato')}catch(e){toast(e?.message||'PDF non disponibile',true)}finally{if(btn)btn.disabled=false}}

document.addEventListener('click',e=>{
 if(e.target.closest('#holidayConfirmBtn')){hcOpenModal();return}
 const p=e.target.closest('[data-hc-pdf]');if(p)hcDownloadPdf(p.dataset.hcPdf,p);
 const rs=e.target.closest('[data-hc-resend]');if(rs)void hcResend(rs.dataset.hcResend,rs);
});

/* --- COMMENTI FERIE (V58, 22/12/2026) ---
   Il DM commenta in qualsiasi momento il planning di un negozio: il commento si salva,
   poi parte l'email al negozio con il commento e il PDF con l'overview delle ferie
   inserite fino a quel momento. REINVIA EMAIL sugli invii non riusciti. */
let hcmState={rows:[],key:'',loading:false,error:'',seq:0};
async function hcmLoad(force=false){
 const id=hcStoreId(),year=hcYear(),key=id+'|'+year,seq=++hcmState.seq;
 hcmState={rows:hcmState.key===key?hcmState.rows:[],key,loading:true,error:'',seq};hcmRender();
 try{const d=await window.agendaCloudApi.request('getHolidayComments',{store_id:id,year,__force:force});if(seq!==hcmState.seq)return;hcmState.rows=Array.isArray(d?.comments)?d.comments:[];hcmState.loading=false}
 catch(e){if(seq!==hcmState.seq)return;hcmState.loading=false;hcmState.error=e?.message||'Commenti non disponibili'}
 hcmRender();
}
function hcmMailCell(r){const s=String(r.email_status||''),again=`<button type="button" class="btn small hc-resend" data-hcm-resend="${esc(r.comment_id)}">REINVIA EMAIL</button>`;
 if(s==='SENT')return `<span class="hc-mail ok" title="Inviata il ${esc(hcDateTime(r.email_sent_at))}${r.email_cc?' · copia a '+esc(r.email_cc):''}">✓ Inviata</span><small>${esc(r.email_to||'')}</small>`;
 if(s==='NO_EMAIL')return '<span class="hc-mail warn">Nessuna email negozio</span><small>Aggiungi l’email in Negozi, poi reinvia</small>'+again;
 if(s==='ERROR')return `<span class="hc-mail err" title="${esc(r.email_error||'')}">Invio non riuscito</span><small>${esc(r.email_error||'')}</small>${again}`;
 return '<span class="hc-mail warn">Email non ancora inviata</span>'+again}
function hcmRender(){
 const host=$('#holidayCommentList');if(!host)return;const all=hcStoreId()==='__ALL__',rows=hcmState.rows;
 const meta=$('#holidayCommentMeta');if(meta)meta.textContent=rows.length?`${rows.length} ${rows.length===1?'commento':'commenti'} · ${hcYear()}`:'';
 if(hcmState.loading&&!rows.length){host.innerHTML='<div class="empty">Caricamento commenti…</div>';return}
 if(hcmState.error){host.innerHTML=`<div class="empty">${esc(hcmState.error)}</div>`;return}
 if(!rows.length){host.innerHTML=`<div class="empty">Nessun commento sulle ferie ${hcYear()}.${all?'':' Usa COMMENTA per scrivere al negozio.'}</div>`;return}
 host.innerHTML=`<table class="hc-table"><thead><tr><th>Data</th>${all?'<th>Negozio</th>':''}<th>Commento</th><th>Da</th><th>Email al negozio</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${esc(hcDateTime(r.created_at))}</strong></td>${all?`<td>${esc(r.store_name||'—')}</td>`:''}<td class="hc-comment-text">${esc(r.text||'')}</td><td>${esc(r.by||'—')}</td><td class="hc-mail-cell">${hcmMailCell(r)}</td></tr>`).join('')}</tbody></table>`;
}
function hcmOpenModal(){
 const id=hcSingleStore();if(!id)return;const st=actionPlanStore?.(id)||{},cache=typeof holidayPlanningCache!=='undefined'?holidayPlanningCache:null,mail=String((cache&&!cache.all_stores&&String(cache.store?.store_id)===id?cache.store?.email:'')||'').trim();
 showModal('Commenta le ferie · '+(st.name||cache?.store?.name||'Negozio'),`<form class="bf-form hc-modal" id="hcmForm">
  <label>Il tuo commento al negozio<textarea name="c" rows="5" maxlength="2000" required placeholder="Es. Manca ancora la copertura della seconda settimana di agosto: sistemiamola entro venerdì."></textarea></label>
  <p class="muted hc-intro">${mail?`Il negozio riceverà un’email a <b>${esc(mail)}</b>`:'Il negozio riceverà un’email'} con il commento e il PDF con l’overview delle ferie ${hcYear()} inserite fino a ora. Tu sarai in copia.</p>
  <div class="bf-actions"><button type="button" class="btn" data-hcm-cancel>Annulla</button><button type="submit" class="btn primary">Pubblica commento</button></div></form>`,true);
 $('[data-hcm-cancel]').onclick=()=>closeModal();
 $('#hcmForm').onsubmit=e=>{e.preventDefault();const t=e.target.c.value.trim();if(t)void hcmPublish(id,hcYear(),t,e.submitter||e.target.querySelector('[type=submit]'))};
}
async function hcmPublish(id,year,text,btn){
 if(hcBusy)return;hcBusy=true;const old=btn.textContent;btn.disabled=true;btn.textContent='Pubblicazione…';let saved=null;
 try{saved=(await window.agendaCloudApi.request('commentHolidayPlan',{store_id:id,year,text})).comment}
 catch(e){toast(e?.message||'Commento non pubblicato',true);hcBusy=false;if(btn.isConnected){btn.disabled=false;btn.textContent=old}return}
 hcBusy=false;hcmState.rows=[saved,...hcmState.rows];hcmRender();
 await hcmSendEmail(saved,btn,true);closeModal();
}
async function hcmSendEmail(c,btn,afterPublish=false){
 if(hcBusy)return;hcBusy=true;const old=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Invio email…'}const pre=afterPublish?'Commento pubblicato · ':'';
 try{const data=await window.agendaCloudApi.request('getHolidayPlanning',{store_id:c.store_id,year:Number(c.year),__force:true});
  const pdf=actionPlanPdfBytesToBase64(buildHolidayOverviewPdfBytes(hcOverviewDoc(data,c)));
  const r=await window.agendaCloudApi.request('sendHolidayCommentEmail',{comment_id:c.comment_id,pdf_base64:pdf,__timeout:90000});
  const s=r.email_status;toast(s==='SENT'?`${pre}email inviata a ${r.email_to}`:s==='NO_EMAIL'?`${pre}il negozio non ha un’email: nessun invio`:`${pre}email non inviata: ${r.email_error||'errore di invio'}`,s!=='SENT');
  if(r.comment){const nc={...r.comment,store_name:r.comment.store_name||c.store_name};hcmState.rows=hcmState.rows.map(x=>x.comment_id===nc.comment_id?nc:x);hcmRender()}
 }catch(e){toast(pre+(afterPublish?'ma ':'')+'email non inviata: '+(e?.message||'errore'),true)}
 finally{hcBusy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=old}}
}
/* Overview ferie dell'anno, dai dati del planning appena riletti dal backend. */
function hcOverviewDoc(data,c){
 const year=Number(data.year||c.year),emps=(data.employees||[]).filter(e=>e.active===undefined||e.active===true||e.active==='true'||e.active===1),per={};
 for(const p of data.plan||[]){const id=String(p.employee_id),d=String(p.plan_date||'').slice(0,10);if(!d.startsWith(String(year)))continue;const raw=String(p.hours??'').trim().toUpperCase(),x=per[id]||(per[id]={cells:{},months:{},days:0,hours:0,rest:0});
  if(raw==='R'){x.cells[d]='R';x.rest++;continue}const h=Number(raw.replace(',','.'))||0;if(h<=0)continue;x.cells[d]=h;x.days++;x.hours=Math.round((x.hours+h)*100)/100;const m=Number(d.slice(5,7));x.months[m]=Math.round(((x.months[m]||0)+h)*100)/100}
 const rows=emps.map(e=>{const x=per[String(e.employee_id)]||{cells:{},months:{},days:0,hours:0,rest:0},total=Math.round(((Number(String(e.residual_ap_hours??0).replace(',','.'))||0)+(Number(String(e.projected_ac_hours??0).replace(',','.'))||0))*100)/100;
  const dates=Object.keys(x.cells).sort(),runs=[];let cur=null;dates.forEach(d=>{if(cur&&hcKey(hcAdd(new Date(cur.last+'T00:00:00Z'),1))===d){cur.last=d;cur.items.push([d,x.cells[d]])}else{cur={last:d,items:[[d,x.cells[d]]]};runs.push(cur)}});
  const outRuns=[];runs.forEach(r=>{const it=r.items.slice();while(it.length&&it[0][1]==='R')it.shift();while(it.length&&it[it.length-1][1]==='R')it.pop();if(!it.length)return;let days=0,hours=0;it.forEach(p=>{if(p[1]!=='R'){days++;hours+=p[1]}});outRuns.push({from:it[0][0],to:it[it.length-1][0],days,hours:Math.round(hours*100)/100})});
  return {name:String(e.employee_name||'').replace(/\s+/g,' ').trim(),total,planned:x.hours,residual:Math.round((total-x.hours)*100)/100,days:x.days,rest_days:x.rest,months:x.months,runs:outRuns}});
 const t={employees:rows.length,with_holidays:rows.filter(r=>r.days).length,days:rows.reduce((a,r)=>a+r.days,0),planned:Math.round(rows.reduce((a,r)=>a+r.planned,0)*100)/100,total:Math.round(rows.reduce((a,r)=>a+r.total,0)*100)/100};t.residual=Math.round((t.total-t.planned)*100)/100;
 const st=data.store||{},sx=actionPlanStore?.(String(st.store_id||c.store_id))||{};
 const confirmed=[...new Set(hcState.rows.filter(r=>String(r.store_id)===String(c.store_id)&&Number(r.year)===year).flatMap(r=>r.months||[]))].sort((a,b)=>a-b);
 return {store:{name:st.name||c.store_name||sx.name||'',code:st.store_code||sx.code||''},region:sx.region||'',year,employees:rows,totals:t,comment:c.text||'',comment_by:c.by||'',comment_at:c.created_at||'',confirmed:confirmed.length?hcMonthsLabel(confirmed,year):''};
}
function buildHolidayOverviewPdfBytes(doc){
 const W=841.89,H=595.28,M=30,usable=W-2*M,footTop=H-28,INK=[33,41,49],MUTED=[104,113,122],LINE=[222,226,230],SOFT=[248,249,250],ROSE=[152,66,102],ROSE_SOFT=[248,238,243],RED=[176,58,46];
 const rgb=c=>c.map(n=>(n/255).toFixed(3)).join(' ');const pages=[];let content=null,top=0;
 const rect=(x,t,w,h,fill)=>{if(w<=0||h<=0)return;content.push(rgb(fill)+' rg '+x.toFixed(2)+' '+(H-t-h).toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re f')};
 const line=(x1,t1,x2,t2,color=LINE,w=.6)=>content.push(rgb(color)+' RG '+w+' w '+x1.toFixed(2)+' '+(H-t1).toFixed(2)+' m '+x2.toFixed(2)+' '+(H-t2).toFixed(2)+' l S');
 const text=(x,t,size,str,font='F1',color=INK)=>content.push('BT /'+font+' '+size.toFixed(2)+' Tf '+rgb(color)+' rg '+x.toFixed(2)+' '+(H-t-size*.86).toFixed(2)+' Td ('+actionPlanPdfEscape(apPdfClean(str))+') Tj ET');
 const textR=(xr,t,size,str,font='F1',color=INK)=>text(xr-apPdfTextWidth(str,size,font==='F2'),t,size,str,font,color);
 const fit=(str,w,size,bold)=>{str=apPdfClean(str);if(apPdfTextWidth(str,size,bold)<=w)return str;while(str.length>1&&apPdfTextWidth(str+'…',size,bold)>w)str=str.slice(0,-1);return str+'…'};
 const image=(name,x,t,w,h)=>content.push('q '+w+' 0 0 '+h+' '+x+' '+(H-t-h)+' cm /'+name+' Do Q');
 const store=doc.store.name||'Negozio',t=doc.totals,emps=doc.employees,now=hcDateTime(new Date().toISOString());
 const newPage=first=>{content=[];pages.push(content);image('ImFR',M,14,157,12.1);image('ImMI',W-M-32,8,32,23);line(M,38,W-M,38,ROSE,1.2);
  if(first){text(M,46,18,'PLANNING FERIE · OVERVIEW','F2',INK);text(M,68,12,store,'F2',ROSE);text(M,84,8,[doc.store.code?'Codice '+doc.store.code:'',doc.region,'Anno '+doc.year,'Situazione al '+now].filter(Boolean).join('   |   '),'F1',MUTED);top=100}
  else{text(M,46,9,'PLANNING FERIE · '+fit(store,300,9,true)+' · '+doc.year,'F2',MUTED);top=62}};
 const ensure=h=>{if(top+h>footTop-12)newPage(false)};
 newPage(true);
 if(doc.comment){const ls=String(doc.comment).split(/\r?\n/).flatMap(l=>apPdfWrap(l,usable-24,9.4,false));const hh=26+ls.length*12.5+14;rect(M,top,usable,hh,ROSE_SOFT);text(M+12,top+8,6.8,'COMMENTO DEL DM','F2',ROSE);ls.forEach((l,i)=>text(M+12,top+22+i*12.5,9.4,l,'F1',INK));text(M+12,top+22+ls.length*12.5+1,7.2,'— '+(doc.comment_by||'DM')+(doc.comment_at?' · '+hcDateTime(doc.comment_at):''),'F3',MUTED);top+=hh+12}
 const kp=[['DIPENDENTI CON FERIE',`${t.with_holidays} / ${t.employees}`],['GIORNI DI FERIE',String(t.days)],['ORE INSERITE',hcHours(t.planned)+' h'],['ORE SPETTANTI',hcHours(t.total)+' h'],['DA PIANIFICARE',hcHours(t.residual)+' h']],kw=(usable-24)/5;
 kp.forEach((k,i)=>{const x=M+i*(kw+6);rect(x,top,kw,36,i===2||i===4?ROSE_SOFT:SOFT);text(x+9,top+6,6.6,k[0],'F2',MUTED);text(x+9,top+17,12,k[1],'F2',i===2||i===4?ROSE:INK)});top+=46;
 if(doc.confirmed){text(M,top,8,'Mesi già confermati: '+doc.confirmed,'F2',[47,125,79]);top+=14}
 /* Tabella dipendenti x mesi */
 const nameW=150,mW=34,fixW=[38,50,52,56],rowH=16,cols=['GIORNI','INSERITE','SPETTANTI','RESIDUO'];
 const head=()=>{rect(M,top,usable,rowH,ROSE_SOFT);text(M+6,top+4.5,7,'DIPENDENTE','F2',ROSE);HC_MONTHS.forEach((m,i)=>textR(M+nameW+(i+1)*mW-4,top+4.5,7,m.slice(0,3).toUpperCase(),'F2',ROSE));let x=M+nameW+12*mW;cols.forEach((c,i)=>{x+=fixW[i];textR(x-5,top+4.5,7,c,'F2',ROSE)});top+=rowH};
 ensure(rowH*3);text(M,top,9.5,'FERIE INSERITE PER MESE (ore)','F2',ROSE);top+=15;head();
 emps.forEach((e,i)=>{if(top+rowH>footTop-12){newPage(false);head()}if(i%2)rect(M,top,usable,rowH,SOFT);text(M+6,top+4.5,8,fit(e.name,nameW-10,8,true),'F2',e.days?INK:MUTED);
  for(let m=1;m<=12;m++){const v=e.months[m]||0;textR(M+nameW+m*mW-4,top+4.5,8,v?hcHours(v):'·','F1',v?INK:LINE)}
  let x=M+nameW+12*mW;[[String(e.days),INK,'F1'],[hcHours(e.planned),ROSE,'F2'],[hcHours(e.total),INK,'F1'],[hcHours(e.residual),e.residual<0?RED:INK,'F2']].forEach((v,k)=>{x+=fixW[k];textR(x-5,top+4.5,8,v[0],v[2],v[1])});top+=rowH});
 rect(M,top,usable,rowH+1,ROSE_SOFT);text(M+6,top+4.5,8,'TOTALE','F2');for(let m=1;m<=12;m++){const v=emps.reduce((a,e)=>a+(e.months[m]||0),0);textR(M+nameW+m*mW-4,top+4.5,8,v?hcHours(v):'·','F2',v?INK:LINE)}
 {let x=M+nameW+12*mW;[String(t.days),hcHours(t.planned),hcHours(t.total),hcHours(t.residual)].forEach((v,k)=>{x+=fixW[k];textR(x-5,top+4.5,8,v,'F2',k===1?ROSE:INK)})}
 top+=rowH+8;text(M,top,7,'Spettanti = residuo anno precedente + maturato anno in corso. Residuo = spettanti - ore inserite. Le ore sono attribuite al mese di calendario del giorno.','F3',MUTED);top+=18;
 /* Periodi inseriti */
 const withRuns=emps.filter(e=>e.runs.length);
 if(withRuns.length){ensure(40);text(M,top,9.5,'PERIODI INSERITI','F2',ROSE);line(M,top+14,W-M,top+14);top+=22;
  const colW=(usable-20)/2;let col=0,colTop=top,maxTop=top;
  const wd=d=>['dom','lun','mar','mer','gio','ven','sab'][new Date(d+'T12:00:00').getDay()];
  withRuns.forEach(e=>{const ls=e.runs.map(r=>(r.from===r.to?wd(r.from)+' '+apPdfDate(r.from):'dal '+wd(r.from)+' '+apPdfDate(r.from)+' al '+wd(r.to)+' '+apPdfDate(r.to))+' · '+r.days+' gg · '+hcHours(r.hours)+' h');const hh=13+ls.length*11.5+5;
   if(colTop+hh>footTop-12){if(col===0){col=1;colTop=top}else{newPage(false);col=0;top=colTop=62;maxTop=top}}
   const x=M+col*(colW+20);text(x,colTop,8.4,fit(e.name,colW-90,8.4,true),'F2');textR(x+colW,colTop,7.6,`${e.days} gg · ${hcHours(e.planned)} h`,'F2',ROSE);colTop+=13;ls.forEach(l=>{text(x+8,colTop,7.8,l,'F1',INK);colTop+=11.5});colTop+=5;maxTop=Math.max(maxTop,colTop)});
  top=maxTop}
 pages.forEach((c,i)=>{content=c;line(M,footTop,W-M,footTop,LINE,.65);text(M,footTop+7,6.6,'MIROGLIO FASHION  |  FIORELLA RUBINO  |  PLANNING FERIE','F2',MUTED);textR(W-M,footTop+7,6.6,'Situazione al '+now+'  ·  '+(i+1)+' / '+pages.length,'F1',MUTED)});
 const n=pages.length,objs=[],enc=actionPlanPdfBytesFromText,kids=[];for(let i=0;i<n;i++)kids.push((9+2*i)+' 0 R');
 objs[1]=actionPlanPdfBuildObject(1,enc('<< /Type /Catalog /Pages 2 0 R >>'));
 objs[2]=actionPlanPdfBuildObject(2,enc(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>`));
 objs[3]=actionPlanPdfBuildObject(3,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));
 objs[4]=actionPlanPdfBuildObject(4,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
 objs[5]=actionPlanPdfBuildObject(5,enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>'));
 objs[6]=actionPlanPdfBuildStreamObject(6,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_FR_JPEG_SIZE[0]} /Height ${ACTION_PLAN_FR_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,actionPlanPdfBase64Bytes(ACTION_PLAN_FR_JPEG_B64));
 objs[7]=actionPlanPdfBuildStreamObject(7,`/Type /XObject /Subtype /Image /Width ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[0]} /Height ${ACTION_PLAN_MIROGLIO_JPEG_SIZE[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,actionPlanPdfBase64Bytes(ACTION_PLAN_MIROGLIO_JPEG_B64));
 objs[8]=actionPlanPdfBuildObject(8,enc(`<< /Title (${actionPlanPdfEscape(apPdfClean('Planning ferie - '+store+' - '+doc.year))}) /Author (Miroglio Fashion - Fiorella Rubino) /Creator (AGENDA DM) >>`));
 pages.forEach((c,i)=>{const po=9+2*i,co=po+1;objs[po]=actionPlanPdfBuildObject(po,enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /ImFR 6 0 R /ImMI 7 0 R >> >> /Contents ${co} 0 R >>`));objs[co]=actionPlanPdfBuildStreamObject(co,'',enc(c.join('\n')))});
 const total=objs.length-1,header=new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10]),parts=[header],offs=[0];let pos=header.length;for(let i=1;i<=total;i++){offs[i]=pos;parts.push(objs[i]);pos+=objs[i].length}
 let xref=`xref\n0 ${total+1}\n0000000000 65535 f \n`;for(let i=1;i<=total;i++)xref+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
 xref+=`trailer\n<< /Size ${total+1} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${pos}\n%%EOF`;parts.push(enc(xref));return actionPlanPdfConcat(parts);
}
document.addEventListener('click',e=>{
 if(e.target.closest('#holidayCommentBtn')){hcmOpenModal();return}
 const r=e.target.closest('[data-hcm-resend]');if(r){const c=hcmState.rows.find(x=>x.comment_id===r.dataset.hcmResend);if(c)void hcmSendEmail(c,r)}
});
