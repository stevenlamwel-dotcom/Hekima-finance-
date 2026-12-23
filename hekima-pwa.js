/* HEKIMA FINANCE — PWA (install, offline, update)
 * Inapakiwa kwenye kila ukurasa wa app, juu ya <head>, baada ya hekima-nav.js.
 * Haibadilishi database, login, wala logic ya biashara. Inaongeza tu:
 *  1) Install / Add to Home Screen
 *  2) Hali ya offline (kuangalia tu, hakuna kutuma wala kuhifadhi)
 *  3) Taarifa ya toleo jipya (update)
 */
(function () {
  'use strict';
  if (window.HkPwa) return;

  var SUPA = 'https://euhteovuhdvefzaavlqx.supabase.co';
  var SNAP = 'hk_home_snapshot_v1';
  var DISMISS = 'hk_install_dismissed';
  var AUTHKEY = /^sb-.+-auth-token$/;
  var FILE = (location.pathname.split('/').pop() || 'index.html');
  var IS_HOME = FILE === 'portal.html';

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function lang() { try { return localStorage.getItem('hekima_lang') === 'sw' ? 'sw' : 'en'; } catch (e) { return 'en'; } }
  function T(sw, en) { return lang() === 'sw' ? sw : en; }
  function hasAuth() { try { return Object.keys(localStorage).some(function (k) { return AUTHKEY.test(k); }); } catch (e) { return false; } }
  function isStandalone() {
    try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; }
  }
  function when(ts) {
    try { return new Date(ts).toLocaleString('sw-TZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  }
  var lastTouch = 0;
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { lastTouch = Date.now(); }, true); });

  /* ---------- head: manifest + icons ---------- */
  (function () {
    try {
      var h = document.head || document.documentElement;
      function add(tag, attrs) {
        var sel = tag + (attrs.rel ? '[rel="' + attrs.rel + '"]' : '[name="' + attrs.name + '"]');
        if (document.querySelector(sel)) return;
        var el = document.createElement(tag); for (var k in attrs) el.setAttribute(k, attrs[k]); h.appendChild(el);
      }
      add('link', { rel: 'manifest', href: 'manifest.webmanifest' });
      add('link', { rel: 'icon', href: 'assets/icons/favicon-48.png', type: 'image/png' });
      add('link', { rel: 'apple-touch-icon', href: 'assets/icons/apple-touch-icon.png' });
      add('meta', { name: 'theme-color', content: '#0b2a5b' });
      add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
      add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
      add('meta', { name: 'apple-mobile-web-app-title', content: 'HEKIMA FINANCE' });
    } catch (e) {}
  })();

  /* ---------- hali ya mtandao ---------- */
  var soft = false;               /* navigator.onLine inasema yes, lakini seva haifikiki */
  var probing = false;
  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  function isOffline() { return navigator.onLine === false || soft; }

  function probe() {
    if (probing || !origFetch) return; probing = true;
    (function tick() {
      origFetch(SUPA + '/auth/v1/health', { mode: 'no-cors', cache: 'no-store' }).then(function () {
        probing = false; if (soft || navigator.onLine === false) { soft = false; render(true); } else { soft = false; }
      }, function () {
        if (!soft) { soft = true; render(false); }
        setTimeout(tick, 6000);
      });
    })();
  }

  /* Zuia kutuma/kuhifadhi bila internet: hakuna ombi linaloanza, kwa hiyo hakuna data inayoandikwa nusu */
  if (origFetch) {
    window.fetch = function (input, init) {
      var url = '', method = 'GET';
      try {
        url = String(typeof input === 'string' ? input : (input && input.url) || input);
        method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      } catch (e) {}
      var isSupa = url.indexOf(SUPA) === 0;
      if (isOffline() && (isSupa || (method !== 'GET' && method !== 'HEAD'))) {
        if (Date.now() - lastTouch < 2000) toast(T('Hakuna internet. Huwezi kutuma wala kuhifadhi sasa.', 'No internet. You can\u2019t submit or save right now.'));
        return Promise.reject(new TypeError('Hakuna internet'));
      }
      var p = origFetch(input, init);
      if (isSupa) p = p.catch(function (err) { if (!err || err.name !== 'AbortError') probe(); throw err; });
      return p;
    };
  }

  /* Usimtoe mtumiaji nje (logout) kwa sababu tu mtandao umekatika */
  try {
    var rm = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (k) {
      try { if (this === window.localStorage && AUTHKEY.test(String(k)) && isOffline()) return; } catch (e) {}
      return rm.apply(this, arguments);
    };
  } catch (e) {}

  /* Futa taarifa zilizohifadhiwa ikiwa mtumiaji ametoka (hakuna session) */
  try { if (!hasAuth()) localStorage.removeItem(SNAP); } catch (e) {}

  /* ---------- UI: toast, banner, overlay ---------- */
  var css = document.createElement('style');
  css.textContent =
    '#hkOffBar{position:fixed;top:0;left:0;right:0;z-index:2147483500;background:#7a1f26;color:#fff;font:600 12px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;padding:7px 12px;padding-top:calc(7px + env(safe-area-inset-top,0px));text-align:center;display:none}' +
    'html.hk-offline #hkOffBar{display:block}html.hk-offline body{padding-top:calc(34px + env(safe-area-inset-top,0px))}' +
    '#hkToast{position:fixed;left:50%;bottom:calc(86px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483600;max-width:88vw;background:#001848;color:#fff;border:1px solid #cc9c24;border-radius:12px;padding:10px 14px;font:600 13px/1.4 system-ui,sans-serif;display:none;text-align:center}' +
    '#hkUpd{position:fixed;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top,0px));z-index:2147483400;background:var(--panel,#fff);color:var(--text,#001848);border:1px solid #cc9c24;border-radius:14px;padding:12px 14px;font:500 13px/1.45 system-ui,sans-serif;display:none;max-width:520px;margin:0 auto}' +
    'html.hk-offline #hkUpd{top:calc(44px + env(safe-area-inset-top,0px))}' +
    '#hkUpd b,#hkIns b{display:block;font-size:14px;margin-bottom:2px}' +
    '.hkbtn{border:0;border-radius:10px;padding:9px 14px;font:700 13px system-ui,sans-serif;cursor:pointer}.hkbtn.p{background:#cc9c24;color:#231603}.hkbtn.g{background:transparent;color:var(--muted,#51606c)}' +
    '#hkIns{margin:12px 14px 0;position:relative;background:var(--panel,#fff);color:var(--text,#001848);border:1px solid var(--border,#dfe4ec);border-left:4px solid #cc9c24;border-radius:14px;padding:12px 38px 12px 14px;font:500 12.5px/1.45 system-ui,sans-serif;display:none}' +
    '#hkIns .x{position:absolute;top:6px;right:8px;background:none;border:0;font-size:20px;line-height:1;color:var(--muted,#51606c);cursor:pointer}' +
    '#hkSheet{position:fixed;inset:0;z-index:2147483550;background:rgba(0,16,48,.55);display:none;align-items:flex-end;justify-content:center}' +
    '#hkSheet .c{background:var(--panel,#fff);color:var(--text,#001848);width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px));font:500 14px/1.6 system-ui,sans-serif}' +
    '#hkSheet h3{margin:0 0 8px;font-size:16px}#hkSheet ol{margin:0 0 14px;padding-left:20px}' +
    '#hkOffPage{position:fixed;inset:0;z-index:2147483300;background:var(--bg,#f4f6f8);color:var(--text,#001848);display:none;align-items:center;justify-content:center;padding:24px;text-align:center;font:500 14px/1.6 system-ui,sans-serif}' +
    '#hkOffPage .c{max-width:340px}#hkOffPage h2{margin:12px 0 6px;font-size:19px}#hkOffPage p{margin:0 0 18px;color:var(--muted,#51606c)}#hkOffPage .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}';
  (document.head || document.documentElement).appendChild(css);

  var toastTimer;
  function toast(msg) {
    try {
      var t = $('hkToast'); if (!t) { t = document.createElement('div'); t.id = 'hkToast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
      t.textContent = msg; t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.style.display = 'none'; }, 3200);
    } catch (e) {}
  }

  var offlineHomeMode = false, loadedOffline = false, snapTs = 0;
  function render(backOnline) {
    var off = isOffline();
    document.documentElement.classList.toggle('hk-offline', off);
    var bar = $('hkOffBar');
    if (bar) {
      bar.textContent = T('Huna internet. ', 'No internet. ') +
        (offlineHomeMode && snapTs ? T('Unaona taarifa za mwisho zilizohifadhiwa (' + when(snapTs) + '). ', 'Showing last saved information (' + when(snapTs) + '). ') : '') +
        T('Huwezi kutuma wala kuhifadhi sasa.', 'You can\u2019t submit or save right now.');
    }
    if (backOnline && !off) {
      /* Internet imerudi: toka kwenye hali ya offline na endelea kawaida */
      if (offlineHomeMode || $('hkOffPage')) { location.reload(); return; }
      toast(T('Internet imerudi.', 'You\u2019re back online.'));
    }
  }
  function offlinePageOverlay() {
    if (IS_HOME || FILE === 'index.html' || $('hkOffPage')) return;
    var o = document.createElement('div'); o.id = 'hkOffPage';
    o.innerHTML = '<div class="c"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#cc9c24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 4-2.6M22 8.8a15 15 0 0 0-9.2-4.7M5 12.9a10 10 0 0 1 3.2-2M19 12.9a10 10 0 0 0-3-2.1M8.5 16.4a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/></svg>' +
      '<h2>' + T('Hakuna internet', 'No internet') + '</h2><p>' + T('Ukurasa huu unahitaji internet ili kuonyesha taarifa za sasa na kuhifadhi kwa usahihi. Taarifa zako ziko salama.', 'This page needs internet to show current information and save correctly. Your data is safe.') + '</p>' +
      '<div class="row"><a class="hkbtn p" href="portal.html" style="text-decoration:none">' + T('Rudi Home', 'Back to Home') + '</a><button class="hkbtn g" type="button" onclick="location.reload()">' + T('Jaribu tena', 'Try again') + '</button></div></div>';
    document.body.appendChild(o); o.style.display = 'flex';
  }

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  ready(function () {
    var bar = document.createElement('div'); bar.id = 'hkOffBar'; bar.setAttribute('role', 'status'); document.body.appendChild(bar);
    loadedOffline = isOffline();
    if (loadedOffline && !IS_HOME) offlinePageOverlay();
    render(false);
    /* Fomu zisitume bila internet */
    document.addEventListener('submit', function (e) {
      if (isOffline()) { e.preventDefault(); e.stopImmediatePropagation(); toast(T('Hakuna internet. Huwezi kutuma wala kuhifadhi sasa.', 'No internet. You can\u2019t submit or save right now.')); }
    }, true);
    if (IS_HOME) { snapshotWatch(); installUi(); exitGuard(); }
    else installMenuOnly();
  });
  window.addEventListener('offline', function () { render(false); });
  window.addEventListener('online', function () { origFetch ? origFetch(SUPA + '/auth/v1/health', { mode: 'no-cors', cache: 'no-store' }).then(function () { soft = false; render(true); }, function () { soft = true; render(false); probe(); }) : render(true); });

  /* ---------- Home: taarifa za mwisho (muhtasari tu, hakuna orodha ya wateja) ---------- */
  function snapshotWatch() {
    var ids = ['homeName', 'homeRole', 'homeInitial', 'homeCashVal', 'homeCash'], timer;
    function save() {
      if (offlineHomeMode || isOffline() || !hasAuth()) return;
      try {
        var n = $('homeName'); if (!n) return; var nm = (n.textContent || '').trim(); if (!nm || nm === '\u2014') return;
        var cash = $('homeCash'), cv = $('homeCashVal');
        var s = { n: nm, r: ($('homeRole') || {}).textContent || '', i: ($('homeInitial') || {}).textContent || '',
                  c: (cash && cash.style.display !== 'none' && cv) ? cv.textContent : null, t: Date.now() };
        localStorage.setItem(SNAP, JSON.stringify(s));
      } catch (e) {}
    }
    var mo = new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(save, 900); });
    ids.forEach(function (id) { var el = $(id); if (el) mo.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style'] }); });
    setTimeout(save, 2500);
  }
  function readSnap() { try { return JSON.parse(localStorage.getItem(SNAP) || 'null'); } catch (e) { return null; } }

  /* Inaitwa na portal.html ikiwa app imefunguliwa bila internet. Inarudisha true ikiwa imeonyesha Home ya taarifa za mwisho. */
  function enterOfflineHome() {
    try {
      if (!isOffline() || !hasAuth()) return false;
      var s = readSnap(); if (!s) return false;
      offlineHomeMode = true; snapTs = s.t || 0;
      if (typeof window.enterApp === 'function') window.enterApp();
      else { if ($('authGate')) $('authGate').style.display = 'none'; if ($('appContent')) $('appContent').style.display = 'block'; }
      if (typeof window.applyScreen === 'function') window.applyScreen('home');
      var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
      set('homeName', s.n); set('homeRole', s.r); set('homeInitial', s.i);
      set('profileName', s.n);
      if (s.c) { var cash = $('homeCash'); if (cash) cash.style.display = 'block'; set('homeCashVal', s.c); }
      render(false); return true;
    } catch (e) { return false; }
  }


  /* ---------- Toka kwa Back mara mbili (kwenye Home, app iliyosakinishwa tu) ----------
   * Back ya kwanza kwenye Home inaonyesha ujumbe; Back ya pili ndani ya sekunde chache inatoka kwenye app.
   * Muhimu: Chrome ya Android inaruka (inapuuza) ingizo la historia lililoongezwa bila mtumiaji kugusa skrini.
   * Kwa hiyo ingizo la ulinzi linawekwa baada ya mguso wa kwanza, si wakati ukurasa unapofunguka.
   * Haibadilishi navigation ya ndani: skrini za mtoto na kurasa nyingine zinarudi Home kama kawaida. */
  function exitGuard() {
    if (!IS_HOME || !isStandalone()) return;
    var armed = false, timer = null;
    var s0 = history.state || {};
    var placed = !!s0.hkExit;
    function homeState() {
      var st = history.state || {}, b = document.body;
      return !st.hkExit && !st.child && (!st.screen || st.screen === 'home') &&
             (!b || !b.getAttribute('data-screen') || b.getAttribute('data-screen') === 'home');
    }
    function sentinel() { try { history.pushState({ screen: 'home', hkExit: 1 }, ''); } catch (e) {} }
    function disarm(push) { armed = false; clearTimeout(timer); if (push && homeState()) sentinel(); }
    function onGesture() {
      if (armed) { disarm(true); return; }
      if (!placed && homeState()) { placed = true; sentinel(); }
    }
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (ev) { window.addEventListener(ev, onGesture, true); });
    window.addEventListener('popstate', function (e) {
      var st = e.state || {};
      if (st.hkExit || st.child || (st.screen && st.screen !== 'home')) return;   /* ingizo la ulinzi au skrini ya mtoto */
      var b = document.body;
      if (b && b.getAttribute('data-screen') && b.getAttribute('data-screen') !== 'home') return;
      if (armed) return;                                                          /* Back ya pili: simu inatoka kwenye app */
      armed = true;
      toast(T('Bonyeza Back tena ili kutoka', 'Press Back again to exit'));
      timer = setTimeout(function () { disarm(true); }, 2200);
    });
  }

  /* ---------- Install ---------- */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; refreshInstall(); });
  window.addEventListener('appinstalled', function () { deferred = null; refreshInstall(); toast(T('HEKIMA FINANCE imesakinishwa.', 'HEKIMA FINANCE installed.')); });

  function env() {
    var ua = navigator.userAgent || '';
    var ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var inapp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|; wv\)/i.test(ua);
    var android = /android/i.test(ua);
    return { ios: ios, inapp: inapp, android: android };
  }
  function dismissed() { try { var t = +localStorage.getItem(DISMISS) || 0; return t && Date.now() - t < 7 * 864e5; } catch (e) { return false; } }

  var APK = 'hekima-finance.apk', apkOk = null;
  function installFallback() {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; refreshInstall(); }, function () {});
      return;
    }
    openSheet();
  }
  function installNow() {
    var e = env();
    if (!(e.android && !e.inapp && origFetch)) { installFallback(); return; }
    if (apkOk === false) { installFallback(); return; }
    origFetch(APK, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      apkOk = !!(r && r.ok);
      if (!apkOk) { installFallback(); return; }
      var a = document.createElement('a'); a.href = APK; a.download = 'HEKIMA-FINANCE.apk';
      document.body.appendChild(a); a.click(); a.remove();
      openSheet([
        T('Subiri upakuaji uishe, kisha fungua faili \u201CHEKIMA-FINANCE.apk\u201D kutoka kwenye taarifa (notification) au kwenye Files \u2192 Downloads', 'Wait for the download to finish, then open \u201CHEKIMA-FINANCE.apk\u201D from the notification or Files \u2192 Downloads'),
        T('Ukiulizwa, ruhusu \u201CInstall unknown apps\u201D kwa Chrome (Settings zinafunguka zenyewe)', 'If asked, allow \u201CInstall unknown apps\u201D for Chrome (Settings opens by itself)'),
        T('Bonyeza Install, kisha Open', 'Tap Install, then Open')
      ], T('App inapakuliwa', 'Downloading the app'));
    }, function () { apkOk = false; installFallback(); });
  }
  function openSheet(custom, title) {
    var e = env(), sh = $('hkSheet');
    if (!sh) { sh = document.createElement('div'); sh.id = 'hkSheet'; document.body.appendChild(sh); sh.addEventListener('click', function (ev) { if (ev.target === sh) sh.style.display = 'none'; }); }
    var steps;
    if (custom) steps = custom;
    else if (e.inapp) steps = [T('Fungua menyu ya kivinjari hiki (\u22EE au \u2026)', 'Open this browser\u2019s menu (\u22EE or \u2026)'), T('Chagua \u201COpen in browser\u201D (Chrome au Safari)', 'Choose \u201COpen in browser\u201D (Chrome or Safari)'), T('Kisha rudi hapa na ubonyeze \u201CSakinisha App\u201D', 'Then come back here and tap \u201CInstall App\u201D')];
    else if (e.ios) steps = [T('Bonyeza kitufe cha Share (mraba wenye mshale wa juu) chini ya kivinjari', 'Tap the Share button (square with an up arrow) in the browser'), T('Tafuta na uchague \u201CAdd to Home Screen\u201D', 'Scroll and choose \u201CAdd to Home Screen\u201D'), T('Bonyeza \u201CAdd\u201D. HEKIMA FINANCE itaonekana kwenye Home Screen', 'Tap \u201CAdd\u201D. HEKIMA FINANCE will appear on your Home Screen')];
    else if (e.android) steps = [T('Bonyeza menyu ya kivinjari (\u22EE juu kulia)', 'Tap the browser menu (\u22EE top right)'), T('Chagua \u201CInstall app\u201D au \u201CAdd to Home screen\u201D', 'Choose \u201CInstall app\u201D or \u201CAdd to Home screen\u201D'), T('Thibitisha. App itaonekana kwenye Home Screen', 'Confirm. The app will appear on your Home Screen')];
    else steps = [T('Tafuta ikoni ya Install upande wa kulia wa address bar (Chrome/Edge)', 'Look for the Install icon at the right of the address bar (Chrome/Edge)'), T('Au fungua menyu ya kivinjari \u2192 \u201CInstall HEKIMA FINANCE\u201D', 'Or open the browser menu \u2192 \u201CInstall HEKIMA FINANCE\u201D')];
    sh.innerHTML = '<div class="c" role="dialog" aria-modal="true"><h3>' + (title || T('Sakinisha HEKIMA FINANCE', 'Install HEKIMA FINANCE')) + '</h3><ol>' +
      steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol><button class="hkbtn p" type="button" id="hkSheetOk" style="width:100%">' + T('Sawa', 'OK') + '</button></div>';
    sh.style.display = 'flex';
    $('hkSheetOk').onclick = function () { sh.style.display = 'none'; };
  }

  function addMenuItems() {
    var menus = document.querySelectorAll('.dots-menu');
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i], b = m.querySelector('[data-hk-install]');
      if (isStandalone()) { if (b) b.remove(); continue; }
      if (b) continue;
      b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-hk-install', '1');
      b.textContent = '\uD83D\uDCE5 ' + T('Download App', 'Download App');
      b.onclick = function () { try { this.parentNode.classList.remove('show'); } catch (e) {} installNow(); };
      var first = m.querySelector('button'); if (first) m.insertBefore(b, first); else m.appendChild(b);
    }
  }
  function installMenuOnly() { addMenuItems(); }

  function refreshInstall() {
    addMenuItems();
    var c = $('hkIns'); if (!c) return;
    c.style.display = (isStandalone() || dismissed()) ? 'none' : 'block';
  }
  function installUi() {
    var host = $('homeActions');
    if (host && host.parentNode && !$('hkIns')) {
      var c = document.createElement('div'); c.id = 'hkIns';
      c.innerHTML = '<button class="x" type="button" aria-label="' + T('Funga', 'Close') + '">\u00D7</button><b>' + T('Pakua HEKIMA FINANCE', 'Download HEKIMA FINANCE') + '</b>' +
        '<div style="margin-bottom:10px">' + T('Pakua app kisha uisakinishe kwenye simu yako.', 'Download the app and install it on your phone.') + '</div>' +
        '<button class="hkbtn p" type="button" id="hkInsGo">' + T('Download App', 'Download App') + '</button>';
      host.parentNode.insertBefore(c, host.nextSibling);
      c.querySelector('.x').onclick = function () { try { localStorage.setItem(DISMISS, String(Date.now())); } catch (e) {} c.style.display = 'none'; };
      $('hkInsGo').onclick = installNow;
    }
    refreshInstall();
  }

  /* ---------- Update ---------- */
  var applying = false, reloaded = false;
  var t0 = Date.now();
  function showUpdate(worker) {
    if (!isStandalone()) {
      /* Browser: hakuna kadi. Mtumiaji akirefresh tab, toleo jipya linaingia lenyewe (mara moja, ukurasa ukiwa umefunguka sasa hivi
       * na hajaanza kuandika wala kugusa kitu, kwa hiyo hakuna kazi inayopotea). */
      if (!lastTouch && Date.now() - t0 < 20000) { applying = true; try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { applying = false; } }
      return;
    }
    pending = worker;
    syncUpdate();
    if (!timer) timer = setInterval(syncUpdate, 700);
  }
  /* Kadi ya toleo jipya inaonekana ukiwa Home tu */
  var pending = null, timer = null, later = false, wasHome = false, checkNow = function () {};
  function onHome() { var h = $('homeScreen'); return !!(h && h.offsetParent !== null); }
  function syncUpdate() {
    var u = $('hkUpd'), home = onHome();
    if (home && !wasHome) checkNow();
    wasHome = home;
    if (!pending || !home || later) { if (u) u.style.display = 'none'; return; }
    if (u && u.style.display === 'block') return;
    var worker = pending;
    if (!u) { u = document.createElement('div'); u.id = 'hkUpd'; u.setAttribute('role', 'alert'); document.body.appendChild(u); }
    u.innerHTML = '<b>' + T('Toleo jipya la HEKIMA FINANCE lipo', 'A new version of HEKIMA FINANCE is available') + '</b>' +
      '<div style="margin-bottom:10px">' + T('Hifadhi kazi uliyoanza, kisha bonyeza Sasisha. Taarifa zako zote zinabaki salama.', 'Finish what you are doing, then tap Update. All your data stays safe.') + '</div>' +
      '<div style="display:flex;gap:8px"><button class="hkbtn p" type="button" id="hkUpdGo">' + T('Sasisha sasa', 'Update now') + '</button><button class="hkbtn g" type="button" id="hkUpdLater">' + T('Baadaye', 'Later') + '</button></div>';
    u.style.display = 'block';
    $('hkUpdGo').onclick = function () { applying = true; $('hkUpdGo').disabled = true; try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { location.reload(); } };
    $('hkUpdLater').onclick = function () { later = true; u.style.display = 'none'; };
  }
  function trackWorker(reg) {
    if (reg.waiting && navigator.serviceWorker.controller) ready(function () { showUpdate(reg.waiting); });
    reg.addEventListener('updatefound', function () {
      var nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) ready(function () { showUpdate(nw); }); });
    });
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (applying && !reloaded) { reloaded = true; location.reload(); } });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        trackWorker(reg);
        var check = function () { if (!isOffline()) reg.update().catch(function () {}); };
        check();
        checkNow = check;
        if (!timer) timer = setInterval(syncUpdate, 700);
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
        setInterval(check, 5 * 60 * 1000);
      }).catch(function () {});
    });
  }

  window.HkPwa = { isOffline: isOffline, enterOfflineHome: enterOfflineHome, install: installNow };
})();
