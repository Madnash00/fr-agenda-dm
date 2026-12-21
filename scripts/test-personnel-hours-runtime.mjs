/* Esecuzione reale del modulo ORE LAVORATE.
   I controlli statici non intercettano un identificatore mancante usato dentro una
   funzione: il modulo viene quindi eseguito davvero, con un foglio di prova, fino a
   produrre le righe da inviare. Un riferimento non definito (es. "round is not
   defined") fa fallire questo test invece di arrivare all'utente. */
import assert from 'node:assert';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src=readFileSync('assets/js/personnel-hours.js','utf8');
const body=src.slice(src.indexOf("'use strict';")+13,src.lastIndexOf('})();'));

// Foglio DB YTD minimo: due venditrici, due mesi, un negozio.
const matrix=[
 ['MAGA','DESC','COMM','NOME','DATA','PVNA','OREL','INSEPREV','AM','NOMEAM','DM','NOMEDM','STATUS','TIGE','SOTI','MESE'],
 ['41980','RAVENNA C.C.ESP','','GIUSTI ELISABETTA',260103,'',6,'','','','','','APERTO','','','Gennaio'],
 ['41980','RAVENNA C.C.ESP','','GIUSTI ELISABETTA',260210,'',4.5,'','','','','','APERTO','','','Febbraio'],
 ['41980','RAVENNA C.C.ESP','','PIOLI KIMBERLEY',260104,'',5,'','','','','','APERTO','','','Gennaio'],
 ['41980','RAVENNA C.C.ESP','','TOTALE',260104,'',99,'','','','','','APERTO','','','Gennaio'],
 ['41980','RAVENNA C.C.ESP','','CHIUSA SILVIA',260105,'',8,'','','','','','CHIUSO','','','Gennaio'],
];
let workbookNames=[];
const el=()=>({addEventListener(){},click(){},querySelectorAll:()=>[],classList:{add(){},remove(){},toggle(){}},files:[],value:'',set innerHTML(v){},set textContent(v){}});
const sandbox={
 console,assert,Math,Number,String,Object,Array,Boolean,JSON,Date,Set,Map,Error,RegExp,isFinite,isNaN,parseInt,parseFloat,Promise,
 btoa:s=>Buffer.from(s,'binary').toString('base64'),
 document:{querySelector:()=>el(),querySelectorAll:()=>[]},
 XLSX:{read:()=>({Sheets:{'DB YTD':{'!ref':'A1:P'+matrix.length}},SheetNames:['DB YTD'],Workbook:{Names:workbookNames}}),utils:{decode_range:ref=>{const m=String(ref).match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);const col=c=>c.split('').reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1;return {s:{r:Number(m[2])-1,c:col(m[1])},e:{r:Number(m[4])-1,c:col(m[3])}}},sheet_to_json:(sh,opts)=>{const r=opts&&opts.range;const end=!r?matrix.length-1:typeof r==='object'?r.e.r:Number(String(r).match(/(\d+)$/)[1])-1;return matrix.slice(0,end+1)}}},
 ensureXlsx:async()=>{},esc:String,toast(){},showModal(){},renderOvertimeCheck(){},
 overtimeCheckCache:null,currentUser:{role:'ADMIN'},app:{stores:[{name:'RAVENNA',code:'',active:1}]},
 loadOvertimeCheck:async()=>{},
};
/* Il risolutore vive in app.js: qui si usa quello vero, cosi' il test verifica
   anche che le due parti restino collegate. */
const appSrc=readFileSync('assets/js/app.js','utf8');
const rs=appSrc.indexOf('function agendaStoreMatchKey(');
const re=appSrc.indexOf('\n}',appSrc.indexOf('function agendaResolveStoreName('))+2;
sandbox.agendaResolveStoreName=new Function('app',appSrc.slice(rs,re)+';return agendaResolveStoreName;')({stores:[{name:'RAVENNA',code:'',active:1}]});
sandbox.window=sandbox; sandbox.globalThis=sandbox;
vm.createContext(sandbox);
vm.runInContext(body+'\n;globalThis.__test={parseWorkbook,encodeFile,round,canonicalStoreName};',sandbox);
const api=sandbox.__test;
assert.equal(typeof api.round,'function','round deve essere definita');
assert.equal(typeof api.encodeFile,'function','encodeFile deve essere definita');
assert.equal(typeof sandbox.agendaPersonnelBase64,'function','L\'export agendaPersonnelBase64 deve restare disponibile');

// Percorso completo: e' qui che l'assenza di round faceva fallire l'import.
const file={arrayBuffer:async()=>new Uint8Array(8).buffer,name:'Fatturato.xlsx',size:1024};
const parsed=await api.parseWorkbook(file,2026,new Set([1,2]));
assert.equal(parsed.rows.length,2,'Due venditrici attese, escluse TOTALE e la riga CHIUSO');
const giusti=parsed.rows.find(r=>r.employee_name==='GIUSTI ELISABETTA');
assert.ok(giusti,'La venditrice deve essere presente');
assert.equal(giusti.work_hours,10.5,'Le ore dei due mesi devono essere sommate e arrotondate');
assert.deepEqual(giusti.monthly_hours,{1:6,2:4.5},'Le ore vanno tenute per mese');
assert.equal(giusti.store_name,'RAVENNA','Il nome deve essere ricondotto all\'anagrafica');
assert.ok(!parsed.rows.some(r=>/TOTALE/i.test(r.employee_name)),'Le righe di totale vanno escluse');

// Mesi fuori dal perimetro degli straordinari: esclusi, non sommati.
const ridotto=await api.parseWorkbook(file,2026,new Set([1]));
assert.equal(ridotto.rows.find(r=>r.employee_name==='GIUSTI ELISABETTA').work_hours,6,'Solo il mese confrontabile');
assert.deepEqual(ridotto.monthsExcluded,[2],'Il mese escluso va segnalato');

// La codifica del file non deve regredire.
assert.equal(api.encodeFile(new Uint8Array([72,105])),'SGk=','encodeFile deve restituire base64');
assert.throws(()=>api.encodeFile({length:18500001}),/18 MB/,'Il limite di dimensione deve restare');

// Filtro automatico del file piu' corto dei dati: i mesi aggiunti in coda devono essere letti lo stesso.
workbookNames=[{Name:'_xlnm._FilterDatabase',Ref:"'DB YTD'!$A$1:$P$3"}];
matrix.push(['41980','RAVENNA C.C.ESP','','GIUSTI ELISABETTA',261107,'',7,'','','','','','APERTO','','','Novembre']);
const conNov=await api.parseWorkbook(file,2026,new Set([1,2,11]));
assert.deepEqual(conNov.rows.find(r=>r.employee_name==='GIUSTI ELISABETTA').monthly_hours,{1:6,2:4.5,11:7},'Le righe oltre il filtro automatico (novembre) vanno lette');

// Lettura "dense" (quella reale con SheetJS): righe vuote non create, valori nelle celle .v
{const denseRows=[];denseRows[0]=matrix[0].map(v=>({v}));denseRows[1]=matrix[1].map(v=>v===''?undefined:{v});denseRows[5000]=matrix[matrix.length-1].map(v=>v===''?undefined:{v});
 const denseSheet=Object.assign(denseRows,{'!ref':'A1:P631411'});const prevRead=sandbox.XLSX.read;sandbox.XLSX.read=(buf,opts)=>{assert.equal(opts.dense,true,'lettura in modalita dense');assert.deepEqual(opts.sheets,['DB YTD']);return {Sheets:{'DB YTD':denseSheet},SheetNames:['DB YTD'],Workbook:{Names:[]}}};
 const pd=await api.parseWorkbook(file,2026,new Set([1,11]));sandbox.XLSX.read=prevRead;
 assert.deepEqual(pd.rows.find(r=>r.employee_name==='GIUSTI ELISABETTA').monthly_hours,{1:6,11:7},'modalita dense: righe lette anche dopo righe vuote');
 assert.ok(/^MAGA;DESC;NOME;MESE;OREL\n41980;RAVENNA C.C.ESP;GIUSTI ELISABETTA;1;6/.test(pd.archiveCsv),'archivio CSV delle ore mensili');}
// 21/12/2026: import senza vincolo sui mesi degli straordinari (confronto ricalcolato dal backend V51).
await assert.rejects(api.parseWorkbook(file,2026,null),/MARZO/,'un buco tra i mesi del file resta un errore');
matrix.pop();workbookNames.length=0;
{const tutti=await api.parseWorkbook(file,2026,null);
 assert.equal(tutti.throughMonth,2,'mese finale = ultimo mese presente nel file');
 assert.deepEqual(tutti.monthsExcluded,[],'nessun mese escluso');
 assert.deepEqual(tutti.rows.find(r=>r.employee_name==='GIUSTI ELISABETTA').monthly_hours,{1:6,2:4.5},'tutti i mesi del file salvati');}
{const hs=readFileSync('assets/js/personnel-hours.js','utf8');
 assert.ok(hs.includes("const parsed=await parseWorkbook(file,year,null),rows=parsed.rows;")&&!hs.includes("Importa prima gli straordinari"),'le ore si possono importare prima o dopo gli straordinari');}
console.log('PASS: il modulo ORE LAVORATE si esegue e produce le righe attese');
