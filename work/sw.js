/* 인터넷이 끊겨도 열리게 화면 파일을 보관한다. 업무 내용은 여기 저장하지 않는다. */
const CACHE = 'work-shell-v1';
const SHELL = ['./', 'manifest.webmanifest', 'fonts/fonts.css', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

/* 같은 주소를 쓰는 다른 사이트의 보관함은 건드리지 않는다 */
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('work-shell-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = async (key, res) => { if (res.ok) await (await caches.open(CACHE)).put(key, res.clone()); return res; };
const saved = async key => (await caches.open(CACHE)).match(key);

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), scope = self.registration.scope;
  if (r.method !== 'GET' || !u.href.startsWith(scope)) return;
  if (r.mode === 'navigate') {
    /* 새 화면을 먼저 받고, 3초 안에 안 오면 보관한 화면을 연다 */
    const net = fetch(r).then(res => keep(scope, res));
    e.waitUntil(net.catch(() => {}));
    const slow = new Promise(ok => setTimeout(async () => { const c = await saved(scope); if (c) ok(c); }, 3000));
    e.respondWith(Promise.race([net, slow]).catch(async () => (await saved(scope)) || Response.error()));
  } else {
    e.respondWith(saved(u.href).then(c => c || fetch(r).then(res => keep(u.href, res))));
  }
});

/* 업무 등록 알림: 받은 내용을 띄우고, 열려 있는 화면은 새 업무를 받아 오게 한다 */
const here = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(self.registration.scope));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  const at = f => new URL(f, self.registration.scope).href;
  e.waitUntil(Promise.all([
    self.registration.showNotification(String(m.t || '업무관리'), { body: String(m.b || ''), icon: at('icons/icon-192.png'), badge: at('icons/badge-96.png'), tag: 'task-' + (m.id || Date.now()), lang: 'ko', data: { id: m.id || '' } }),
    here().then(l => l.forEach(c => c.postMessage({ sync: 1 })))
  ]));
});
self.addEventListener('notificationclick', e => {
  const id = e.notification.data?.id || '';
  e.notification.close();
  e.waitUntil((async () => {
    const c = (await here())[0];
    if (c) { if (id) c.postMessage({ open: id }); return c.focus().catch(() => {}); }
    return self.clients.openWindow(self.registration.scope + (id ? '#t=' + encodeURIComponent(id) : ''));
  })());
});
