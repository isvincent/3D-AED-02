/* Service Worker：離線快取（App Shell + CDN 執行期快取）
 * 更新程式後請修改 CACHE 版本號，使用者重新開啟即會取得新版。 */
const CACHE = 'aed-campus-lab-v1.1.0';
const LOCAL = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/vendor/three.min.js",
  "./js/app.js",
  "./js/pwa.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];
const CDN = [];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(LOCAL);
    // CDN 資源逐一快取，單一失敗不影響安裝
    await Promise.all(CDN.map(url =>
      fetch(url, { mode: 'cors', credentials: 'omit' })
        .then(res => res.ok && cache.put(url, res))
        .catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // 只刪除本專案舊版快取（同網域下的其他 GitHub Pages 專案不受影響）
    const prefix = CACHE.replace(/-v[\d.]+$/, '');
    await Promise.all(keys.filter(k => k.startsWith(prefix + '-v') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 頁面導覽：網路優先，離線時回退到快取的首頁
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }

  // 其他資源：快取優先，背景更新（stale-while-revalidate）
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: url.origin === location.origin });
    const network = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
