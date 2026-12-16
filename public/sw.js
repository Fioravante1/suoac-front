/*
 * Service Worker do SUOAC (SUC-84).
 *
 * Politica estrita de cache e privacidade:
 * - Cacheia APENAS assets estaticos publicos (`/_next/static/*` e `/icons/*`)
 *   e a pagina estatica de fallback `/offline.html`.
 * - NUNCA faz cache de paginas HTML autenticadas, Server Actions, rotas `/api/*`
 *   ou respostas com dados de passageiros/financeiro: isso elimina risco de
 *   expor dados entre usuarios ou exibir sessao vencida.
 */

const CACHE_NAME = "suoac-static-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

function isCacheableStaticPath(pathname) {
  return pathname.startsWith("/_next/static/") || pathname.startsWith("/icons/");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  // Navegacao de pagina: sempre vai a rede (cookie httpOnly / SSR / CSP por nonce).
  // So devolve a pagina estatica `/offline.html` quando a rede falhar.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return cached || Response.error();
      }),
    );
    return;
  }

  // Apenas assets publicos imutaveis entram no cache; todo o resto passa direto.
  if (!isCacheableStaticPath(url.pathname)) {
    return;
  }

  event.respondWith(
    caches
      .match(request)
      .catch(() => undefined)
      .then((cached) => {
        if (cached) {
          return cached;
        }

        return fetch(request).then((response) => {
          if (response.status !== 200 || response.type !== "basic") {
            return response;
          }

          const copy = response.clone();
          event.waitUntil(
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined),
          );
          return response;
        });
      }),
  );
});
