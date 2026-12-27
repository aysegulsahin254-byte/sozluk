// Sözlüğü internetsiz çalıştıran servis çalışanı.
// Sözlükte değişiklik yapınca SURUM'ü artır (v2, v3 ...): telefonlar yeni sürümü indirir.
const SURUM = "sozluk-v2";
const DOSYALAR = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== SURUM).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Yazı tipleri: önce kayıtlıdan, yoksa internetten alıp kaydet.
  if (FONT.test(req.url)) {
    e.respondWith(
      caches.open(SURUM).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === "opaque") c.put(req, res.clone());
        return res;
      }).catch(() => new Response("", { status: 504 }))))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // Sözlük dosyaları: önce kayıtlıdan; sayfa açılışı kayıtta yoksa index.html.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const kopya = res.clone(); caches.open(SURUM).then(c => c.put(req, kopya)); }
      return res;
    }).catch(() => req.mode === "navigate" ? caches.match("index.html") : new Response("", { status: 504 })))
  );
});
