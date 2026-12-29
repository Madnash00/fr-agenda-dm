/* ACTION PLAN · PRE-ANALISI YTD e PERIODO AP con i dati Snowflake (29/12/2026).
   I report si aggiornano da soli ogni lunedi' alle 9; qui si leggono e si commentano.
   Le tabelle non si compilano: la Store Manager aggiunge le sue considerazioni.
   Al salvataggio il piano conserva una copia dei numeri visti: un piano chiuso
   continua a mostrare i dati di allora. */
const APD_SECTIONS=[
 {k:'perf',t:'Performance',h:'PERFORMANCE YTD',q:'Cosa spiega questi numeri? Es. quale leva è mancata, in quali mesi, cosa è cambiato nel modo di lavorare.'},
 {k:'team',t:'Team',h:'TEAM YTD',q:'Chi sta crescendo e chi va accompagnato? Es. formazione, turni, assenze, nuovi ingressi.'},
 {k:'stock',t:'Stock',h:'STOCK',q:'Dove manca prodotto e dove ce n’è troppo? Es. taglie, categorie da spingere, esposizione.'},
 {k:'clienti',t:'Clienti',h:'CLIENTI YTD',q:'Come lavoriamo su nuove fidelity e ritorno delle clienti? Es. teleselling, WhatsApp, eventi.'},
 {k:'centro',t:'Centro commerciale',h:'CENTRO COMMERCIALE',q:'Aperture e chiusure, lavori, eventi, concorrenti, andamento del traffico del centro…'}
];
const APD_K={I:0,V:1,F:2,S:3,Q:4,M:5,P:6,H:7},APD_MONTHS=['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
let apdState=null;
const apdN=(x,d=0)=>Number(x).toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'});
const apdOk=x=>x!==null&&x!==undefined&&Number.isFinite(Number(x));
const apdFmt={eur:x=>apdN(x)+' €',eur2:x=>apdN(x,2)+' €',int:x=>apdN(x),d1:x=>apdN(x,1),d2:x=>apdN(x,2),pc:x=>apdN(x*100,1)+'%',pc2:x=>apdN(x*100,2)+'%'};
const apdDiv=(a,b)=>apdOk(a)&&apdOk(b)&&Number(b)!==0?Number(a)/Number(b):null;
const apdSign=(x,d,u)=>{const r=Number(Number(x).toFixed(d));return (r>0?'+':r<0?'−':'±')+apdN(Math.abs(r),d)+u};
const apdDelta=(a,b,pp)=>!apdOk(a)||!apdOk(b)?null:pp?(a-b)*100:Number(b)?((a-b)/Math.abs(b))*100:null;
const apdDeltaTxt=(v,pp)=>v===null?'—':apdSign(v,1,pp?' pp':'%');
const apdCls=(v,dir)=>{const r=v===null?0:Number(Number(v).toFixed(1));return !dir||!r?'':r*dir>0?' is-up':' is-down'};
const apdShort=x=>(x>0?'+':x<0?'−':'')+apdN(Math.abs(x)/1000,Math.abs(x)<9950?1:0)+'k';
const apdKEur=x=>(x>0?'+':x<0?'−':'')+apdN(Math.abs(x))+' €';

/* KPI di un periodo. x={g:[giorni AC,AP],k:[[AC,AP]…]}; a=0 anno in corso, 1 anno precedente. */
function apdKpi(x,a){
 if(!x)return null;const v=k=>x.k[APD_K[k]][a];if(!apdOk(v('I')))return null;
 return {inc:v('I'),ing:apdDiv(v('F'),x.g[a]),vis:v('F'),tick:v('S'),cr:apdDiv(v('S'),v('F')),upt:apdDiv(v('Q'),v('S')),asp:apdDiv(v('V'),v('Q')),atv:apdDiv(v('V'),v('S')),ms:apdDiv(v('M'),v('S')),pz:v('Q'),md:Number(v('P'))?1-v('V')/v('P'):null,ore:v('H'),sph:v('H')>0?v('I')/v('H'):null};
}
function apdDistKpi(d,a){
 if(!d||!d.n0)return null;const b=apdKpi({g:d.g,k:d.k},a),n=d.n0;if(!b)return null;
 return {...b,inc:b.inc/n,tick:b.tick/n,pz:b.pz/n,ore:d.nh?d.k[7][a]/d.nh:null,sph:d.nh&&d.k[7][a]?d.ih[a]/d.k[7][a]:null,tot:d.k[0][a]};
}
const APD_ROWS=[['Incassato','inc','eur',0,1],['Peso sul fatturato del distretto','peso','pc2',1,1],['Ingressi medi giornalieri','ing','d1',0,1],['N° scontrini','tick','int',0,1],['Conversione (CR)','cr','pc',1,1],['UPT · pezzi per scontrino','upt','d2',0,1],['Prezzo medio pezzo (ASP)','asp','eur2',0,1],['Scontrino medio (ATV)','atv','eur2',0,1],['Vendite multiple (MS)','ms','pc',1,1],['Pezzi venduti','pz','int',0,1],['Mark down','md','pc',1,-1],['Ore lavorate','ore','int',0,0],['SPH · incassato per ora','sph','d1',0,1]];
function apdPerfTable(x,d,distName){
 const A=apdKpi(x,0),B=apdKpi(x,1)||{},DA=apdDistKpi(d,0)||{},DB=apdDistKpi(d,1)||{};
 if(!A)return '';const tot=d?.t||[DA.tot,DB.tot];A.peso=apdDiv(A.inc,tot[0]);B.peso=apdDiv(B.inc,tot[1]);
 return '<div class="apd-scroll"><table class="apd-table"><thead><tr><th>KPI</th><th>AC</th><th>AP</th><th>AC vs AP</th><th class="apd-dist">Media distretto'+(distName?'<small>'+esc(distName)+'</small>':'')+'</th><th class="apd-dist">Distretto vs AP</th></tr></thead><tbody>'
 +APD_ROWS.filter(r=>apdOk(A[r[1]])).map(([l,k,f,pp,dir])=>{const dl=apdDelta(A[k],B[k],pp),dd=k==='peso'?null:apdDelta(DA[k],DB[k],pp),F=v=>apdOk(v)?apdFmt[f](v):'—';
  return '<tr><th scope="row">'+l+'</th><td><b>'+F(A[k])+'</b></td><td>'+F(B[k])+'</td><td class="apd-d'+apdCls(dl,dir)+'">'+apdDeltaTxt(dl,pp)+'</td><td class="apd-dist">'+(k==='peso'?'':F(DA[k]))+'</td><td class="apd-dist">'+(k==='peso'?'':apdDeltaTxt(dd,pp))+'</td></tr>'}).join('')+'</tbody></table></div>';
}

/* BRIDGE: INCASSO AP → INGRESSI → CR → UPT → ASP → INCASSO AC.
   Scomposizione logaritmica: ogni leva pesa il suo contributo e la somma e' esatta,
   senza dipendere dall'ordine. ALTRO e' la parte di incasso che non e' vendita di
   capi (gift card, acconti, sartoria): tenerla fuori dall'ASP evita un ponte che va
   in direzione opposta alla tabella. */
function apdBridge(x){
 const v=(k,a)=>Number(x?.k?.[APD_K[k]]?.[a]);if(!x)return null;
 const I=[v('I',0),v('I',1)];if(!(I[0]>0&&I[1]>0&&x.k[0][1]!==null))return null;
 const L=Math.abs(I[0]-I[1])<1e-9?I[0]:(I[0]-I[1])/Math.log(I[0]/I[1]),P=(n,d,a)=>v(n,a)/v(d,a),out=[];
 const add=(k,l,f,ac,ap,pp)=>{if(!(ac>0&&ap>0))return false;out.push({k,l,v:L*Math.log(ac/ap),ac,ap,f,pp});return true};
 if(!(v('S',0)>0&&v('S',1)>0&&v('Q',0)>0&&v('Q',1)>0))return null;
 if(v('F',0)>0&&v('F',1)>0){add('ing','INGRESSI','int',v('F',0),v('F',1));add('cr','CR','pc',P('S','F',0),P('S','F',1),1)}else add('tick','SCONTRINI','int',v('S',0),v('S',1));
 add('upt','UPT','d2',P('Q','S',0),P('Q','S',1));if(!add('asp','ASP','eur2',P('V','Q',0),P('V','Q',1)))return null;out.push({k:'alt',l:'ALTRO',v:L*Math.log((I[0]/v('V',0))/(I[1]/v('V',1))),ac:I[0]-v('V',0),ap:I[1]-v('V',1),f:'eur'});
 return {ac:I[0],ap:I[1],levers:out};
}
const APD_TIPS={ing:'Più o meno clienti entrate in negozio, a parità di resa.',cr:'Quante clienti entrate hanno acquistato: accoglienza, ascolto, camerino, disponibilità taglie.',upt:'Pezzi per scontrino: total look, seconda proposta, accessori.',asp:'Valore medio del pezzo: argomentazione, prodotto a valore, uso dello sconto.',tick:'Numero di scontrini (ingressi non disponibili per questo negozio).',alt:'Incasso che non è vendita di capi: gift card, acconti, sartoria, credito loyalty.'};
function apdBridgeHtml(b,id){
 if(!b)return '<div class="apd-empty">Confronto con l’anno precedente non disponibile: il negozio non ha giorni confrontabili nel periodo.</div>';
 let run=b.ap;const steps=[{l:'INCASSO AP',tot:b.ap},...b.levers.map(x=>{const from=run;run+=x.v;return {...x,from,to:run}}),{l:'INCASSO AC',tot:b.ac}];
 const all=steps.flatMap(s=>s.tot!==undefined?[s.tot]:[s.from,s.to]),mx=Math.max(...all),mn=Math.min(...all),span=Math.max(mx-mn,mx*.02),lo=Math.max(0,mn-span*.55),hi=mx+span*.22,pos=v=>(v-lo)/(hi-lo)*100;
 const worst=b.levers.filter(x=>x.k!=='alt').reduce((a,x)=>!a||x.v<a.v?x:a,null);
 const cols=steps.map((s,i)=>{
  if(s.tot!==undefined)return '<div class="apd-bar is-total"><span class="apd-bar-v" style="bottom:'+pos(s.tot).toFixed(2)+'%"><span class="apd-full">'+apdFmt.eur(s.tot)+'</span><span class="apd-short">'+apdN(s.tot/1000)+'k</span></span><i style="bottom:0;height:'+pos(s.tot).toFixed(2)+'%"></i><b>'+s.l.replace(' ','<br>')+'</b></div>';
  const a=Math.min(s.from,s.to),z=Math.max(s.from,s.to);
  return '<button type="button" class="apd-bar '+(s.v>=0?'is-up':'is-down')+(s.k==='alt'?' is-alt':'')+(s.k===worst.k?' is-active':'')+'" data-apd-lever="'+s.k+'" aria-pressed="'+(s.k===worst.k)+'"><span class="apd-bar-v" style="bottom:'+pos(z).toFixed(2)+'%"><span class="apd-full">'+apdKEur(s.v)+'</span><span class="apd-short">'+apdShort(s.v)+'</span></span><i style="bottom:'+pos(a).toFixed(2)+'%;height:'+Math.max(.8,pos(z)-pos(a)).toFixed(2)+'%"></i><em style="bottom:'+pos(s.from).toFixed(2)+'%"></em><b>'+s.l+'</b></button>'}).join('');
 return '<div class="apd-bridge" data-apd-bridge="'+id+'"><div class="apd-bridge-head"><h5>Dove abbiamo guadagnato e perso incasso</h5><strong class="'+(b.ac>=b.ap?'is-up':'is-down')+'">'+apdKEur(b.ac-b.ap)+'<small>'+apdSign((b.ac/b.ap-1)*100,1,'%')+'</small></strong></div><div class="apd-plot">'+cols+'</div><p class="apd-lever" role="status">'+apdLeverHtml(worst)+'</p><p class="apd-note">Tocca una leva per il dettaglio. La somma delle leve dà esattamente la differenza di incasso; l’asse parte sopra lo zero per rendere leggibili le variazioni. ALTRO = gift card, acconti, sartoria e credito loyalty.</p></div>';
}
function apdLeverHtml(x){const F=apdFmt[x.f],d=x.k==='alt'?null:apdDelta(x.ac,x.ap,x.pp);return '<b>'+x.l+'</b> '+F(x.ap)+' → '+F(x.ac)+' <span class="'+(x.v>=0?'is-up':'is-down')+'">'+(d===null?'':apdDeltaTxt(d,x.pp)+' · ')+apdKEur(x.v)+'</span><small>'+APD_TIPS[x.k]+'</small>'}
function apdBindBridge(root,b){root.querySelectorAll('[data-apd-lever]').forEach(el=>{const go=()=>{root.querySelectorAll('[data-apd-lever]').forEach(o=>{o.classList.toggle('is-active',o===el);o.setAttribute('aria-pressed',String(o===el))});const x=b.levers.find(l=>l.k===el.dataset.apdLever);root.querySelector('.apd-lever').innerHTML=apdLeverHtml(x)};el.onclick=go;el.onmouseenter=go;el.onfocus=go})}
function apdPerfTakeaway(b){if(!b)return '';const s=b.levers.filter(x=>x.k!=='alt').sort((a,z)=>a.v-z.v),w=s[0],t=s[s.length-1];return (w.v<0?'La leva che pesa di più è <b>'+w.l+'</b> ('+apdKEur(w.v)+')':'Tutte le leve sono in crescita')+(t.v>0?(w.v<0?'; a sostenere il risultato è ':'; la più forte è ')+'<b>'+t.l+'</b> ('+apdKEur(t.v)+')':'')+'.'}

/* TEAM: periodo = mesi con ore importate, uguale per ore e venduto. Il livello non si mostra mai. */
const APD_TEAM=[['Fatturato','sales','eur'],['SPH €','sph','d1',1],['Peso ore','ph','pc'],['Peso fatturato','ps','pc'],['Indice resa','ix','d2',2],['Scontrini','tickets','int'],['UPT','upt','d2',1],['ASP','asp','eur2',1],['ATV','atv','eur2',1],['MS','ms','pc',1]];
function apdTeamPeriod(t){const m=Math.min(12,Math.max(1,Number(t.through_month)||1)),y=Number(t.year)||'';return {short:'gen'+(m>1?'–'+APD_MONTHS[m-1]:''),long:'1 gennaio – '+new Date(Date.UTC(y||2026,m,0)).getUTCDate()+' '+['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'][m-1]+(y?' '+y:''),m}}
function apdTeamKpi(r){const n=k=>r&&r[k]!==null&&r[k]!==undefined&&apdOk(r[k])?Number(r[k]):null,s=n('sales'),t=n('tickets'),q=n('pieces'),h=n('hours');return {sales:s,tickets:t,hours:h,sph:h>0?apdDiv(s,h):null,upt:apdDiv(q,t),asp:apdDiv(s,q),atv:t?apdDiv(s,t):null,ms:apdDiv(n('multi'),t)}}
function apdTeamHtml(D){
 const t=D.team||{};
 if(!t.available)return ['','<div class="apd-empty"><b>Ore del team non ancora caricate.</b><br>La tabella compare quando il DM importa il file ORE PERSONALE (Straordinari Negozi).</div>'];
 const P=apdTeamPeriod({...t,year:t.year||String(D.as_of||'').slice(0,4)}),rows=(t.rows||[]).map(r=>({name:r.name,role:r.role,months:Number(r.active_months)||0,raw:r,...apdTeamKpi(r)}));
 const add=k=>rows.reduce((n,r)=>n+(Number(r.raw[k])||0),0),any=k=>rows.some(r=>r.raw[k]!==null&&r.raw[k]!==undefined)?add(k):null;
 const T=apdTeamKpi({hours:add('hours'),sales:t.has_codes?any('sales'):null,tickets:any('tickets'),pieces:any('pieces'),multi:any('multi')}),dt=t.district?apdTeamKpi(t.district):{sph:apdOk(t.district_sph)&&t.district_sph?Number(t.district_sph):null};
 rows.forEach(r=>{r.ph=apdDiv(r.hours,T.hours);r.ps=apdDiv(r.sales,T.sales);r.ix=apdDiv(r.ps,r.ph)});
 const F=(f,v)=>apdOk(v)?apdFmt[f](v):'—',cell=(r,[,k,f,c],tot)=>{const ref=c===2?1:T[k],v=r[k],cls=tot||!c||!apdOk(v)||!apdOk(ref)||Math.abs(v-ref)<ref*.0005?'':v>ref?' is-up':' is-down';return '<td'+(c&&!tot?' class="apd-d'+cls+'"':'')+'>'+F(f,v)+'</td>'};
 const cols=APD_TEAM,up=rows.filter(r=>r.ix!==null&&r.ix>=1).length,n=rows.filter(r=>r.ix!==null).length,cov=apdOk(t.matched_sales)&&Number(t.store_sales)>0?Number(t.matched_sales)/Number(t.store_sales):null,tab=Number(t.tablet_sales)||0,rest=cov===null?0:Number(t.store_sales)-Number(t.matched_sales)-tab,miss=t.has_codes?rows.filter(r=>r.sales===null).map(r=>r.name):[];
 const html='<p class="apd-period-ref">Periodo di riferimento: <b>'+esc(P.long)+'</b> · ore e venduto degli stessi mesi</p>'
  +'<div class="apd-scroll"><table class="apd-table apd-team"><thead><tr><th>Venditrice</th><th class="apd-l">Ruolo</th><th>Ore</th>'+cols.map(c=>'<th>'+c[0]+'</th>').join('')+'</tr></thead><tbody>'
  +rows.map(r=>'<tr><th scope="row">'+esc(r.name)+'</th><td class="apd-l">'+(esc(r.role||'')||'—')+(r.months&&r.months<P.m?' <small>'+r.months+(r.months===1?' mese':' mesi')+'</small>':'')+'</td><td>'+F('int',r.hours)+'</td>'+cols.map(c=>cell(r,c)).join('')+'</tr>').join('')
  +'</tbody><tfoot><tr><th scope="row">Totale team</th><td></td><td>'+F('int',T.hours)+'</td>'+cols.map(c=>cell({...T,ph:1,ps:T.sales===null?null:1,ix:T.sales===null?null:1},c,1)).join('')+'</tr>'
  +(apdOk(dt.sph)?'<tr class="apd-dist"><th scope="row">Media distretto</th><td></td><td></td>'+cols.map(([,k,f,c])=>'<td>'+(c===1?F(f,dt[k]):'')+'</td>').join('')+'</tr>':'')+'</tfoot></table></div>'
  +(t.has_codes?(miss.length?'<p class="apd-warn">Senza venduto perché il codice venditrice non è ancora nei file importati: '+miss.map(esc).join(', ')+'. Si completa da solo con il prossimo import FERIE o ORE PERSONALE.</p>':''):'<p class="apd-warn">In questo negozio quasi tutto il venduto passa da codici cassa non riconducibili alle singole venditrici: il dettaglio per persona non è disponibile.</p>')
  +'<p class="apd-note">Indice resa = quota di fatturato ÷ quota di ore: sopra 1 la venditrice produce più del suo peso in ore. Verde e rosso: sopra o sotto la media del team. Venduto capi, senza gift card e acconti.'+(t.has_codes&&cov!==null?' Attribuito alle venditrici il '+apdFmt.pc(Math.min(1,cov))+' del venduto del negozio'+(tab>=300?'; tablet e senza codice '+apdFmt.eur(tab):'')+(rest>=300?'; altri codici cassa '+apdFmt.eur(rest):'')+'.':'')+'</p>';
 return [n?'<b>'+up+' su '+n+'</b> producono più del loro peso in ore'+(apdOk(T.sph)&&apdOk(dt.sph)?'. SPH negozio <b>'+apdN(T.sph,1)+' €</b> contro '+apdN(dt.sph,1)+' € del distretto.':'.'):'',html];
}

/* STOCK */
const APD_CATS=['JEANS','CAPOSPALLA','PIUMINI','ECOPELLE (GIACCA)','PANTALONI','GONNE','T-SHIRT','FELPA','MAGLIERIA','CAMICIA','ABITO','GIACCHE'];
function apdStockHtml(D){
 const rows=(D.stock||[]).map(([t,g,v,v0,i,i0,e,e0])=>({t,g,v,v0,i,i0,e:Number(e)||0,e0:Number(e0)||0,d:D.district?.s?.[t+'|'+g]||null})).filter(r=>r.v||r.v0||r.i-r.v||r.i0-r.v0);
 if(!rows.length)return ['','<div class="apd-empty">Nessun dato di stock per la stagione in corso.</div>'];
 const ord=r=>{const n=APD_CATS.indexOf(r.g);return (r.t==='ABB'?0:100)+(n<0?50:n)};rows.sort((a,b)=>ord(a)-ord(b)||b.v-a.v);
 const nice=g=>g.toLowerCase().replace(/(^|[\s(·-])([a-zà-ù])/g,(m,p,c)=>p+c.toUpperCase());
 const sum=(f,l)=>{const s=rows.filter(f),k=q=>s.reduce((n,r)=>n+r[q],0),ds=Object.entries(D.district?.s||{}).filter(([key])=>f({t:key.split('|')[0]})).map(x=>x[1]);return {g:l,e:k('e'),e0:k('e0'),v:k('v'),v0:k('v0'),i:k('i'),i0:k('i0'),d:ds.length?[0,1,2,3].map(j=>ds.reduce((n,x)=>n+x[j],0)):null}};
 /* Peso economico: quota di ogni categoria sul venduto in euro della stagione. */
 const TE=rows.reduce((n,r)=>n+r.e,0),TE0=rows.reduce((n,r)=>n+r.e0,0),hasE=TE>0;
 const line=(r,tot)=>{const w=hasE?apdDiv(r.e,TE):null,w0=TE0>0?apdDiv(r.e0,TE0):null,dw=apdDelta(w,w0,1);const so=r.i>0?r.v/r.i:null,so0=r.i0>0?r.v0/r.i0:null,sd=r.d&&r.d[2]>0?r.d[0]/r.d[2]:null,g=r.i-r.v,g0=r.i0-r.v0,dv=r.v0>0?apdDelta(r.v,r.v0):null,dg=g0>0?apdDelta(g,g0):null;
  return '<tr'+(tot?' class="is-tot"':'')+'><th scope="row">'+esc(tot?r.g:nice(r.g))+'</th><td><b>'+apdN(r.v)+'</b></td><td>'+apdN(r.v0)+'</td><td class="apd-d'+apdCls(dv,1)+'">'+apdDeltaTxt(dv)+'</td><td>'+(hasE?apdFmt.eur(r.e):'—')+'</td><td><b>'+(w===null?'—':apdFmt.pc(w))+'</b></td><td class="apd-d'+(r===T?'':apdCls(dw,1))+'">'+(r===T?'':apdDeltaTxt(dw,1))+'</td><td class="apd-d'+(so===null||sd===null||Math.abs(so-sd)<.0005?'':so>sd?' is-up':' is-down')+'">'+(so===null?'—':apdFmt.pc(so))+'</td><td>'+(so0===null?'—':apdFmt.pc(so0))+'</td><td class="apd-dist">'+(sd===null?'—':apdFmt.pc(sd))+'</td><td><b>'+apdN(g)+'</b></td><td>'+apdDeltaTxt(dg)+'</td></tr>'};
 const T=sum(()=>true,'TOTALE'),lag=rows.filter(r=>r.t==='ABB'&&r.i>=30&&r.d&&r.d[2]>0).map(r=>({g:nice(r.g),gap:r.v/r.i-r.d[0]/r.d[2],st:r.i-r.v})).map(r=>({...r,pz:-r.gap*(r.st)})).sort((a,b)=>b.pz-a.pz)[0];
 return [(lag&&lag.gap<0?'Il ritardo più pesante sul distretto è <b>'+lag.g+'</b>: sell-out '+apdSign(lag.gap*100,1,' pp')+' con '+apdN(lag.st)+' capi in giacenza.':'Sell-out in linea o sopra il distretto in tutte le categorie principali.'),
 '<div class="apd-scroll"><table class="apd-table apd-stock"><thead><tr><th>Categoria</th><th>Venduto AC</th><th>Venduto AP</th><th>AC vs AP</th><th>Venduto €</th><th>Peso € AC</th><th>Peso € vs AP</th><th>Sell-out AC</th><th>Sell-out AP</th><th class="apd-dist">Sell-out distretto</th><th>Giacenza AC</th><th>Giacenza vs AP</th></tr></thead><tbody>'+rows.map(r=>line(r)).join('')+line(sum(r=>r.t==='ABB','TOT ABBIGLIAMENTO'),1)+line(sum(r=>r.t!=='ABB','TOT ACCESSORI'),1)+line(T,1)+'</tbody></table></div><p class="apd-note">Pezzi della stagione '+esc(D.season?.label||'')+' contro '+esc(D.season?.prev||'')+' alla stessa data. Peso € = quota della categoria sul venduto in euro della stagione, vs AP in punti percentuali. Sell-out = venduto ÷ immesso in negozio, verde/rosso rispetto alla media del distretto. La giacenza comprende la merce in viaggio.</p>'];
}

/* CLIENTI */
function apdClients(c,a,vis){
 const z=k=>(c?.[k]?.[a])||[0,0,0,0],N=z('N'),F=z('F'),G=z('G'),A=z('A'),S=N[0]+F[0]+G[0]+A[0],T=N[3]+F[3]+G[3]+A[3];if(!S)return null;
 return {nf:N[1],share:apdDiv(N[1],vis),tasso:apdDiv(N[1],N[1]+G[0]),sf:F[0]/S,sn:N[0]/S,sg:(G[0]+A[0])/S,pn:apdDiv(N[2],T),pf:apdDiv(F[2],T),an:apdDiv(N[2],N[0]),af:apdDiv(F[2],F[0]),att:F[1],fr:apdDiv(F[0],F[1])};
}
const APD_CLI=[['New fidelity · nuove clienti','nf','int',0,1],['Share · nuove clienti su ingressi','share','pc2',1,1],['Tasso di fidelizzazione','tasso','pc',1,1],['% scontrini clienti già fidelizzate','sf','pc',1,0],['% scontrini nuove clienti','sn','pc',1,1],['% scontrini non fidelizzati','sg','pc',1,-1],['Peso incasso nuove clienti','pn','pc',1,1],['Peso incasso clienti già fidelizzate','pf','pc',1,0],['Scontrino medio nuove clienti','an','eur2',0,1],['Scontrino medio clienti già fidelizzate','af','eur2',0,1],['Clienti già fidelizzate attive','att','int',0,1],['Frequenza clienti già fidelizzate','fr','d2',0,1]];
function apdClientiHtml(D){
 const y=D.perf?.YTD,vis=a=>y?y.k[2][a]:null,A=apdClients(D.clients,0,vis(0)),B=apdClients(D.clients,1,vis(1))||{},dp=D.district?.p?.YTD,n=D.district?.cn||0,dA=apdClients(D.district?.c,0,dp?dp.k[2][0]:null)||{},dB=apdClients(D.district?.c,1,dp?dp.k[2][1]:null)||{};
 if(!A)return ['','<div class="apd-empty">Nessun dato clienti disponibile per questo negozio.</div>'];
 if(n)for(const o of [dA,dB])for(const k of ['nf','att'])if(apdOk(o[k]))o[k]/=n;
 const gap=apdDelta(A.tasso,dA.tasso,1);
 return ['<b>'+apdN(A.nf)+'</b> nuove fidelity'+(apdOk(B.nf)&&B.nf?' ('+apdDeltaTxt(apdDelta(A.nf,B.nf))+' vs AP)':'')+'; tasso di fidelizzazione <b>'+(A.tasso===null?'—':apdFmt.pc(A.tasso))+'</b>'+(gap===null?'':', '+apdDeltaTxt(gap,1)+' rispetto al distretto')+'.',
 '<div class="apd-scroll"><table class="apd-table"><thead><tr><th>KPI</th><th>AC</th><th>AP</th><th>AC vs AP</th><th class="apd-dist">Media distretto</th><th class="apd-dist">Distretto vs AP</th></tr></thead><tbody>'+APD_CLI.map(([l,k,f,pp,dir])=>{const F=v=>apdOk(v)?apdFmt[f](v):'—',dl=apdDelta(A[k],B[k],pp),dd=apdDelta(dA[k],dB[k],pp);return '<tr><th scope="row">'+l+'</th><td><b>'+F(A[k])+'</b></td><td>'+F(B[k])+'</td><td class="apd-d'+apdCls(dl,dir)+'">'+apdDeltaTxt(dl,pp)+'</td><td class="apd-dist">'+F(dA[k])+'</td><td class="apd-dist">'+apdDeltaTxt(dd,pp)+'</td></tr>'}).join('')+'</tbody></table></div><p class="apd-note">Tasso di fidelizzazione = nuove clienti ÷ (nuove + scontrini di clienti generiche). Frequenza = scontrini per cliente già fidelizzata.</p>'];
}

/* ---------- stato e disegno ---------- */
const apdHost=id=>document.getElementById(id);
const apdPeriodKey=()=>{const q=String(apdHost('apFraction')?.value||'').toUpperCase(),y=Number(apdHost('apYear')?.value);return /^Q[1-4]$/.test(q)&&y?{key:(y-1)+q,q,y}:null};
function apdFields(prefix){return '<div class="hidden" aria-hidden="true">'+AP_YTD_DEF.map(([k])=>'<input type="hidden" id="'+prefix+k+'">').join('')+'</div>'}
/* I 13 valori usati da STEP 04, PDF e salvataggio arrivano ora dai report, non dalla tastiera. */
function apdValues(x){
 const a=apdKpi(x,0),b=apdKpi(x,1);if(!a||!b)return null;const r=(p,q)=>apdOk(p)&&Number(q)?(p/q-1)*100:null,o={sales:a.inc,salesD:r(a.inc,b.inc),visD:r(a.vis,b.vis),cr:a.cr===null?null:a.cr*100,crD:r(a.cr,b.cr),upt:a.upt,uptD:r(a.upt,b.upt),asp:a.asp,aspD:r(a.asp,b.asp),atv:a.atv,atvD:r(a.atv,b.atv),ms:a.ms===null?null:a.ms*100,msD:r(a.ms,b.ms)};
 return Object.values(o).every(v=>apdOk(v))?o:null;
}
function apdFill(prefix,v){AP_YTD_DEF.forEach(([k])=>{const el=apdHost(prefix+k);if(el)el.value=v&&apdOk(v[k])?String(Math.round(v[k]*1e4)/1e4).replace('.',','):''})}
function apdInit(plan,saved){
 const s=saved?.apd&&typeof saved.apd==='object'?saved.apd:null;
 apdState={seq:0,plan,saved:saved||{},frozen:s?.data||null,comments:{...(s?.comments||{})},base:s?.base||null,tab:'perf',data:null,store:'',status:'idle',message:''};
 apdState.byStore={};
 if(plan?.closed&&(apdState.frozen||!s||apdLegacy())){apdState.data=apdState.frozen;apdState.status=apdState.frozen?'frozen':'legacy'}
 apdFill('apy-',saved);apdFill('app-',saved?.period);
}
const apdLegacy=()=>{const v=apdState?.saved;return v&&AP_YTD_DEF.every(([k])=>apdOk(v[k]))?v:null};
async function apdLoad(storeId,force){
 const st=apdState;if(!st||!storeId)return;if(st.status==='frozen'||st.status==='legacy'){apdRender();return}
 if(!force&&st.store===String(storeId)&&(st.status==='ready'||st.status==='loading')){apdRender();return}
 if(st.store&&st.store!==String(storeId)){st.byStore[st.store]=st.comments;st.comments=st.byStore[String(storeId)]||{};st.tab='perf';const own=String(st.plan?.store_id||'')===String(storeId)&&!!st.plan?.plan_id;apdFill('apy-',own?st.saved:null);apdFill('app-',own?st.saved.period:null)}
 const seq=++st.seq;st.store=String(storeId);st.status='loading';st.data=null;apdRender();
 try{const d=await window.agendaCloudApi.request('getActionPlanData',{store_id:String(storeId),...(force?{__force:true}:{})});if(st!==apdState||seq!==st.seq)return;
  /* Piano dell'anno scorso riaperto dopo Capodanno: restano i numeri salvati, non i primi giorni del nuovo anno. */
  if(d?.available&&st.frozen&&String(st.plan?.store_id)===st.store&&Number(st.plan?.period_year)<Number(d.year)&&Number(String(st.frozen.as_of).slice(0,4))<Number(d.year)){st.data=st.frozen;st.status='frozen'}
  else if(d?.available&&!st.frozen&&apdLegacy()&&String(st.plan?.store_id)===st.store&&Number(st.plan?.period_year)<Number(d.year))st.status='legacy';
  else if(d?.available){st.data=!st.plan?.plan_id||st.plan.is_draft?apdYearView(d):d;st.status='ready'}else{st.status='missing';st.message=d?.reason==='STORE_NOT_FOUND'?'Il negozio non è ancora presente nei dati aziendali: succede per le aperture recenti.':'I dati non sono ancora stati caricati.'}
 }catch(e){if(st!==apdState||seq!==st.seq)return;st.status='missing';st.message=e?.code==='UNKNOWN_ACTION'?'Il servizio dati è in aggiornamento.':(e?.message||'Dati non raggiungibili.')}
 if(st.status==='missing'&&st.frozen&&String(st.plan?.store_id)===st.store){st.data=st.frozen;st.status='frozen'}
 apdSync();apdRender();
}
/* GENNAIO: finche' il piano e' in preparazione l'analisi parte dall'anno precedente intero;
   una volta salvato segue lo YTD del nuovo anno, anche se di pochi giorni. */
function apdYearView(d){
 const y=d?.prev;if(!y||!apdKpi(d.perf?.FY,0))return d;const g=d.district;
 return {...d,full:Number(y.year),live_as_of:d.as_of,as_of:y.as_of,perf:{...d.perf,YTD:d.perf.FY},clients:y.clients,team:y.team,district:g?{...g,p:{...g.p,YTD:g.p?.FY},c:y.district_clients,cn:y.cn}:null};
}
const apdYtdLabel=D=>D?.full?'ANNO '+Number(D.full)+' VS '+(Number(D.full)-1):'';
/* I commenti sono stati scritti sull'anno intero: quando i numeri passano al nuovo anno la base resta indicata. */
function apdBaseOf(D,old){const x=D?.full?D.perf?.YTD:null,a=apdKpi(x,0),b=apdKpi(x,1);return a?{y:Number(D.full),inc:Math.round(a.inc),d:b?.inc?Math.round((a.inc/b.inc-1)*1000)/10:null}:old||undefined}
function apdYearNote(){
 const st=apdState,D=st.data,b=st.base;
 if(D?.full)return '<p class="apd-year"><b>Si parte dall’anno '+Number(D.full)+' completo</b>'+(st.plan?.plan_id&&!st.plan.is_draft?'.':', perché il '+(Number(D.full)+1)+' è appena iniziato. Salvato il piano, qui seguirai lo YTD '+(Number(D.full)+1)+'.')+'</p>';
 return b&&D&&apdOk(b.inc)?'<p class="apd-year"><b>Il piano è nato sui numeri '+Number(b.y)+'</b>: incassato '+apdFmt.eur(b.inc)+(apdOk(b.d)?' ('+apdDeltaTxt(Number(b.d))+' vs '+(Number(b.y)-1)+')':'')+'. I COMMENTI si riferiscono a quella base; qui sotto l’anno in corso.</p>':'';
}
/* Il periodo scritto a mano nei vecchi piani (anche H1, H2) resta finche' non si cambia negozio o periodo. */
function apdOwnPeriod(){const st=apdState,pl=st?.plan,v=st?.saved?.period;return pl?.plan_id&&v&&(!st.store||String(pl.store_id)===st.store)&&String(apdHost('apFraction')?.value||'')===String(pl.period_fraction||'')&&Number(apdHost('apYear')?.value)===Number(pl.period_year)&&AP_YTD_DEF.every(([k])=>apdOk(v[k]))?v:null}
function apdSync(){const st=apdState;if(!st)return;const p=apdPeriodKey();if(st.data)apdFill('apy-',apdValues(st.data.perf?.YTD));apdFill('app-',(st.data&&p?apdValues(st.data.perf?.[p.key]):null)||apdOwnPeriod())}
/* Salvando mentre i dati si caricano non si perde la copia gia' nel piano. */
function apdSaved(){const st=apdState;return st?.data||(st?.frozen&&st.plan?.plan_id&&(!st.store||String(st.plan.store_id)===st.store)?st.frozen:null)}
function apdPeriodData(prefix){const d=apdSaved();if(!d)return null;const p=apdPeriodKey();return (prefix==='apy-'?d.perf?.YTD:p&&d.perf?.[p.key])||null}
function apdBridgeOf(prefix){return apdBridge(apdPeriodData(prefix))}
/* Nel riepilogo di STEP 04 gli ingressi sono quelli contati, non ricostruiti dai rapporti. */
function apdRealVisits(calc,prefix){const x=apdPeriodData(prefix);return calc&&x&&apdOk(x.k[2][0])&&apdOk(x.k[2][1])?{...calc,visitsAC:x.k[2][0],visitsAP:x.k[2][1]}:calc}
function apdStatusHtml(){
 const st=apdState;if(st.status==='loading')return '<div class="apd-skeleton" role="status"><span class="sr-only">Carico i dati</span><i></i><i></i><i></i></div>';
 if(st.status==='missing')return '<div class="apd-empty"><b>Dati non disponibili.</b> '+esc(st.message)+'<br>Puoi comunque scrivere i commenti e proseguire. <button type="button" class="btn small" data-apd-retry>RIPROVA</button></div>';
 return '';
}
const apdAsOf=live=>{const st=apdState,d=st.data;return d?.as_of?'<span class="apd-asof">Dati al '+esc(fmtDmy(live&&d.live_as_of||d.as_of))+(st.status==='frozen'?' · copia salvata nel piano':' · aggiornati ogni lunedì')+'</span>':''};
function apdCommentHtml(k){const s=APD_SECTIONS.find(x=>x.k===k),ro=!!apdState.plan?.closed;return '<label class="apd-comment"><span>'+(k==='centro'?'INFO SUL CENTRO COMMERCIALE':'COMMENTI')+'</span><textarea data-apd-comment="'+k+'" rows="'+(k==='centro'?7:3)+'" maxlength="1500" placeholder="'+esc(s.q)+'"'+(ro?' disabled':'')+'>'+esc(apdState.comments[k]||'')+'</textarea></label>'}
function apdLegacyHtml(v){const c=v?apYtdCalculate(v):null;return c?'<p class="apd-warn">Valori inseriti a mano quando il piano è stato compilato.</p>'+apYtdImpactChart(c)+apYtdRecapHtml(v,c):'<div class="apd-empty">Nessun dato salvato per questo piano.</div>'}
function apdSectionHtml(k){
 const st=apdState,D=st.data,s=APD_SECTIONS.find(x=>x.k===k);let take='',body='',bridge=null;
 if(k==='centro')body='<p class="apd-lead">Cosa sta succedendo intorno al negozio? Bastano poche righe.</p>';
 else if(st.status==='legacy')body=k==='perf'?apdLegacyHtml(apdLegacy()):'<div class="apd-empty">Report non presente nei piani compilati prima del 29/12/2026.</div>';
 else if(!D)body=apdStatusHtml();
 else if(k==='perf'){const x=D.perf?.YTD;if(!apdKpi(x,0))body='<div class="apd-empty">Nessuna vendita registrata da inizio anno.</div>';else{bridge=apdBridge(x);take=apdPerfTakeaway(bridge);body=apdPerfTable(x,D.district?.p?.YTD,D.district?.name)+'<p class="apd-note">'+(D.full?'Anno intero':'Da inizio anno')+' a pari giorni: stessi giorni della settimana, solo quelli in cui il negozio era aperto in entrambi gli anni. Media distretto sui negozi confrontabili; ore dai turni pianificati.</p>'+apdBridgeHtml(bridge,'ytd')}}
 else [take,body]=(k==='team'?apdTeamHtml:k==='stock'?apdStockHtml:apdClientiHtml)(D);
 return {bridge,html:'<section class="apd-card"><header><h4>'+(D?.full?s.h.replace('YTD','· '+apdYtdLabel(D)):s.h)+'</h4>'+(k==='centro'||k==='team'?'':apdAsOf(k==='stock'))+'</header>'+(k==='centro'||k==='stock'?'':apdYearNote())+(take?'<p class="apd-take">'+take+'</p>':'')+body+apdCommentHtml(k)+'</section>'};
}
function apdBind(host,b){
 host.querySelectorAll('[data-apd-comment]').forEach(t=>t.oninput=()=>{apdState.comments[t.dataset.apdComment]=t.value;document.querySelectorAll('[data-apd-tab="'+t.dataset.apdComment+'"]').forEach(x=>x.classList.toggle('has-comment',!!t.value.trim()))});
 host.querySelectorAll('[data-apd-retry]').forEach(x=>x.onclick=()=>apdLoad(apdState.store,true));if(b)apdBindBridge(host,b);
}
function apdRenderYtd(){
 const host=apdHost('apd-ytd'),st=apdState;if(!host||!st)return;const i=APD_SECTIONS.findIndex(x=>x.k===st.tab),sec=apdSectionHtml(st.tab);
 const f=document.activeElement,typing=f&&f.dataset?.apdComment===st.tab?[f.selectionStart,f.selectionEnd]:null;
 host.innerHTML='<div class="apd-tabs" role="tablist" aria-label="Report da inizio anno">'+APD_SECTIONS.map(s=>'<button type="button" role="tab" data-apd-tab="'+s.k+'" aria-selected="'+(s.k===st.tab)+'" class="'+(s.k===st.tab?'is-active':'')+(String(st.comments[s.k]||'').trim()?' has-comment':'')+'">'+s.t+'</button>').join('')+'</div>'+sec.html;
 host.querySelectorAll('[data-apd-tab]').forEach(b=>b.onclick=()=>{st.tab=b.dataset.apdTab;apdRenderYtd()});apdBind(host,sec.bridge);
 if(typing){const t=host.querySelector('[data-apd-comment]');if(t){t.focus({preventScroll:true});t.setSelectionRange(...typing)}}
 const next=apdHost('apy-next');if(next)next.textContent=i<APD_SECTIONS.length-1?'AVANTI · '+APD_SECTIONS[i+1].t.toUpperCase()+' →':'CONTINUA AL PERIODO AP →';
}
function apdRenderPeriod(){
 const host=apdHost('apd-period'),st=apdState;if(!host||!st)return;const p=apdPeriodKey(),D=st.data,x=p&&D?.perf?.[p.key],b=x?apdBridge(x):null;let body;
 const label=apdHost('app-period-name');if(label)label.textContent=p?p.q+'/'+(p.y-1)+' vs '+p.q+'/'+(p.y-2):String(apdHost('apFraction')?.value||'—')+' · '+String(apdHost('apYear')?.value||'—');
 if(st.status==='legacy')body=apdLegacyHtml(st.saved.period&&AP_YTD_DEF.every(([k])=>apdOk(st.saved.period[k]))?st.saved.period:null);
 else if(!p&&apdOwnPeriod())body=apdLegacyHtml(apdOwnPeriod());
 else if(!p)body='<div class="apd-empty">Il confronto è disponibile per i periodi Q1, Q2, Q3 e Q4. Puoi cambiarlo in DATI ACTION PLAN.</div>';
 else if(!D)body=apdStatusHtml();
 else if(!apdKpi(x,0))body='<div class="apd-empty">Il negozio non ha vendite in '+p.q+'/'+(p.y-1)+'.</div>';
 else{const end=(p.y-1)+'-'+['03-31','06-30','09-30','12-31'][Number(p.q[1])-1];
  body=((D.live_as_of||D.as_of)<end?'<p class="apd-warn">'+p.q+'/'+(p.y-1)+' è ancora in corso: dati fino al '+esc(fmtDmy(D.live_as_of||D.as_of))+'.</p>':'')+(b?'<p class="apd-take">'+apdPerfTakeaway(b)+'</p>':'')+apdPerfTable(x,D.district?.p?.[p.key],D.district?.name)+'<p class="apd-note">AC = '+p.q+'/'+(p.y-1)+', AP = '+p.q+'/'+(p.y-2)+', a pari giorni.</p>'+apdBridgeHtml(b,'period')}
 host.innerHTML='<section class="apd-card"><header><h4>'+(p?p.q+'/'+(p.y-1)+' vs '+p.q+'/'+(p.y-2):'PERIODO AP')+'</h4>'+apdAsOf(true)+'</header>'+body+'</section>';apdBind(host,b);
}
function apdRender(){apdRenderYtd();apdRenderPeriod();if(typeof apYtdReviewCharts==='function')apYtdReviewCharts()}
/* Un passo avanti nelle 5 sezioni; true quando sono finite. */
function apdAdvance(){const i=APD_SECTIONS.findIndex(x=>x.k===apdState?.tab);if(!apdState||i<0||i>=APD_SECTIONS.length-1)return true;apdState.tab=APD_SECTIONS[i+1].k;apdRenderYtd();document.querySelector('#modalRoot .modal.ap-fullpage .modal-body')?.scrollTo?.({top:0});return false}
function apdBack(){const i=APD_SECTIONS.findIndex(x=>x.k===apdState?.tab);if(!apdState||i<=0)return true;apdState.tab=APD_SECTIONS[i-1].k;apdRenderYtd();return false}

/* Copia salvata nel piano: solo cio' che serve a rivederlo. */
function apdSnapshot(){
 const st=apdState;if(!st)return {};const p=apdPeriodKey(),D=apdSaved(),pick=o=>{const r={};if(o?.YTD)r.YTD=o.YTD;if(p&&o?.[p.key])r[p.key]=o[p.key];return r},bv=b=>b?b.levers.map(l=>[l.l,Math.round(l.v)]):undefined;
 const nums=prefix=>Object.fromEntries(Object.entries(apYtdRead(prefix)).map(([k,v])=>[k,Number.isFinite(v)?v:null]));
 const comments=Object.fromEntries(APD_SECTIONS.map(s=>[s.k,String(st.comments[s.k]||'').trim().slice(0,1500)]).filter(x=>x[1]));
 return {...nums('apy-'),bridge:bv(apdBridgeOf('apy-')),period:{...nums('app-'),bridge:bv(apdBridgeOf('app-'))},apd:{v:1,comments,base:apdBaseOf(D,st.base),data:D?{as_of:D.as_of,full:D.full,live_as_of:D.live_as_of,season:D.season,perf:pick(D.perf),stock:D.stock,clients:D.clients,team:D.team,district:D.district?{name:D.district.name,cn:D.district.cn,p:pick(D.district.p),s:D.district.s,c:D.district.c}:null}:null}};
}
/* btoa accetta solo caratteri semplici: accenti ed emoji dei commenti diventano \uXXXX. */
function apdEncode(o){return btoa(JSON.stringify(o).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')))}
function apdSavedComments(raw){const c=apYtdPrevious(raw)?.apd?.comments||{};return APD_SECTIONS.filter(s=>c[s.k]).map(s=>[s.t.toUpperCase(),c[s.k]])}

/* ---------- AGGIORNA DATI (solo ADMIN) ---------- */
let apdAdmin={status:null,timer:0,busy:false};
function apdAdminRender(){
 const box=apdHost('apDataAdmin');if(!box)return;const show=typeof isSuperAdmin==='function'&&isSuperAdmin()&&currentUser?.role==='ADMIN';box.classList.toggle('hidden',!show);if(!show)return;
 const s=apdAdmin.status,at=s?.generated_at?new Date(s.generated_at):null;
 apdHost('apDataInfo').textContent=apdAdmin.busy?'Aggiornamento in corso: completa la pagina appena aperta…':!s?'':s.available?'Dati al '+fmtDmy(s.as_of)+' · '+s.stores+' negozi · caricati il '+at.toLocaleDateString('it-IT')+' alle '+at.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):'Nessun dato caricato';
 const b=apdHost('apDataRefreshBtn');b.disabled=apdAdmin.busy;b.textContent=apdAdmin.busy?'AGGIORNO…':'AGGIORNA DATI';b.onclick=apdAdminRefresh;
}
async function apdAdminInit(){apdAdminRender();if(apdAdmin.status||apdAdmin.busy||apdHost('apDataAdmin')?.classList.contains('hidden')!==false)return;try{apdAdmin.status=await window.agendaCloudApi.request('getActionPlanDataStatus',{});apdAdminRender()}catch(_){}}
function apdAdminRefresh(){
 const url=String(apdAdmin.status?.page_url||'');if(!/^https:\/\/claude\.ai\//.test(url)){toast('Servizio dati non ancora attivo: serve il backend aggiornato.',true);return}
 const w=window.open(url,'_blank');if(!w){toast('Il browser ha bloccato la nuova scheda: consenti i popup e riprova.',true);return}
 const before=apdAdmin.status.batch,end=Date.now()+10*60000;apdAdmin.busy=true;apdAdminRender();
 const done=(m,err)=>{apdAdmin.busy=false;clearTimeout(apdAdmin.timer);apdAdminRender();toast(m,err)};
 const poll=async()=>{try{const s=await window.agendaCloudApi.request('getActionPlanDataStatus',{check:true,__force:true});if(s?.batch&&s.batch!==before){apdAdmin.status=s;window.agendaCloudApi.clearDomain?.('actionPlan');done('Dati Action Plan aggiornati al '+fmtDmy(s.as_of)+'.');return}}catch(_){}
  if(Date.now()>end){done('Nessun nuovo dato ricevuto: controlla la pagina di aggiornamento.',true);return}apdAdmin.timer=setTimeout(poll,10000)};
 apdAdmin.timer=setTimeout(poll,15000);
}

/* DATA FINE = ultimo giorno del trimestre scelto; resta modificabile e si ricalcola solo se cambiano Q o ANNO. */
function apdQuarterEnd(q,y){const n=/^Q([1-4])$/.exec(String(q||'').toUpperCase()),a=Number(y);return n&&a>=2020&&a<=2100?a+'-'+['03-31','06-30','09-30','12-31'][n[1]-1]:''}
function apdWireEndDate(plan){
 const f=apdHost('apFraction'),y=apdHost('apYear'),e=apdHost('apEndDate');if(!f||!y||!e||plan?.closed)return;
 let last=f.value+'|'+y.value;const set=()=>{const k=f.value+'|'+y.value,v=apdQuarterEnd(f.value,y.value);if(k===last||!v)return;last=k;e.value=v;e.dispatchEvent(new Event('change'))};
 if(!e.value&&!plan?.plan_id)e.value=apdQuarterEnd(f.value,y.value);
 f.addEventListener('change',set);y.addEventListener('input',set);
}
