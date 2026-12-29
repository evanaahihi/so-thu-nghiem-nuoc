/* Cho phép cài web như ứng dụng. Có mạng: luôn lấy bản mới nhất. Mất mạng: mở bản đã tải lần trước.
   Không giữ dữ liệu từ Google Sheet; phần đó app.js tự lo. */
const KHO = "so-nuoc-2";
const VO = ["index.html", "sulfua.html", "clorua.html", "clo-du.html", "coliform.html", "do-cung.html", "sunfat.html", "chat-hoat-dong-be-mat.html", "phenol.html", "florua.html", "manifest.webmanifest",
  ...["style.css", "config.js", "chitieu.js", "tinhtoan.js", "bieu-mau.js", "phieu.js", "so-viec.js", "nguoi.js", "dashboard.js", "app.js", "icon-192.png"].map(f => "assets/" + f)];
const NGOAI = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];
self.addEventListener("install", ev => { self.skipWaiting(); ev.waitUntil(caches.open(KHO).then(k => Promise.allSettled(VO.map(f => k.add(new Request(f, { cache: "reload" })))))); });
self.addEventListener("activate", ev => ev.waitUntil(caches.keys().then(ds => Promise.all(ds.filter(x => x.startsWith("so-nuoc-") && x !== KHO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", ev => {
  const r = ev.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (NGOAI.includes(u.hostname)) return ev.respondWith((async () => {
    const k = await caches.open(KHO), co = await k.match(r); if (co) return co;
    const m = await fetch(r); if (m.ok || m.type === "opaque") ev.waitUntil(k.put(r, m.clone())); return m;
  })());
  if (!r.url.startsWith(self.registration.scope)) return;
  ev.respondWith((async () => {
    const k = await caches.open(KHO), khoa = u.origin + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname);
    const mang = fetch(r.url, { cache: "no-cache" }).then(m => { if (m.ok) k.put(khoa, m.clone()); return m; });
    const co = await k.match(khoa);
    if (!co) return mang;
    return Promise.race([mang.catch(() => co), new Promise(x => setTimeout(() => x(co), 5000))]); // mạng quá chậm thì dùng bản đã tải
  })());
});
