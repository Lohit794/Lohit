'use strict';
const CACHE='trench-run-shell-v1';
const scope=new URL(self.registration.scope);
const home=scope.href;
const shell=new URL('index.html',scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const response=await fetch(shell,{cache:'reload',credentials:'same-origin'});
  if(!response.ok||response.redirected||!(await response.clone().text()).includes('trench-game-shell')) throw Error('Game shell unavailable');
  const cache=await caches.open(CACHE);
  await cache.put(home,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(key=>key.startsWith('trench-run-shell-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||req.mode!=='navigate'||url.origin!==scope.origin||!(url.pathname===scope.pathname||url.href===shell))return;
  event.respondWith(fetch(req).catch(async()=>await (await caches.open(CACHE)).match(home)||Response.error()));
});
