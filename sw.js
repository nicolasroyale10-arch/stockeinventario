// Service worker de Mi Inventario: permite abrir la app sin internet.
// Si cambiás la app, subí una versión nueva de este número para que se actualice.
const VERSION = 'inventario-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './icon-maskable-512.png'];
const LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL);
    for (const u of LIBS) { try { await c.add(new Request(u, { mode: 'cors' })); } catch (err) {} }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google Sheets / Apps Script: siempre directo a la red (lo maneja la app)
  if (/(^|\.)google\.com$|googleusercontent\.com$|wa\.me$/.test(url.hostname)) return;

  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
    const red = fetch(req).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
      return r;
    }).catch(() => null);
    if (hit) { e.waitUntil(red); return hit; }          // abre rápido desde el caché y se actualiza de fondo
    const r = await red;
    if (r) return r;
    if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
