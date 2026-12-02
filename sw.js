const CACHE = 'elevator-v0.1-pwa-1';
const ROOT = new URL('./', self.location.href).href;
const FILES = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(f=>new URL(f,ROOT).href);
self.addEventListener('install', event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))); self.skipWaiting();});
self.addEventListener('activate', event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('elevator-v0.1-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch', event=>{const r=event.request;if(r.method!=='GET'||!r.url.startsWith(ROOT))return;if(r.mode==='navigate'){event.respondWith(fetch(r).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('index.html',ROOT).href))));return;}event.respondWith(caches.open(CACHE).then(c=>c.match(r).then(hit=>hit||fetch(r))));});
