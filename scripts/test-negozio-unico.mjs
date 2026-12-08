/* Richiesta del 08/12/2026: stessa EMAIL, NOME o LOGIN = stesso negozio. Niente doppioni in
   creazione/import (annulla o aggiungi alla tua lista); unione dei doppioni esistenti (ADMIN). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('assets/js/app.js','utf8'),html=readFileSync('index.html','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
assert.ok(app.includes("password:$('#asPw').value,confirm_flow:true});if(created?.needs_confirmation){storeMatchDialog(created.matches||[],dati);return}"),'creazione: il negozio esistente apre la conferma, nessuna creazione');
const r=app.split('\n'),grab=n=>{const i=r.findIndex(x=>x.startsWith(n));assert.notEqual(i,-1,n);for(let k=1;k<12;k++){const f=r.slice(i,i+k).join('\n');try{new vm.Script(f);return f}catch{}}assert.fail(n)};
const ctx={esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};vm.createContext(ctx);vm.runInContext(grab('function storeMatchRowsHtml('),ctx);
const rows=ctx.storeMatchRowsHtml([{store_id:'S1',name:'PISTOIA',store_code:'339',email:'p@x',username:'fr339',why:['NOME','EMAIL'],dms:['Dm Uno'],mine:false},{store_id:'S2',name:'PISTOIA',why:['NOME'],dms:[],mine:true}],true);
assert.ok(rows.includes('value="S1" checked')&&!rows.includes('value="S2"')&&rows.includes('Stesso NOME, EMAIL')&&rows.includes('DM: Dm Uno')&&rows.includes('già nella tua lista'),'elenco dei negozi esistenti con motivo e DM; quelli già miei non selezionabili');
const dlg=grab('function storeMatchDialog(');
assert.ok(dlg.includes("request('createStore',{...dati,link_store_id:id})")&&dlg.includes('Aggiungi alla mia lista')&&dlg.includes('storeMatchCancel'),'si può solo annullare o aggiungere alla propria lista');
assert.ok(app.includes('data-import-link="${esc(r.row)}" checked> Aggiungi alla mia lista')&&app.includes("rows,link_rows:importLinks()})"),'import: spunta per aggiungere l esistente');
assert.ok(html.includes('<button id="duplicateStoresBtn" class="btn super-admin-only hidden" type="button">NEGOZI DOPPI</button>')&&app.includes("$('#duplicateStoresBtn').onclick=openDuplicateStores"),'negozi doppi: tasto ADMIN');
const dup=app.slice(app.indexOf('async function openDuplicateStores('),app.indexOf('function addStore('));
assert.ok(dup.includes("request('mergeDuplicateStores',{})")&&dup.includes("input.value.trim()!=='UNISCI'")&&dup.includes("request('mergeDuplicateStores',{apply:true,select:sel,expect})")&&!/data-dup-pick value=[^>]*checked>/.test(dup)&&dup.includes('DA VERIFICARE'),'anteprima, scelta gruppi, conferma UNISCI, conflitti esclusi');
assert.ok(api.includes("mergeDuplicateStores:['directory'"),'cache API');
console.log('PASS: NEGOZIO UNICO (creazione, import, doppioni)');
