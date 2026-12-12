const C = "soglish-v3";
const FILES = ["./", "./index.html", "./sodam.jpg", "./config.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./photos/p01.jpg", "./photos/p02.jpg", "./photos/p03.jpg", "./photos/p04.jpg", "./photos/p05.jpg", "./photos/p06.jpg", "./photos/p07.jpg", "./photos/p08.jpg", "./photos/p09.jpg", "./photos/p10.jpg"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // 새 버전이 있으면 받아 오고, 인터넷이 없으면 저장해 둔 파일을 씀
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match("./index.html"))));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res;
    })));
  }
});
