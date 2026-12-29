// Guarda la app para que abra sin internet. Red primero en la página, para que se actualice sola.
const V='jetta-4',L=['./','manifest.webmanifest','escena.js','carro.json','taller.jpg','azotea.jpg','calle.jpg','lib/three.js','lib/orbita.js','f/s500.woff2','f/s600.woff2','f/s700.woff2','f/s800.woff2','f/y.woff2','icono-180.png','icono-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(L.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate')return e.respondWith(Promise.race([fetch(r),new Promise((_,n)=>setTimeout(n,3500))]).then(a=>{if(!a.ok)throw 0;const c=a.clone();caches.open(V).then(x=>x.put('./',c));return a}).catch(()=>caches.match('./')));
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(a=>a||fetch(r)))});
