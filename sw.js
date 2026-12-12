const CACHE = 'invocador-v0-10';
const PAGINA = './index.html';
const GUIA = ['01-invocacao', '02-mesa', '03-magias', '04-especialidade', '05-ficha', '06-atalhos'].map((n) => './assets/tutorial/' + n + '.jpg');
const PRECACHE = [PAGINA, './manifest.webmanifest'].concat(GUIA);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        PRECACHE.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => {
              if (!res.ok) throw new Error('falha ao cachear ' + url);
              return cache.put(url, res);
            })
            .catch(() => {
              // Se apenas o manifest falhar, não impede o cache da página principal
              if (url === PAGINA) throw new Error('sem página');
            })
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fontes: cache primeiro (não mudam)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(req).then((salvo) => salvo || fetch(req).then((res) => {
        const copia = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copia));
        return res;
      }))
    );
    return;
  }

  // Arquivos do próprio site: rede primeiro, cache se estiver sem internet
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).then((res) => {
        // Links ?s= / ?l= / ?p= levam dados no endereço: não viram entrada no cache
        if (res.ok && !url.search) {
          const copia = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copia));
        }
        return res;
      }).catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then((salvo) => {
            if (salvo) return salvo;
            if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
              return caches.match(PAGINA);
            }
            return undefined;
          })
          .then((resp) => resp || Response.error())
      )
    );
  }
});
