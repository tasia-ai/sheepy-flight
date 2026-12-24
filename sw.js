const cacheName='sheepy-flight-v21'
const core=['./','./game.js?v=21','./extras.js?v=21','./events.js?v=21','./app.webmanifest','./sheepy-192.png','./sheepy-512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(core))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('sheepy-flight-')&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 const nav=r.mode==='navigate'
 if(!nav&&!/\.(js|png|jpg|webmanifest)(\?|$)/i.test(r.url))return
 e.respondWith((async()=>{
  const c=await caches.open(cacheName),key=nav?'./':r
  try{
   const res=await fetch(r,{signal:AbortSignal.timeout(5000)})
   if(res.ok)await c.put(key,res.clone()).catch(()=>{})
   return res
  }catch{return await c.match(key)||Response.error()}
 })())
})
