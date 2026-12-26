// Guarda el juego para jugar sin conexión; con red, usa siempre la última versión
const C='ric-1798321763588',F=["./","index.html","manifest.webmanifest","familia-180.png","familia-192.png","familia-512.png","familia-android.png","css/style.css","fonts/lilita.woff2","fonts/fredoka.woff2","js/art.js","js/audio.js","js/data.js","js/game.js","js/levels.js","js/physics.js","js/save.js","js/touch.js","js/ui.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ric-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const q=r.clone();caches.open(C).then(c=>c.put(e.request,q)).catch(()=>{});return r}).catch(()=>caches.match(e.request).then(r=>r||Response.error())))});
