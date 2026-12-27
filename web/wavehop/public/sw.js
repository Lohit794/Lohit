// Keep calls, invitations, chat and API traffic completely outside the offline cache.
const version='wavehop-static-1';
const assets=['/orbit.webp','/fonts/400Regular.woff','/fonts/700Bold.woff','/favicon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('wavehop-static-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!assets.includes(url.pathname))return;
  event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
