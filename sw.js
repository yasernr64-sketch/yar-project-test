const C='yaragh-v1-d2',A=['./','index.html','app.js','manifest.webmanifest','icon.png'];
self.oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim()));
self.onfetch=e=>{if(e.request.method!=='GET')return;e.respondWith((async()=>{const c=await caches.open(C),hit=await c.match(e.request,{ignoreSearch:true});
const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
if(!hit)return net;return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),new Promise(y=>setTimeout(()=>y(hit),3000))])})())};
