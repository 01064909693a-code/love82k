/* 설치한 앱(index.html)만 맡는다. 화면을 보관하지 않으므로 늘 새 판이 열리고, 인터넷이 끊겼을 때만 안내를 보여 준다.
   work, work-planner, law-finder 폴더는 이 파일의 범위가 아니다. */
const OFF = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>하나로 행정실 업무</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:8px;padding:24px;box-sizing:border-box;text-align:center;background:#1a0f1f;color:#fff;font:16px/1.6 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all}h1{font-size:22px;margin:0}p{margin:0 0 14px;color:#c9bbd8}button{min-height:46px;padding:0 22px;border:0;border-radius:8px;background:#ff8fa3;color:#2a0711;font:inherit;font-weight:600;cursor:pointer}</style></head><body><h1>인터넷에 연결되어 있지 않습니다</h1><p>연결을 확인한 뒤 다시 열어 주세요.</p><button onclick="location.reload()">다시 열기</button></body></html>`;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFF, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});

/* 이용 알림: 회원이 메뉴를 누르면 관리자가 알림을 켜 둔 기기에 띄운다. 누르면 열려 있는 창으로 가거나 새로 연다 */
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  const at = f => new URL(f, self.registration.scope).href;
  e.waitUntil(self.registration.showNotification(String(m.t || '하나로 행정실 업무'), { body: String(m.b || ''), icon: at('icons/icon-192.png'), badge: at('work/icons/badge-96.png'), tag: 'use-' + (m.g || Date.now()), renotify: true, lang: 'ko' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const home = self.registration.scope, root = new URL('./', home).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => [home, root].includes(x.url.replace(/[?#].*$/, '')));
    return c ? c.focus().catch(() => {}) : self.clients.openWindow(home);
  }));
});
