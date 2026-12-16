const cacheName = 'marmita-static-v3'
const assets = ['/', '/app.js','/reports.js','/pwa.js','/style.css','/manifest.webmanifest','/meal.png','/logo.svg','/manrope.woff2','/192.png','/512.png','/maskable.png','/apple.png']
self.addEventListener('install', e => e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate', e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()) if(k.startsWith('marmita-static-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||!assets.includes(url.pathname))return
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(url.pathname)
  if(saved && /\.(png|svg|woff2)$/.test(url.pathname))return saved
  try{
   const res=await fetch(req,{signal:AbortSignal.timeout(5000)})
   if(!res.ok&&saved)return saved
   if(res.ok && !res.redirected && !url.search)await cache.put(url.pathname,res.clone()).catch(()=>{})
   return res
  }catch(error){if(saved)return saved;throw error}
 })())
})
