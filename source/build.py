import pathlib, time
from PIL import Image, ImageDraw, ImageFilter
root = pathlib.Path(__file__).parent
src, dist = root/'src', root/'dist'
css=(src/'style.css').read_text(); body=(src/'body.html').read_text(); js=(src/'app.js').read_text()
ver = time.strftime('%Y%m%d%H%M')
head_meta = '''<title>Rustige rit</title>
<meta name="claude:viewport-fit-sides" content="cover">'''
full = f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Rustige rit</title>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Rustige rit">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#0d1526">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
<style>{css}</style>
</head>
<body>
{body}
<script>{js}</script>
</body>
</html>
'''
(dist/'index.html').write_text(full)
(root/'artifact.html').write_text(f'{head_meta}\n<style>{css}</style>\n{body}\n<script>{js}</script>\n')
(dist/'manifest.webmanifest').write_text('''{
  "name": "Rustige rit", "short_name": "Rustige rit", "lang": "nl",
  "start_url": "./", "scope": "./", "display": "standalone", "orientation": "any",
  "background_color": "#0d1526", "theme_color": "#0d1526",
  "icons": [{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]
}
''')
(dist/'sw.js').write_text(f'''const CACHE='rustige-rit-{ver}';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));}});
self.addEventListener('fetch',e=>{{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url); if(url.origin!==location.origin) return;
  if(req.mode==='navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')){{
    // network first (max 3 s) so updates arrive, cached copy when offline
    e.respondWith(new Promise(resolve=>{{
      let done=false; const fallback=()=>caches.match('./index.html').then(r=>{{ if(!done){{done=true; resolve(r||fetch(req));}} }});
      const timer=setTimeout(fallback,3000);
      fetch(req,{{cache:'no-store'}}).then(res=>{{ clearTimeout(timer); if(res.ok){{ const cp=res.clone(); caches.open(CACHE).then(c=>c.put('./index.html',cp)); }}
        if(!done){{done=true; resolve(res);}} }}).catch(()=>{{ clearTimeout(timer); fallback(); }});
    }}));
    return;
  }}
  e.respondWith(caches.match(req,{{ignoreSearch:true}}).then(r=>r||fetch(req).then(res=>{{
    if(res.ok){{const cp=res.clone(); caches.open(CACHE).then(c=>c.put(req,cp));}} return res;}})));
}});
''')
# icon
S=1024; im=Image.new('RGB',(S,S),'#0d1526')
glow=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(glow)
for (cx,cy,r,col) in [(512,560,330,(255,201,92,255)),(300,330,120,(232,103,159,255)),(740,300,100,(95,134,255,255))]:
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=col)
blur=glow.filter(ImageFilter.GaussianBlur(70)); im.paste(blur,(0,0),blur)
sharp=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(sharp)
d.ellipse((512-210,560-210,512+210,560+210),fill=(255,214,120,255))
d.ellipse((300-70,330-70,300+70,330+70),fill=(240,130,180,255))
d.ellipse((740-58,300-58,740+58,300+58),fill=(130,160,255,255))
im.paste(sharp,(0,0),sharp)
for s in (180,192,512): im.resize((s,s),Image.LANCZOS).save(dist/f'icon-{s}.png')
print('built',ver)
