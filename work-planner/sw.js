// 이 폴더(work-planner) 안에서만 동작한다. 인터넷이 되면 새 화면을, 안 되면 저장해 둔 화면을 연다.
const C = 'work-planner-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(x => x.startsWith('work-planner-') && x !== C).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});

const keep = (key, res) => { if (res.ok) { const r = res.clone(); caches.open(C).then(c => c.put(key, r)); } return res; };

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(q).then(r => r || fetch(q).then(x => keep(q, x))));
    return;
  }
  if (!q.url.startsWith(self.registration.scope)) return;
  const key = q.mode === 'navigate' ? './' : q.url;
  const net = fetch(q.url, { cache: 'no-cache' }).then(x => keep(key, x));
  const saved = () => caches.match(key);
  // 연결이 느리면 3초만 기다리고 저장해 둔 화면을 연다
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
});
