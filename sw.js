/* Guarda a app no aparelho para funcionar offline. Em cada versão nova, muda o número aqui, em app.js e em versao.json.
   A versão nova fica à espera até a pessoa carregar em Instalar (ou fechar a app por completo). */
const CACHE = 'sueca-v0.05';
const FICHEIROS = ['./', 'index.html', 'app.js', 'motor.js', 'rede.js', 'libs/qrcode.js', 'libs/jsqr.js', 'manifest.json', 'fontes/caprasimo.woff2', 'fontes/figtree.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHEIROS.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'instalar') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sueca-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
