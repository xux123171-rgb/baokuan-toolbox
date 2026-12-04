// 爆款工作台 Service Worker：静态资源缓存优先，页面导航网络优先。
// 数据（报告/设置/收藏）全部在 localStorage，与 SW 无关，离线也能完整使用本地引擎。
const CACHE = 'baokuan-cache-v1'
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './favicon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  // 只处理同源 GET；字体等跨域请求与任何 API 调用直接放行
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    // 页面导航：网络优先，失败回退缓存（离线也能打开）
    event.respondWith(
      fetch(req)
        .then((resp) => {
          const copy = resp.clone()
          caches.open(CACHE).then((c) => c.put('./index.html', copy))
          return resp
        })
        .catch(() => caches.match('./index.html')),
    )
    return
  }

  // 静态资源：缓存优先，后台更新
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit
      return fetch(req).then((resp) => {
        if (resp.ok) {
          const copy = resp.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
        }
        return resp
      })
    }),
  )
})
