import {readFileSync,writeFileSync} from 'node:fs';
function fp(v){let h=0xcbf29ce484222325n;for(let i=0;i<v.length;i++){h^=BigInt(v.charCodeAt(i));h=BigInt.asUintN(64,h*0x100000001b3n)}return h.toString(16).padStart(16,'0')}
let html=readFileSync('index.html','utf8');
/* Stesso elenco verificato da scripts/check.mjs: se manca un asset qui, il check
   fallisce senza che esista un comando per risolverlo. */
for(const path of ['assets/css/app.css','assets/css/personnel-hours.css','assets/js/cloud-api.js','assets/js/app.js','assets/js/action-plan-guided.js','assets/js/ferie-dm.js','assets/js/briefing.js','assets/js/holiday-confirm.js','assets/js/personnel-hours.js','assets/js/action-plan-data.js']){
 const anchor='./'+path+'?v=',pos=html.indexOf(anchor);
 if(pos<0||html.indexOf(anchor,pos+anchor.length)>=0)throw new Error('Missing or repeated reference: '+anchor);
 const start=pos+anchor.length,previous=html.slice(start,start+16);
 if(!/^[a-f0-9]{16}$/.test(previous))throw new Error('Malformed asset version: '+path);
 html=html.slice(0,start)+fp(readFileSync(path,'utf8'))+html.slice(start+16);
}
writeFileSync('index.html',html,'utf8');
console.log('Updated cache versions. Now run node scripts/check.mjs');
