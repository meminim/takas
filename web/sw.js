const cacheName='denkle-v5-1'
const staticFiles=['/offline.html','/demo.html','/demo.js','/matcher.js','/catalog.js','/denkle.svg','/simge.svg','/style.css','/DMSans_400Regular.ttf','/DMSans_700Bold.ttf','/img/hero.webp','/img/kimlik.webp','/icon-192.png','/icon-512.png',...Array.from({length:12},(_,i)=>'/img/'+i+'.webp')]
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(['/offline.html','/style.css','/denkle.svg'])
 await Promise.allSettled(staticFiles.map(url=>cache.add(url)))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('denkle-')&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
// No session, listing, photo, message or API response is stored in Cache Storage.
self.addEventListener('fetch',event=>{
 const request=event.request,u=new URL(request.url)
 if(request.method!=='GET'||u.origin!==location.origin)return
 if(request.mode==='navigate'&&['/','/index.html','/demo.html'].includes(u.pathname)){
  event.respondWith(fetch(request).catch(async()=>await caches.match(u.pathname)||await caches.match('/offline.html')))
 }else if(staticFiles.includes(u.pathname)&&!u.search){
  event.respondWith(fetch(request).catch(()=>caches.match(request)))
 }
})
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('Denkle',{body:'Yeni bir bildirimin var. Görmek için Denkle’yi aç.',icon:'/icon-192.png',tag:'denkle-updates'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const windows=await clients.matchAll({type:'window',includeUncontrolled:true})
  const tab=windows.find(w=>new URL(w.url).pathname==='/')
  if(tab){await tab.focus();tab.postMessage({type:'alerts'})}
  else await clients.openWindow('/?bildirim=1')
 })())
})
