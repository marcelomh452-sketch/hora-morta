// guarda o jogo: páginas e códigos vêm da internet quando há (até 4 s) e do guardado quando não há; pacotes pesados só baixam uma vez
const N='hm2-igreja',V='42a1f87c';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const x of await caches.keys())if(x.startsWith('hm2-')&&x!==N)await caches.delete(x);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const pesado=/\.(bin|png)$/.test(u.pathname);e.respondWith((async()=>{const c=await caches.open(N),g=await c.match(e.request,{ignoreSearch:true});if(pesado&&g)return g;
  const rede=fetch(e.request.url,{cache:pesado?'default':'no-cache'}).then(q=>{if(q.ok&&q.status===200){const k=q.clone();e.waitUntil((async()=>{if(pesado){const b=u.pathname.split('/').pop().replace(/-\w{8}\.bin$/,'');for(const r of await c.keys()){const p=new URL(r.url).pathname.split('/').pop();if(p!==u.pathname.split('/').pop()&&p.endsWith('.bin')&&p.replace(/-\w{8}\.bin$/,'')===b)await c.delete(r);}}await c.put(u.origin+u.pathname,k);})().catch(()=>{}));}return q;});
  if(!g)return rede;return Promise.race([rede.catch(()=>g),new Promise(r=>setTimeout(()=>r(g),4000))]);})());});
