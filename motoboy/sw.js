// guarda o Motoboy no aparelho. Código: sempre o mais novo quando há internet; modelos e texturas: do aparelho.
// Escopo só desta pasta: não toca nos outros jogos do endereço.
const N='motoboy-4c3cc95d';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('motoboy-')&&k!==N)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(N),pesado=/\/(assets|lib)\//.test(u.pathname);if(pesado){const g=await c.match(r.url);if(g)return g}
  try{const q=await fetch(r.url,{cache:'no-cache'});if(q.status===200)e.waitUntil(c.put(r.url,q.clone()).catch(()=>{}));return q}catch(x){const g=await c.match(r.url);if(g)return g;throw x}})())});
