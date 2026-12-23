// Guarda só a "casca" do site. Dados do Firebase nunca passam por este cache.
const CACHE = 'ovp-casca-v2';
const CASCA = ['./', 'index.html', 'style.css', 'app.js', 'comum.js', 'publico.js', 'pwa.js', 'manifest.webmanifest',
  'icone-192.png', 'icone-512.png', 'icone-maskable-512.png', 'apple-touch-icon.png'];
const URLS = CASCA.map(c => new URL(c, self.location).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

// Apaga versões antigas (só as deste site)
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith('ovp-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Network-first: usa o cache só se a rede falhar. O resto (Firebase, admin.html) passa direto.
self.addEventListener('fetch', e => {
  const url = e.request.url.split('?')[0];
  if (e.request.method !== 'GET' || !URLS.includes(url)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' })
    .then(resposta => {
      if (resposta.ok) {
        const copia = resposta.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(url, copia)));
      }
      return resposta;
    })
    .catch(() => caches.match(url, { cacheName: CACHE })));
});
