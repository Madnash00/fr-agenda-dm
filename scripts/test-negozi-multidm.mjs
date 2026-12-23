/* Richiesta del 23/12/2026: negozi multi-DM, archivio comune e importazione dell'anagrafica. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('assets/js/app.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
assert.ok(app.includes("request('getStoreArchive',{})")&&app.includes('id="asArchiveSearch"'),'ricerca nell\'archivio comune in NUOVO NEGOZIO');
assert.ok(app.includes("mail.addEventListener('input',check)")&&app.includes('Questa email è già in archivio.'),'email gia\' presente: proposta immediata');
assert.ok(app.includes("request('createStore',{link_store_id:st.store_id"),'IMPORTA collega il negozio esistente, non ne crea uno nuovo');
assert.ok(app.includes('id="storeMatchLink">IMPORTA NEGOZIO</button>'),'anche dalla segnalazione del backend si importa');
assert.ok(app.includes('non vengono importate')&&app.includes('sono condivisi'),'chiaro cosa si importa e cosa no');
assert.ok(app.includes("$('#asRegionTouched').value==='1'"),'la regione proposta di default non sostituisce quella del negozio');
assert.ok(api.includes("getStoreArchive:0,")&&api.includes("getStoreArchive:'directory',"),'archivio sempre aggiornato');
console.log('Negozi multi-DM: OK');
