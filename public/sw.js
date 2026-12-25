// Giữ một bản của ứng dụng để mở được khi mất mạng. Không động tới dữ liệu lương.
const KHO = 'cb-tool-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== KHO).map((x) => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const luu = (r) => { if (r.ok) { const b = r.clone(); e.waitUntil(caches.open(KHO).then((c) => c.put(e.request, b))) } return r }
  // File trong assets/ có tên theo nội dung nên dùng bản đã giữ; còn lại ưu tiên bản mới trên mạng.
  e.respondWith(u.pathname.includes('/assets/') ? caches.match(e.request).then((c) => c || fetch(e.request).then(luu)) : fetch(e.request).then(luu).catch(() => caches.match(e.request).then((c) => c || caches.match('./'))))
})
