/* AGENDA DM · service worker (richiesta VELOCITA' 18/12/2026).
   Solo file dell'app su questo sito, mai i dati: le richieste al backend
   (script.google.com) e ai CDN non passano di qui.
   - pagina: prima la rete (sempre l'ultima versione), copia locale se la rete
     non risponde entro pochi secondi o manca;
   - file con versione (?v=...) e icone: copia locale, scaricati una volta sola
     per versione; le versioni vecchie dello stesso file vengono eliminate. */
const CACHE='agenda-dm-app-v1';
const PAGE_TIMEOUT_MS=4000;
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('agenda-dm-app-'))await caches.delete(k);await self.clients.claim()})())});
const SCOPE_PATH=new URL('./',self.registration.scope).pathname;
function isPage(req,url){return url.pathname===SCOPE_PATH||url.pathname===SCOPE_PATH+'index.html'}
function isVersionedAsset(url){return /\/assets\/(js|css)\/[^/]+\.(js|css)$/.test(url.pathname)&&url.searchParams.has('v')}
function isStaticFile(url){return /\.(png|ico|webmanifest)$/.test(url.pathname)}
async function pageFromNetwork(req){
 const cache=await caches.open(CACHE);
 const net=fetch(req).then(res=>{if(res&&res.ok&&res.type==='basic')cache.put('./index.html',res.clone()).catch(()=>{});return res});
 const fallback=new Promise(resolve=>setTimeout(async()=>resolve(await cache.match('./index.html')),PAGE_TIMEOUT_MS));
 try{const first=await Promise.race([net.catch(()=>null),fallback]);if(first)return first;return await net}catch(_){const hit=await cache.match('./index.html');if(hit)return hit;throw _}
}
/* La versione nel nome (?v=) e' l'impronta FNV-1a del contenuto (scripts/bump-asset-versions.mjs):
   si salva solo un file che corrisponde, cosi' una copia vecchia servita durante un
   aggiornamento del sito non resta sul dispositivo. */
function fp(v){let h=0xcbf29ce484222325n;for(let i=0;i<v.length;i++){h^=BigInt(v.charCodeAt(i));h=BigInt.asUintN(64,h*0x100000001b3n)}return h.toString(16).padStart(16,'0')}
async function matchesVersion(res,url){if(!isVersionedAsset(url))return true;try{return fp(await res.clone().text())===url.searchParams.get('v')}catch(_){return false}}
async function assetCacheFirst(req,url){
 const cache=await caches.open(CACHE),hit=await cache.match(req);if(hit)return hit;
 const res=await fetch(req,{cache:'reload'});
 if(res&&res.ok&&res.type==='basic'&&await matchesVersion(res,url)){
  await cache.put(req,res.clone()).catch(()=>{});
  if(isVersionedAsset(url))for(const k of await cache.keys()){const u=new URL(k.url);if(u.pathname===url.pathname&&u.search!==url.search)await cache.delete(k)}
 }
 return res;
}
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(!url.pathname.startsWith(SCOPE_PATH))return;
 if(isPage(req,url)){e.respondWith(pageFromNetwork(req));return}
 if(isVersionedAsset(url)||isStaticFile(url)){e.respondWith(assetCacheFirst(req,url));return}
});
