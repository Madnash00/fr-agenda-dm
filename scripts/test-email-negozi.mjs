/* Richieste del 22/12/2026: email al negozio al commento del DM (BRIEFING) e REINVIA EMAIL
   (BRIEFING e CONFERMA FERIE). */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const bf=readFileSync('assets/js/briefing.js','utf8'),hc=readFileSync('assets/js/holiday-confirm.js','utf8'),api=readFileSync('assets/js/cloud-api.js','utf8');
assert.ok(bf.includes("request('commentBriefing',{briefing_id:b.briefing_id,text})"),'il commento si salva prima dell\'email');
assert.ok(bf.includes("request('sendBriefingCommentEmail',{briefing_id:b.briefing_id,comment_id:commentId,pdf_base64:pdf"),'email del commento con il PDF del briefing');
assert.ok(bf.includes('buildBriefingPdfBytes(full)'),'stesso PDF del tasto Scarica PDF');
assert.ok(bf.includes('if(c?.comment_id)await bfSendCommentEmail(')&&bf.includes(',true);'),'invio automatico dopo Pubblica commento');
assert.ok(bf.includes('data-bf-resend')&&bf.includes('>REINVIA EMAIL</button>'),'REINVIA EMAIL sul commento');
assert.ok(bf.includes('${bfIsDm()?bfMailLine(c):\'\'}'),'esito email visibile solo al DM');
assert.ok(hc.includes("request('resendHolidayConfirmation',{confirmation_id:r.confirmation_id,pdf_base64:pdf"),'REINVIA EMAIL della conferma ferie');
assert.ok(/if\(s==='NO_EMAIL'\)return[^\n]*\+again;/.test(hc)&&/if\(s==='ERROR'\)return[^\n]*\$\{again\}`;/.test(hc),'REINVIA EMAIL solo su Nessuna email / Invio non riuscito');
assert.ok(api.includes("resendHolidayConfirmation:['audit'],")&&api.includes("sendBriefingCommentEmail:['briefing','audit'],"),'invalidazione cache dopo gli invii');
console.log('Email negozi (BRIEFING + REINVIA EMAIL): OK');
