/* Richiesta del 08/12/2026: Account e Negozi, nelle schede due tasti:
   DISATTIVA (per tutti, conferma scritta DISATTIVA) e DISATTIVA PER ME (solo per il DM, senza conferma). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
const r=app.split('\n'),grab=n=>{const i=r.findIndex(x=>x.startsWith(n));assert.notEqual(i,-1,n);for(let k=1;k<15;k++){const f=r.slice(i,i+k).join('\n');try{new vm.Script(f);return f}catch{}}assert.fail(n)};
const ctx={currentUser:{id:'ADM1',role:'ADMIN'},esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};vm.createContext(ctx);
for(const n of ['function storeIsShared(','function storeStatusBadge(','function storeStatusActionsHtml('])vm.runInContext(grab(n),ctx);
const multi={id:'S1',name:'PISTOIA',active:true,globally_active:true,linked_dms:[{admin_id:'ADM1',display_name:'Dm Uno'},{admin_id:'ADM2',display_name:'Dm Due'}]};
let h=ctx.storeStatusActionsHtml(multi);
assert.ok(h.includes('data-store-off="all">DISATTIVA</button>')&&/data-store-off="me" +title=/.test(h)&&h.includes('DISATTIVATO PER ME (con il suo storico) e attivo per Dm Due'),'negozio condiviso: entrambi i tasti attivi');
h=ctx.storeStatusActionsHtml({id:'S2',name:'SIENA',active:true,globally_active:true,linked_dms:[{admin_id:'ADM1'}]});
assert.ok(!/data-store-off="me"[^>]*disabled/.test(h)&&h.includes('resta nella tua lista come DISATTIVATO PER ME (con il suo storico) ed è disponibile per essere associato da un altro DM'),'unico DM: DISATTIVA PER ME sempre disponibile, il negozio resta associabile');
assert.ok(/status red">DISATTIVATO<.*data-store-on>RIATTIVA/.test(ctx.storeStatusActionsHtml({id:'S3',active:false,globally_active:false})),'disattivato per tutti: etichetta rossa DISATTIVATO e RIATTIVA');
const mine=ctx.storeStatusActionsHtml({id:'S4',active:false,globally_active:true,hidden_for_me:true});
assert.ok(/status off">DISATTIVATO PER ME<.*data-store-on-me>RIATTIVA PER ME/.test(mine)&&mine.includes('resta nella tua lista con il suo storico'),'disattivato per me: etichetta grigia e RIATTIVA PER ME');
assert.ok(ctx.storeStatusBadge({globally_active:false,hidden_for_me:true}).includes('status red">DISATTIVATO<'),'disattivato per tutti prevale');
const conf=grab('function storeConfirmDisattiva(');
assert.ok(conf.includes("non sarà più operativo per nessun utente o DM")&&conf.includes('Resta nella lista dei DM come <b>DISATTIVATO</b>')&&conf.includes("input.value.trim()!=='DISATTIVA'")&&conf.includes('Per confermare scrivi <b>DISATTIVA</b>'),'DISATTIVA: avviso e conferma scritta');
const wire=grab('function wireStoreStatusActions(');
assert.ok(wire.includes("all.onclick=()=>storeConfirmDisattiva(st,")&&wire.includes("request('updateStore',{store_id:st.id,active:false})"),'DISATTIVA per tutti passa dalla conferma');
assert.ok(/me\.onclick=\(\)=>run\(me,\(\)=>window\.agendaCloudApi\.request\('hideStoreForMe'/.test(wire),'DISATTIVA PER ME senza conferma scritta');
assert.ok(app.includes("${storeStatusActionsHtml(st)}<div style=\"display:flex;justify-content:flex-end\"><button class=\"btn primary\">Salva</button></div></form>`);wireStoreStatusActions(st,$('#storeForm'));")&&!app.includes('id="sfActive"'),'scheda Negozi');
assert.ok(app.includes("+(negSt?storeStatusActionsHtml(negSt):")&&app.includes("if(negSt)wireStoreStatusActions(negSt,"),'scheda Account del negozio');
assert.ok(app.includes("request('unhideStoreForMe',{store_id:st.id})")&&app.includes('<td>${storeStatusBadge(st)}</td>')&&api.includes("unhideStoreForMe:['directory'"),'RIATTIVA PER ME e stato nella tabella Negozi');
assert.ok(api.includes("hideStoreForMe:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit']"),'cache API');
// Colonna STATO dell elenco Account
ctx.storeById=id=>({S1:{globally_active:true,hidden_for_me:false},S2:{globally_active:false},S3:{globally_active:true,hidden_for_me:true}})[id]||null;
vm.runInContext(grab('function accountStatusBadge('),ctx);
const badge=(u,role='NEGOZIO',pending=false)=>ctx.accountStatusBadge(u,role,pending);
assert.ok(badge({store_id:'S1',active:1}).includes('status ok">ATTIVO<'),'Account · negozio attivo: ATTIVO verde');
assert.ok(badge({store_id:'S2',active:0}).includes('status red">DISATTIVATO<'),'Account · negozio disattivato per tutti: DISATTIVATO rosso');
assert.ok(badge({store_id:'S3',active:1}).includes('status off">DISATTIVATO PER ME<'),'Account · negozio disattivato per me: DISATTIVATO PER ME grigio');
assert.ok(badge({active:0},'DM').includes('status red">DISATTIVATO<')&&badge({active:1},'DM').includes('status ok">ATTIVO<'),'Account · altri profili: ATTIVO / DISATTIVATO');
assert.ok(badge({store_id:'S1',active:1},'NEGOZIO',true).includes('CREDENZIALI DA CONFIGURARE'),'credenziali mancanti: segnalate come prima');
assert.ok(app.includes('<td>${accountStatusBadge(u,role,pending)}</td>'),'colonna STATO di Account usa le nuove etichette');
console.log('PASS: DISATTIVA e DISATTIVA PER ME');
