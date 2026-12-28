/* «30 дней к сессии»: работа без интернета.
   Сначала сеть, чтобы обновления приходили сразу. Нет сети или сайт молчит 3 секунды — открывается сохранённая копия. */
const CACHE = 's30-v1';
const WAIT = 3000;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
  // страницу всегда сверяем с сайтом, иначе телефон до 10 минут показывает старую
  const net = (req.mode === 'navigate' ? fetch(req, { cache: 'no-cache' }) : fetch(req)).then(res => {
    if (res.ok) { const copy = res.clone(); return caches.open(CACHE).then(c => c.put(req, copy)).then(() => res, () => res); }
    return res;
  });
  e.waitUntil(net.catch(() => { })); // даже если показали копию, обновление докачается
  const slow = new Promise(r => setTimeout(r, WAIT)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net.catch(() => saved().then(r => r || Response.error())), slow]));
});
