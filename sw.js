// Офлайн-режим: отдаёт сохранённые файлы карты, сеть нужна только для первой загрузки и обновлений.
const CACHE='sh-map';
const ACTIVE=new URL('__active',self.registration.scope).href;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=self.registration.scope;
 if(e.request.method!=='GET'||!u.href.startsWith(scope)||u.searchParams.has('dl'))return;
 e.respondWith((async()=>{
  const path=decodeURIComponent((u.origin+u.pathname).slice(scope.length))||'index.html';
  try{
   const c=await caches.open(CACHE),a=await c.match(ACTIVE);
   if(a){const f=(await a.json()).files[path];
    if(f){const r=await c.match(new URL(path+'?h='+f[0],scope).href);if(r)return r}}
  }catch(_){}
  return fetch(e.request);
 })());
});
