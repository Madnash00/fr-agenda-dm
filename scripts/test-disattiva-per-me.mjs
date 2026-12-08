/* Richiesta del 08/12/2026: Account e Negozi, nelle schede due tasti:
   DISATTIVA (per tutti, conferma scritta DISATTIVA) e DISATTIVA PER ME (solo per il DM, senza conferma). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
const r=app.split('\n'),grab=n=>{const i=r.findIndex(x=>x.startsWith(n));assert.notEqual(i,-1,n);for(let k=1;k<15;k++){const f=r.slice(i,i+k).join('\n');try{new vm.Script(f);return f}catch{}}assert.fail(n)};
const ctx={currentUser:{id:'ADM1',role:'ADMIN'},esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};vm.createContext(ctx);
for(const n of ['function storeIsShared(','function storeStatusActionsHtml('])vm.runInContext(grab(n),ctx);
const multi={id:'S1',name:'PISTOIA',active:true,linked_dms:[{admin_id:'ADM1',display_name:'Dm Uno'},{admin_id:'ADM2',display_name:'Dm Due'}]};
let h=ctx.storeStatusActionsHtml(multi);
assert.ok(h.includes('data-store-off="all">DISATTIVA</button>')&&/data-store-off="me" +title=/.test(h)&&h.includes('resta attivo per Dm Due'),'negozio condiviso: entrambi i tasti attivi');
h=ctx.storeStatusActionsHtml({id:'S2',name:'SIENA',active:true,linked_dms:[{admin_id:'ADM1'}]});
assert.ok(!/data-store-off="me"[^>]*disabled/.test(h)&&h.includes('resta disponibile per essere associato in futuro da un altro DM'),'unico DM: DISATTIVA PER ME sempre disponibile, il negozio resta associabile');
assert.ok(ctx.storeStatusActionsHtml({id:'S3',active:false}).includes('data-store-on>RIATTIVA'),'negozio disattivo: RIATTIVA');
const conf=grab('function storeConfirmDisattiva(');
assert.ok(conf.includes("non sarà più visibile per nessun utente o DM")&&conf.includes("input.value.trim()!=='DISATTIVA'")&&conf.includes('Per confermare scrivi <b>DISATTIVA</b>'),'DISATTIVA: avviso e conferma scritta');
const wire=grab('function wireStoreStatusActions(');
assert.ok(wire.includes("all.onclick=()=>storeConfirmDisattiva(st,")&&wire.includes("request('updateStore',{store_id:st.id,active:false})"),'DISATTIVA per tutti passa dalla conferma');
assert.ok(/me\.onclick=\(\)=>run\(me,\(\)=>window\.agendaCloudApi\.request\('hideStoreForMe'/.test(wire),'DISATTIVA PER ME senza conferma scritta');
assert.ok(app.includes("${storeStatusActionsHtml(st)}<div style=\"display:flex;justify-content:flex-end\"><button class=\"btn primary\">Salva</button></div></form>`);wireStoreStatusActions(st,$('#storeForm'));")&&!app.includes('id="sfActive"'),'scheda Negozi');
assert.ok(app.includes("+(negSt?storeStatusActionsHtml(negSt):")&&app.includes("if(negSt)wireStoreStatusActions(negSt,"),'scheda Account del negozio');
assert.ok(api.includes("hideStoreForMe:['directory','calendar','holiday','holidayConsolidated','overtime','actionPlan','audit']"),'cache API');
console.log('PASS: DISATTIVA e DISATTIVA PER ME');
