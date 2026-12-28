// endereço antigo: limpa o que ficou guardado e leva para o novo
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('hm2-')&&k!=='hm2-igreja')await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate('../igreja/').catch(()=>{});})()));
