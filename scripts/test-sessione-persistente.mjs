// Sessione persistente: rientro senza login dopo il background (mobile) o in una nuova scheda.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import vm from 'node:vm';
const api=readFileSync('assets/js/cloud-api.js','utf8'),app=readFileSync('assets/js/app.js','utf8');
const start=api.indexOf('const agendaClientKind='),end=api.indexOf('const AGENDA_READ_CACHE_TTL');
assert.ok(start>0&&end>start,'blocco sessione trovato');
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),get size(){return m.size}}};
const local=store();
const tab=(ua='Mozilla/5.0 (Windows NT 10.0)',touch=0)=>{const ctx={sessionStorage:store(),localStorage:local,navigator:{userAgent:ua,maxTouchPoints:touch},JSON,Date,String,Number,console};vm.createContext(ctx);vm.runInContext(api.slice(start,end)+';globalThis.S=AgendaSession;globalThis.K=agendaClientKind;',ctx);return ctx};
// Riconoscimento dispositivo
assert.equal(tab('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)').K(),'mobile');
assert.equal(tab('Mozilla/5.0 (Linux; Android 14; Pixel 8)').K(),'mobile');
assert.equal(tab('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',5).K(),'mobile','iPad in modalita desktop');
assert.equal(tab('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',0).K(),'desktop');
assert.equal(tab().K(),'desktop');
assert.ok(/request\('login',\{username,password,client:agendaClientKind\(\)\}\)/.test(api),'il login comunica il tipo di dispositivo');
// Login, app chiusa dal sistema in background (sessionStorage perso), riapertura
const a=tab('iPhone');a.S.setSession('tok-A',{user_id:'STO1',role:'STORE'});
const reopened=tab('iPhone');assert.equal(reopened.S.getToken(),'tok-A','riapertura: si rientra senza login');
assert.equal(reopened.S.getUser().user_id,'STO1');
// Due schede con utenti diversi restano separate
const b=tab();b.S.setSession('tok-B',{user_id:'ADM1'});
assert.equal(a.S.getToken(),'tok-A','la scheda A conserva il proprio utente');
// ESCI nella scheda A non chiude la sessione salvata dalla scheda B
a.S.clearSession();assert.equal(tab().S.getToken(),'tok-B','ESCI in A non tocca la sessione piu recente di B');
// ESCI nella scheda che ha la sessione salvata: alla riapertura serve il login
b.S.clearSession();assert.equal(tab().S.getToken(),'','dopo ESCI la riapertura chiede il login');
// Riavvio con rete assente: la sessione non viene cancellata
assert.ok(/if\(err\?\.code!=='API_UNAVAILABLE'\)window\.AgendaSession\.clearSession\(\)/.test(app),'rete assente alla riapertura: sessione conservata');
assert.ok(/request\('getSession',\{\}\);break\}catch\(e\)\{if\(e\?\.code!=='API_UNAVAILABLE'\|\|attempt>=2/.test(app),'riapertura: fino a 3 tentativi prima di chiedere il login');
console.log('PASS: Sessione persistente (rientro dopo background, schede separate, ESCI, rete assente)');
