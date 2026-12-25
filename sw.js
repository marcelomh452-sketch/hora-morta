// guarda o jogo no celular: depois da primeira vez abre sem internet
const N='horamorta-71175355';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('horamorta-')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(N).then(async c=>{const r=await c.match(e.request,{ignoreSearch:true});if(r)return r;const q=await fetch(e.request);if(q.ok&&q.status===200)e.waitUntil(c.put(e.request,q.clone()).catch(()=>{}));return q;}));});
