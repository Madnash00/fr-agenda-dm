/* Audit & Export › Backup database (10/12/2026, backend V41): box riservata al
   profilo ADMIN con ESPORTA (intero database in JSON) e IMPORTA (sostituisce
   tutti i dati, con conferma scritta IMPORTA, poi ricarica l'app). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('index.html','utf8'),app=readFileSync('assets/js/app.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
const audit=html.slice(html.indexOf('<section id="page-audit"'),html.indexOf('</section>',html.indexOf('<section id="page-audit"')));
const card=audit.match(/<div class="card dbbackup-card[^"]*"[\s\S]*?<div id="dbBackupStatus"><\/div><\/div>/);
assert.ok(card,'box Backup database dentro Audit & Export');
assert.ok(/class="card dbbackup-card super-admin-only"/.test(card[0]),'box visibile solo al profilo ADMIN');
assert.ok(card[0].includes('id="dbBackupExport"')&&/<input type="file" id="dbBackupImport" accept="application\/json,\.json" hidden>/.test(card[0]),'tasti ESPORTA e IMPORTA');
{const m=api.match(/EXPECTED_BACKEND_BUILD\s*=\s*['"][^'"]*-v(\d+)['"]/);assert.ok(m&&Number(m[1])>=41,'frontend allineato a un backend con il backup (V41 o successivo)');}
const start=app.indexOf("const DB_BACKUP_FORMAT="),end=app.indexOf('function dbBackupWire(');
assert.ok(start>0&&end>start,'funzioni backup presenti');
const ctx={JSON,Object,Array,Number,String,Error,Date,esc:s=>String(s)};vm.createContext(ctx);
vm.runInContext(app.slice(start,end).replace(/^const /gm,'var '),ctx);
assert.equal(ctx.dbBackupFileName(new Date(2026,11,10,9,5)),'AGENDA_DM_backup_2026-12-10_0905.json','nome file con data e ora');
const good={format:'AGENDA_DM_DATABASE_BACKUP',sheets:{ADMINS:{headers:['admin_id'],rows:[['ADM1']]},STORES:{headers:['store_id'],rows:[['S1'],['S2']]},CALENDAR_EVENTS:{headers:['event_id'],rows:[]}}};
assert.equal(ctx.dbBackupParse(JSON.stringify(good)).sheets.STORES.rows.length,2,'backup valido accettato');
for(const [bad,why] of [['{',/JSON valido/],[JSON.stringify({format:'ALTRO',sheets:{}}),/non è un backup/],[JSON.stringify({format:'AGENDA_DM_DATABASE_BACKUP',sheets:{ADMINS:{headers:[],rows:[]}}}),/incompleto/],[JSON.stringify({...good,sheets:{...good.sheets,X:{headers:[]}}}),/Foglio X/]])
 assert.throws(()=>ctx.dbBackupParse(bad),why,'file non valido rifiutato prima di chiamare il backend');
const sum=ctx.dbBackupSummary(good);assert.equal(sum.total,3);assert.equal(sum.sheets,3);
const imp=app.slice(app.indexOf('async function dbBackupImport('),app.indexOf('function dbBackupWire('));
assert.ok(imp.includes("backup:b,confirm:'IMPORTA',__timeout:390000")&&imp.includes("confirm:'IMPORTA'")&&imp.includes("request('importDatabaseBackup'")&&imp.includes('clearCache()')&&imp.includes('location.reload()'),'import confermato, cache svuotata e app ricaricata');
assert.ok(app.includes("input.value.trim()!=='IMPORTA'")&&app.includes("ok.disabled=input.value.trim()!=='IMPORTA'"),'conferma scritta IMPORTA obbligatoria');
assert.ok(/if\(!isSuperAdmin\(\)\)return;const btn=\$\('#dbBackupExport'\)/.test(app)&&imp.startsWith('async function dbBackupImport(file){\n if(!isSuperAdmin()||!file)return;'),'azioni bloccate per i profili non ADMIN');
assert.ok(app.includes("dbBackupWire();"),'tasti collegati');
console.log('PASS: Audit & Export › Backup database (export, import con conferma, solo ADMIN)');
