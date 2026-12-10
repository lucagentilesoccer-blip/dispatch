// Dispatch service worker: opens instantly (cached shell), and shows notifications from your PC.
const SHELL = 'dispatch-v2';
const BASE = self.registration.scope;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll([BASE, BASE + 'manifest.webmanifest', BASE + 'icon-192.png']).catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/assets/')) {
    e.respondWith(caches.open(SHELL).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok && e.request.mode === 'navigate') { const copy = r.clone(); caches.open(SHELL).then(c => c.put(BASE, copy)); } return r; })
    .catch(async () => (await caches.match(e.request)) || (await caches.match(BASE))));
});
self.addEventListener('push', e => {
  let d = { title: 'Dispatch', body: '', url: '' };
  try { d = { ...d, ...e.data.json() }; } catch {}
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: BASE + 'icon-192.png', badge: BASE + 'icon-192.png', data: { url: d.url } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hash = String(e.notification.data?.url || '').replace(/^\//, '');
  const url = BASE + (hash.startsWith('#') ? hash : '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x);
    if (c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
