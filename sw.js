// guarda o jogo no celular: depois da primeira vez abre sem internet
const N='horamorta-e31c1c42';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=(await caches.keys()).filter(x=>x.startsWith('horamorta-')&&x!==N);await Promise.all(k.map(x=>caches.delete(x)));await self.clients.claim();
  if(k.length)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});})())); // versão nova: recarrega sozinho
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(N).then(async c=>{const r=await c.match(e.request,{ignoreSearch:true});if(r)return r;const q=await fetch(e.request.url,{cache:'no-cache'});if(q.ok&&q.status===200)e.waitUntil(c.put(e.request.url,q.clone()).catch(()=>{}));return q;}));});
