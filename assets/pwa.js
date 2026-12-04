/* Web app « Le jardin des lumières » : service worker, état hors ligne, installation */
(function () {
  'use strict';
  var CACHE = 'rawda-8ae806b08011', TOTAL = 76;
  var LS = 'rawda:pwa-installed';
  var deferred = null, installedNow = false;

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  var isChromium = !isIOS && (brands.some(function (b) { return /Chromium|Google Chrome|Microsoft Edge/.test(b.brand); }) || /Chrome\/|Chromium\/|Edg\//.test(ua));

  function standalone() {
    return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: minimal-ui)').matches)) || navigator.standalone === true;
  }

  /* ---------- Service worker ---------- */
  var swOK = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
  if (swOK) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* ---------- Bouton d'installation ---------- */
  function svgShare() {
    return '<span class="ic" aria-hidden="true"><svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14V2M6 6l4-4 4 4"/><path d="M6 9H3.5v11h13V9H14"/></svg></span>';
  }
  function svgAdd() {
    return '<span class="ic" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="2" width="16" height="16" rx="4"/><path d="M10 6v8M6 10h8"/></svg></span>';
  }
  function modal(title, html) {
    var m = document.createElement('div');
    m.className = 'pwa-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="pwa-box"><h2>' + title + '</h2>' + html + '<div class="ok"><button type="button">Compris</button></div></div>';
    function close() { m.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.ok button')) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(m);
    m.querySelector('.ok button').focus();
    return m;
  }
  function helpIOS() {
    modal('Installer sur iPhone / iPad',
      '<ol><li>Touchez l’icône <b>Partager</b> ' + svgShare() + ' (carré avec une flèche vers le haut), en bas ou en haut de Safari.</li>' +
      '<li>Choisissez <b>« Sur l’écran d’accueil »</b> ' + svgAdd() + '.</li>' +
      '<li>Touchez <b>« Ajouter »</b>.</li></ol>' +
      '<p style="margin:0 0 14px;color:var(--muted);font-size:.9rem">Ouvrez le site dans Safari si l’option n’apparaît pas.</p>');
  }
  function helpOther() {
    modal('Installer l’application',
      '<ol><li>Ouvrez le <b>menu du navigateur</b> (⋮ ou ☰).</li>' +
      '<li>Choisissez <b>« Ajouter à l’écran d’accueil »</b>, <b>« Installer »</b> ou <b>« Installer l’application »</b>.</li>' +
      '<li>Confirmez.</li></ol>' +
      '<p style="margin:0 0 14px;color:var(--muted);font-size:.9rem">Sur ordinateur, Chrome et Edge proposent aussi l’installation via l’icône ⤓ dans la barre d’adresse.</p>');
  }
  function doInstall() {
    if (deferred) {
      var e = deferred; deferred = null;
      e.prompt();
      e.userChoice.then(function (c) {
        if (c && c.outcome === 'accepted') { markInstalled(); }
        refresh();
      }).catch(refresh);
      return;
    }
    if (isIOS) helpIOS(); else helpOther();
  }
  function canShow() {
    if (standalone() || installedNow) return false;
    if (deferred) return true;
    if (isChromium) return false;          // Chrome / Edge : seulement après beforeinstallprompt
    return true;                          // iPhone, iPad, Firefox, Safari… : fenêtre d'aide
  }
  function mkBtn(cls) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pwa-btn ' + cls; b.textContent = '⤓ Installer l’application';
    b.addEventListener('click', doInstall);
    return b;
  }
  function placeButtons() {
    // Accueil : sous « Commencer la lecture »
    var cta = document.querySelector('.cover .cta');
    if (cta && !cta.querySelector('.pwa-install')) {
      var w = document.createElement('div'); w.className = 'pwa-install'; w.appendChild(mkBtn('pwa-home')); cta.appendChild(w);
    }
    var cov = document.querySelector('.cover');
    if (cov && !cov.querySelector('.pwa-state')) {
      var st = document.createElement('p'); st.className = 'pwa-state'; st.id = 'pwa-state'; st.setAttribute('aria-live', 'polite');
      var after = cov.querySelector('.cta'); after.insertAdjacentElement('afterend', st);
      updateState();
    }
    // Menu / sommaire (toutes les pages)
    var tabs = document.querySelector('#drawer .tabs');
    if (tabs && !document.querySelector('.pwa-menu')) tabs.insertAdjacentElement('beforebegin', mkBtn('pwa-menu'));
    refresh();
  }
  function refresh() {
    var show = canShow();
    document.querySelectorAll('.pwa-btn').forEach(function (b) { b.classList.toggle('pwa-hidden', !show); });
    var w = document.querySelector('.pwa-install'); if (w) w.classList.toggle('pwa-hidden', !show);
  }
  function markInstalled() {
    installedNow = true;
    try { localStorage.setItem(LS, '1'); } catch (e) {}
    refresh();
    var st = document.getElementById('pwa-state');
    if (st) { st.textContent = '✓ Application installée'; st.classList.add('ok'); setTimeout(updateState, 4000); }
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = '✓ Application installée';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2500);
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();               // pas de fenêtre automatique
    deferred = e; installedNow = false;
    refresh();
  });
  window.addEventListener('appinstalled', function () { deferred = null; markInstalled(); });
  if (window.matchMedia) {
    var mq = matchMedia('(display-mode: standalone)');
    if (mq.addEventListener) mq.addEventListener('change', refresh);
  }

  /* ---------- État hors ligne (accueil) ---------- */
  var done = false, timer = null;
  function setState(txt, ok) {
    var st = document.getElementById('pwa-state'); if (!st) return;
    st.textContent = txt; st.classList.toggle('ok', !!ok);
  }
  function updateState() {
    if (!document.getElementById('pwa-state')) return;
    if (!swOK || !window.caches) { setState(''); return; }
    if (done) { setState('✓ Site entier disponible hors connexion', true); return; }
    caches.has(CACHE).then(function (has) {
      if (!has) { setState('Téléchargement pour la lecture hors connexion… 0 %'); return 0; }
      return caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (k) { return k.length; });
    }).then(function (n) {
      if (n === undefined) return;
      var pct = Math.min(100, Math.floor(n * 100 / TOTAL));
      if (n >= TOTAL) { done = true; setState('✓ Site entier disponible hors connexion', true); clearInterval(timer); }
      else setState('Téléchargement pour la lecture hors connexion… ' + pct + ' %');
    }).catch(function () {});
  }
  if (swOK && window.caches) timer = setInterval(updateState, 400);

  /* ---------- Insertion dans la page (la couverture est rendue en JS) ---------- */
  function boot() {
    placeButtons();
    var page = document.getElementById('page');
    if (page && window.MutationObserver) new MutationObserver(placeButtons).observe(page, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
