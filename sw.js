/* Offline-Betrieb: eigene Dateien zuerst aus dem Netz (damit Updates sofort ankommen),
   ohne Internet oder bei langsamem Netz aus dem Zwischenspeicher. */
const CACHE='englisch-lernen-v30';
const LIBS='englisch-lernen-libs'; // Spracherkennung von cdn.jsdelivr.net (feste Version)
const FILES=['./','index.html','css/style.css','js/data.js','js/data-math.js','js/data-piano.js','js/data-course.js','js/data-lessons.js','js/data-voice.js','js/logic.js',
  'js/mathgen.js','js/pianologic.js','js/voice.js','js/app.js','js/math.js','js/piano.js','js/pitch.js','js/ear-worklet.js','js/piano-live.js','js/band.js','js/piano-course.js','js/piano-grown.js','js/piano-lesson.js','js/main.js','manifest.webmanifest',
  'audio/piano/C4.mp3','audio/piano/Ds4.mp3','audio/piano/Fs4.mp3','audio/piano/A4.mp3','audio/piano/C5.mp3','audio/piano/Ds5.mp3','audio/piano/Fs5.mp3','audio/piano/A5.mp3','audio/piano/C6.mp3',
  'audio/stimme/en.bin','audio/stimme/de.bin',
  'icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon.png',
  'fonts/baloo2-latin.woff2'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  // nur eigene alte Versionen löschen (das Sprachmodell liegt im Zwischenspeicher «transformers-cache»)
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('englisch-lernen-v')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
/* Kommt die Seite nicht rechtzeitig, lädt dieser ganze Start aus dem Zwischenspeicher: so passen alle Dateien zusammen,
   und niemand wartet pro Datei. Eine zu späte Antwort wird darum auch nicht gespeichert; Updates kommen dann mit dem
   nächsten sw.js, das der Browser selbst nachlädt. */
const WAIT_PAGE=2500, WAIT_FILE=6000, CACHE_FOR=20000;
let cacheUntil=0;
async function own(req){
  const page=req.mode==='navigate', saved=()=>caches.match(req,{ignoreSearch:true});
  if(!page&&Date.now()<cacheUntil){const c=await saved(); if(c) return c;}
  let late=false;
  // no-cache: immer beim Server nachfragen, sonst liefert der Browser bis zu 10 min alte Dateien
  const net=fetch(req,{cache:'no-cache'}).then(res=>{
    if(res.ok&&!late){const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy));}
    return res;
  });
  const slow=new Promise(r=>setTimeout(r,page?WAIT_PAGE:WAIT_FILE)).then(saved).then(c=>{
    if(!c) return net;
    late=true; if(page) cacheUntil=Date.now()+CACHE_FOR;
    return c;
  });
  return Promise.race([net,slow]).catch(()=>saved().then(r=>r||caches.match('./')));
}
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    e.respondWith(own(req));
  }else if(url.hostname==='cdn.jsdelivr.net'){
    e.respondWith(caches.open(LIBS).then(c=>c.match(req).then(r=>r||fetch(req).then(res=>{
      if(res.ok) c.put(req,res.clone());
      return res;
    }))));
  }
});
