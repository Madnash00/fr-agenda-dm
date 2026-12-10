/* 10/12/2026: il tasto WOP del NEGOZIO apre il nuovo WOP (Wop2) nella vista
   CALENDARIO in sola lettura (?mode=store-calendar), con le stesse limitazioni:
   tasto solo per il profilo negozio, voce link-wopstore del menu, link
   personalizzabile da Gestione Link. Il tasto WOP di DM/RM non cambia. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8'),app=readFileSync('assets/js/app.js','utf8');
const tag=id=>{const m=html.match(new RegExp('<button[^>]*data-profile-link="'+id+'"[^>]*>'));assert.ok(m,id+' presente');return m[0]};
const store=tag('link-wopstore');
assert.ok(store.includes('data-external-url="https://frofficineai-lang.github.io/Wop2/?mode=store-calendar"'),'NEGOZIO: nuovo WOP in vista calendario sola lettura');
assert.ok(/class="[^"]*\bstore-only\b[^"]*\bhidden\b/.test(store)&&!/admin-only|rm-launch-access/.test(store),'NEGOZIO: tasto riservato al profilo negozio come prima');
assert.ok(!html.includes('madnash00.github.io/wop-app/?mode=store-calendar'),'nessun link negozio al vecchio WOP');
assert.ok(tag('link-wop').includes('data-external-url="https://madnash00.github.io/wop-app/"'),'DM/RM: tasto WOP invariato');
assert.ok(/NEGOZIO:\[[^\n]*link-wopstore/.test(app)||app.includes("'link-wopstore'"),'voce link-wopstore ancora gestita dai menu profilo');
console.log('PASS: WOP negozio sul nuovo WOP (Wop2) in sola lettura, stesse limitazioni');
