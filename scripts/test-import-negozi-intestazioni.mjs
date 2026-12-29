/* Import negozi da Excel, 29/12/2026: il format anagrafica usa "Email Negozio" e ha anche
   "Email DM" ed "Email RM", che non devono mai finire nell'email del negozio. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const api=readFileSync('assets/js/cloud-api.js','utf8'),riga=n=>api.match(new RegExp('^\\s*(?:const|function) '+n+'\\b.*$','m'))[0];
const ctx={};vm.createContext(ctx);vm.runInContext(['HEADER_MAP','cleanHeader','normalizeImportHeaders','normalizeImportRows'].map(riga).join('\n'),ctx);
const leggi=h=>ctx.normalizeImportRows([h,['OUTLET PROVA','negozio@example.com','04999','4999','Lazio','DM PROVA','dm@example.com','rm@example.com']])[0];
for(const col of ['Email Negozio','Email','EMAIL NEGOZIO ','E-mail Negozio']){
 const r=leggi(['Negozio',col,'ID','PW','REGIONE','DM','Email DM','Email RM']);
 assert.equal(r.email,'negozio@example.com','colonna "'+col+'"');
 assert.equal(r.username,'04999','ID con lo zero iniziale');assert.equal(r.store_code,'04999');assert.equal(r.region,'Lazio');
}
assert.throws(()=>leggi(['Negozio','X','ID','PW','REGIONE','DM','Email DM','Email RM']),/Colonna obbligatoria mancante: email/,'Email DM/RM non sostituiscono l email del negozio');
console.log('PASS: import negozi, intestazioni del format anagrafica');
