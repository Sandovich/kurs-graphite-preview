// Курс — офлайн-кэш. Оболочка: из кэша. Карта OSM/OpenSeaMap: что смотрели — сохраняется (по правилам OSM кэшировать просмотренное можно, массово скачивать нельзя).
// Яндекс не кэшируем: условия API это не разрешают явно. Погода: сначала сеть, без сети — последний ответ.
const V='mg04da62d5-v0.9.87', SHELL=['./','./region.js','./rc/core/tiles.js','./rc/core/policy.js','./rc/core/native.js','./rc/ui/live.js','./rc/ui/kurs.css','./rc/ui/graphics.js','./index.html','./manifest.webmanifest','./icon.svg','./data/notice-catalog.js','./data/route-brief.js','./data/route-notices.json','./data/gulf-fairways-osm.geojson','./map/ladoga/water.json','./map/ladoga/waterf.json','./map/ladoga/waterf.bin',
 'vendor/leaflet/leaflet.min.css','vendor/leaflet/leaflet.min.js','vendor/protomaps-leaflet.js'];
const TILES='mg04da62d5-tiles', WX='mg04da62d5-wx2', MAPC='mg04da62d5-map', MAX_TILES=6000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('mg04da62d5-v')&&k!==V)||k==='mg04da62d5-wx').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(){const c=await caches.open(TILES),k=await c.keys();if(k.length>MAX_TILES)for(const r of k.slice(0,k.length-MAX_TILES))await c.delete(r)}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(/tile\.openstreetmap\.org|tiles\.openseamap\.org|tile\.opentopomap\.org/.test(u.host)||(u.host==='protomaps.github.io'&&u.pathname.includes('/fonts/'))){
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok){c.put(e.request,r.clone());trim()}return r}catch(err){return new Response('',{status:504})}}));return}
  if(/open-meteo\.com$/.test(u.host)){
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cl=r.clone();caches.open(WX).then(async c=>{await c.put(e.request,new Response(await cl.blob(),{status:200,headers:{'content-type':'application/json','x-kurs-at':String(Date.now())}})); // помним, когда ответ получен: без сети программа покажет его настоящий возраст
      const k=await c.keys();if(k.length>80)for(const q of k.slice(0,k.length-80))await c.delete(q)})}return r}).catch(()=>caches.open(WX).then(c=>c.match(e.request)).then(r=>r||new Response('{"error":true,"reason":"нет ответа сервера"}',{status:503,headers:{'content-type':'application/json','x-kurs-sw':'1'}}))));return}
  if(u.origin===location.origin&&u.pathname.includes('/map/')){
    e.respondWith(caches.open(MAPC).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}catch(err){return new Response('',{status:504})}}));return}
  if(e.request.mode==='navigate'||(u.origin===location.origin&&/\/(index\.html)?$/.test(u.pathname))){ // страница — сначала сеть: обновления видны с первого раза
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cl=r.clone();caches.open(V).then(c=>c.put('./rc/ui/live.js','./rc/ui/kurs.css','./rc/ui/graphics.js','./index.html',cl))}return r}).catch(()=>caches.match('./index.html').then(h=>h||caches.match('./'))));return}
  if(u.origin===location.origin||u.host==='cdnjs.cloudflare.com'||u.host==='unpkg.com'){
    e.respondWith(caches.match(e.request).then(hit=>{const net=fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||/maplibre-gl/.test(u.pathname))){const cl=r.clone();caches.open(V).then(c=>c.put(e.request,cl))}return r}).catch(()=>hit);return hit||net}))}
});
