/* Vite 在构建时填入本站的静态文件清单，部署目录由注册作用域决定。 */
const SCOPE = self.registration.scope;
const PREFIX = 'xiaobai-shell:' + SCOPE + ':';
const CACHE = PREFIX + '2.17.0-7c9b6f5b89f234e9';
const FILES = ["assets/index-5Guc7zZV.js","assets/index-BoybyjBl.css","auction.webp","icon-192.png","icon-512.png","icon-maskable-512.png","images/char1_chibi.png","images/char2_chibi.png","images/char2_front.png","images/char3_chibi.png","images/char4_chibi.png","images/char5_chibi.png","images/char6_chibi.png","images/char7_chibi.png","images/market-banner.webp","images/merchant-accept.webp","images/merchant-refuse.webp","images/npc_silhouette.png","images/role-1.webp","images/role-2.webp","images/role-3.webp","images/role-4.webp","images/role-5.webp","images/role-6.webp","images/role-7.webp","images/traveler.webp","journey.webp","manifest.webmanifest"];
const ASSETS = new Set(FILES.map(file => new URL(file, SCOPE).href));

self.addEventListener('install', event => {
  // 整套资源就绪后才允许切换，下载中断时继续用旧版。保留已打开的编辑页。
  const requests = [SCOPE, ...ASSETS].map(url => new Request(url, {
    credentials: 'omit', cache: 'no-cache', redirect: 'error',
  }));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const obsolete = keys.filter(key =>
      (key.startsWith(PREFIX) && key !== CACHE) ||
      (SCOPE === self.location.origin + '/' && /^char-archive-v\d+$/.test(key))
    );
    await Promise.all(obsolete.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function navigate(request) {
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok) return response;
    return await caches.match(SCOPE, { cacheName: CACHE }) || response;
  } catch {
    return await caches.match(SCOPE, { cacheName: CACHE }) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('authorization') || request.headers.has('range')) return;
  // 仅响应清单中的完整 URL。接口、登录凭据、带查询参数的请求均不进缓存。
  if (request.mode === 'navigate' && (request.url === SCOPE || request.url === SCOPE + 'index.html')) {
    event.respondWith(navigate(request));
    return;
  }
  if (ASSETS.has(request.url) && ['image', 'style', 'script', 'font', 'manifest'].includes(request.destination)) {
    event.respondWith(caches.match(request, { cacheName: CACHE }).then(hit => hit || fetch(request)));
  }
});
