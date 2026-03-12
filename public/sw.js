// RISK SCANNER Service Worker
// オフラインキャッシュ + パフォーマンス向上
const CACHE_NAME = "riskscanner-v1";
const STATIC_ASSETS = [
  "/",
  "/manifest.json",
];

// インストール時に静的アセットをキャッシュ
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// 古いキャッシュを削除
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// フェッチ戦略: Network First（APIはキャッシュしない）
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // API リクエストはキャッシュしない
  if (url.pathname.startsWith("/api/")) return;

  // POST リクエストはキャッシュしない
  if (request.method !== "GET") return;

  // 外部リクエストはキャッシュしない
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        // 成功したレスポンスをキャッシュに保存
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => {
        // オフライン時はキャッシュから返す
        return caches.match(request).then((cached) => {
          if (cached) return cached;
          // キャッシュもない場合はオフラインページ
          if (request.mode === "navigate") {
            return caches.match("/");
          }
          return new Response("", { status: 503 });
        });
      })
  );
});

