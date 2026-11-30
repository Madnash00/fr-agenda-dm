/* Richiesta del 30/11/2026: TEAM SYSTEM anche per il NEGOZIO, sopra WOP, come per gli altri profili. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8'),app=readFileSync('assets/js/app.js','utf8');
const ts=html.indexOf('data-profile-link="link-teamsystem"'),wop=html.indexOf('data-profile-link="link-wopstore"');
assert.ok(ts>0&&ts<wop&&ts<html.indexOf('data-profile-link="link-wop"'),'TEAM SYSTEM sopra WOP');
assert.ok(/<button data-profile-link="link-teamsystem" class="nav-launch-btn rm-launch-access" type="button"/.test(html),'non più riservato ai profili DM/ADMIN');
assert.ok(app.includes("['links','COLLEGAMENTI',[['link-teamsystem','TEAM SYSTEM'],['link-wopstore','WOP · calendario']]]"),'voce NEGOZIO in Gestione Profili');
assert.ok(app.includes('setAccountLinks({},cal?.account_link_defaults);'),'il negozio segue il link predefinito per tutti');
console.log('PASS: TEAM SYSTEM per il NEGOZIO');
