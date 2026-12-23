/* Richiesta del 22/12/2026: Overview DM apre con oggi come prima colonna dopo DM; favicon corretta sul tasto WOP. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const app=readFileSync('assets/js/app.js','utf8'),css=readFileSync('assets/css/app.css','utf8');
assert.ok(app.includes('data-rm-date="${day.ds}"'),'colonne giorno marcate con la data');
assert.ok(app.includes("rmCalendarScrollToToday(host,`${rmCalendarView}|${range.from}|${range.to}`)"),'scorrimento a oggi dopo il render');
assert.ok(app.includes("{const g=rmCalEl('grid');if(g)delete g.dataset.todayScrollKey}"),'a ogni apertura/caricamento si riparte da oggi');
assert.ok(app.includes("table.style.marginRight=")&&app.includes("host.querySelector('thead .rm-dm-col')"),'oggi subito dopo la colonna DM, anche negli ultimi giorni del mese');
assert.ok(existsSync('assets/img/wop-favicon.svg')&&/<svg[\s\S]*>W<\/text><\/svg>/.test(readFileSync('assets/img/wop-favicon.svg','utf8'))&&!/script/i.test(readFileSync('assets/img/wop-favicon.svg','utf8')),'icona WOP locale, senza script');
assert.ok(app.includes("'./assets/img/wop-favicon.svg'")&&app.includes('wop-app|frofficineai-lang'),'favicon WOP per entrambe le app WOP');
assert.ok(css.includes('.sidebar .nav-launch-btn[data-profile-link^="link-wop"]{position:relative;justify-content:center;text-align:center'),'scritta WOP al centro del tasto');
assert.ok(css.includes('.sidebar .nav-launch-btn{justify-content:center;text-align:center;padding-left:32px;padding-right:32px}'),'mobile: scritte centrate in tutti i tasti dei Collegamenti');
console.log('Overview oggi + favicon WOP: OK');
