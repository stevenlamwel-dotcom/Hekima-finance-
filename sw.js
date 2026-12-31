/* HEKIMA FINANCE — Service Worker
 *
 * KILA UNAPOFANYA MABADILIKO KWENYE APP (HTML/CSS/JS/picha): badilisha VERSION hapa chini (mf. '2026-12-09.1')
 * kisha upload. Hiyo ndiyo inayowaambia watumiaji kuwa kuna toleo jipya.
 *
 * Usalama:
 *  - Hii inahifadhi ganda la app tu (kurasa, CSS, JS, picha).
 *  - Maombi yote ya Supabase (login, database, rpc, storage) HAYAGUSWI: hayahifadhiwi kwenye cache kamwe.
 *  - Update inafuta cache za zamani za ganda la app tu; haigusi localStorage, settings, session wala database.
 */
const VERSION = '2026-12-31.1';
const CACHE = 'hf-shell-' + VERSION;

const SHELL = [
  './', 'index.html', 'portal.html', 'dashboard.html', 'balance-kuu.js', 'balance.html', 'refund.html', 'combine.html',
  'reports.html', 'report.html', 'mkeka.html', 'cust-list.html', 'operations.html', 'hr.html',
  'management.html', 'miamala-review.html',
  'assets/hekima-brand.css', 'assets/hekima-shell.css', 'assets/hekima-shell.js', 'assets/hekima-nav.js',
  'assets/hekima-mkeka.js', 'assets/hekima-pwa.js', 'assets/hekima-pin.js',
  'assets/hekima-logo.png', 'assets/hekima-emblem.png', 'assets/hekima-watermark.png',
  'assets/splash-emblem.png', 'assets/splash-name.png',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png', 'assets/icons/favicon-48.png',
  'manifest.webmanifest'
];
/* Maktaba za nje zinazohitajika ili app ifunguke offline (si taarifa za wateja) */
const CDN = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js',
  'https://cdn.jsdelivr.net/npm/chart.js@4'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    /* Kila faili linaombwa na '?v=VERSION' ili mwenyeji/CDN asitoe nakala ya zamani; linahifadhiwa kwa anwani yake ya kawaida.
       Bado ni "yote au hakuna": faili moja likishindwa, toleo la zamani linaendelea kufanya kazi bila kuharibika */
    let done = 0;
    const report = async () => {
      const pct = Math.round((++done / SHELL.length) * 95);
      const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      pages.forEach((c) => c.postMessage({ type: 'PROGRESS', pct }));
    };
    await Promise.all(SHELL.map(async (u) => {
      const res = await fetch(u + (u.indexOf('?') === -1 ? '?' : '&') + 'v=' + VERSION, { cache: 'reload' });
      if (!res.ok) throw new Error('shell ' + u + ' ' + res.status);
      await cache.put(new Request(u), res);
      await report();
    }));
    for (const u of CDN) { try { await cache.add(new Request(u, { mode: 'cors', cache: 'reload' })); } catch (e) {} }
  })());
  /* Makusudi HATUITI skipWaiting(): toleo jipya linasubiri mtumiaji abonyeze "Sasisha". */
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('hf-shell-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'GET_VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage({ version: VERSION });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('.supabase.co')) return;            /* API/auth/storage: mtandao tu, hakuna cache */
  if (url.origin === self.location.origin) { event.respondWith(fromShell(req)); return; }
  if (url.hostname === 'cdn.jsdelivr.net') { event.respondWith(staleWhileRevalidate(req)); return; }
});

async function fromShell(req) {
  /* hekima-topbar.css/js hayapo tena lakini kurasa bado zinayaomba: jibu tupu papo hapo, usisubiri mtandao */
  const t = req.url.match(/assets\/hekima-topbar\.(css|js)/);
  if (t) return new Response('', { headers: { 'Content-Type': t[1] === 'css' ? 'text/css' : 'application/javascript' } });
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try { return await fetch(req); }
  catch (e) {
    if (req.mode === 'navigate') { const home = await cache.match('portal.html'); if (home) return home; }
    return Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await net) || Response.error();
}
