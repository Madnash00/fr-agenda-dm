/* Richiesta del 22/12/2026: COMMENTI FERIE del DM (email al negozio con overview PDF)
   e commento facoltativo nella CONFERMA FERIE. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8'),hc=readFileSync('assets/js/holiday-confirm.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
assert.ok(html.includes('<button id="holidayConfirmBtn" class="btn primary hidden" type="button">INVIA CONFERMA</button>\n   <button id="holidayCommentBtn" class="btn hidden" type="button">COMMENTA</button>'),'COMMENTA accanto a INVIA CONFERMA');
const a=html.indexOf('id="holidayConfirmPanel"'),b=html.indexOf('id="holidayCommentPanel"'),c=html.indexOf('id="holidayPlanningAuditPanel"');
assert.ok(a>0&&b>a&&c>b&&html.slice(b,c).includes('<h3>COMMENTI FERIE</h3>'),'card COMMENTI FERIE dopo CONFERMA FERIE e prima del Registro');
assert.ok(hc.includes("$('#holidayCommentBtn')?.classList.toggle('hidden',!(dm&&single))"),'COMMENTA solo per il DM con un negozio');
assert.ok(hc.includes("request('commentHolidayPlan',{store_id:id,year,text})")&&hc.includes("request('sendHolidayCommentEmail',{comment_id:c.comment_id,pdf_base64:pdf"),'commento salvato, poi email con PDF');
assert.ok(hc.includes("request('getHolidayPlanning',{store_id:c.store_id,year:Number(c.year),__force:true})"),'overview dalle ferie inserite fino a ora (dati riletti)');
assert.ok(hc.includes('data-hcm-resend')&&hc.includes('function buildHolidayOverviewPdfBytes(doc)'),'REINVIA EMAIL e PDF overview');
assert.ok(hc.includes('id="hcConfirmComment"')&&hc.includes('preview_token:sum.token,comment,'),'commento facoltativo inviato con la conferma');
assert.ok(hc.includes("if(doc.comment){")&&hc.includes("'COMMENTO DEL DM'"),'commento nel PDF di conferma');
assert.ok(api.includes('getHolidayComments:0,')&&api.includes("commentHolidayPlan:['audit'],sendHolidayCommentEmail:['audit'],"),'cache e invalidazione');
console.log('Commenti ferie DM: OK');
