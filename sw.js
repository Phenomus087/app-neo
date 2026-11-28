const CACHE='rustige-rit-202611281811';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url); if(url.origin!==location.origin) return;
  if(req.mode==='navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')){
    // network first (max 3 s) so updates arrive, cached copy when offline
    e.respondWith(new Promise(resolve=>{
      let done=false; const fallback=()=>caches.match('./index.html').then(r=>{ if(!done){done=true; resolve(r||fetch(req));} });
      const timer=setTimeout(fallback,3000);
      fetch(req,{cache:'no-store'}).then(res=>{ clearTimeout(timer); if(res.ok){ const cp=res.clone(); caches.open(CACHE).then(c=>c.put('./index.html',cp)); }
        if(!done){done=true; resolve(res);} }).catch(()=>{ clearTimeout(timer); fallback(); });
    }));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(res=>{
    if(res.ok){const cp=res.clone(); caches.open(CACHE).then(c=>c.put(req,cp));} return res;})));
});
