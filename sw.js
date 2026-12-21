/* Hors ligne : on prend la version en ligne si possible, sinon la copie gardée. « no-cache » revérifie chaque fichier, sinon une mise à jour peut rester invisible. */
// À chaque publication : changer ce numéro ET les « ?v= » d'index.html, pour ne jamais mélanger deux versions
const CACHE = 'ilot-3', FICHIERS = ['./', 'style.css', 'objets.js', 'ile.js', 'app.js', 'manifest.webmanifest', 'icones/icone-180.png', 'icones/icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
// GitHub Pages partage le même domaine entre projets : ne toucher qu'aux caches d'Îlot
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ilot-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
