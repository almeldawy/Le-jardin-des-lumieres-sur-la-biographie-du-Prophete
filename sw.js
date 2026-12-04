/* Service worker « Le jardin des lumières » — lecture hors connexion */
'use strict';
const CACHE = 'rawda-8ae806b08011';
const FILES = [
 "./",
 "./01-presentation-de-l-auteur-et-de-l-ouvrage.html",
 "./02-introduction-de-l-auteur.html",
 "./03-muhammad-ses-origines-sa-jeunesse-et-sa-vie-avant.html",
 "./04-la-prophetie-et-l-appel.html",
 "./05-la-proclamation-publique-de-l-appel.html",
 "./06-l-attitude-des-associateurs-envers-le-messager-d-a.html",
 "./07-les-agressions-contre-le-messager-d-allah.html",
 "./08-la-presentation-d-avantages-et-de-tentations.html",
 "./09-le-boycott-general-et-l-imposition-du-blocus.html",
 "./10-l-annee-de-la-tristesse.html",
 "./11-le-messager-a-ta-if.html",
 "./12-la-dispute-des-associateurs-et-leur-demande-de-sig.html",
 "./13-le-voyage-nocturne-et-l-ascension.html",
 "./14-la-presentation-de-l-islam-aux-tribus-et-aux-indiv.html",
 "./15-le-premier-serment-d-al-aqaba.html",
 "./16-le-second-serment-d-al-aqaba.html",
 "./17-l-emigration-des-musulmans-a-medine.html",
 "./18-quraych-a-dar-an-nadwa-et-sa-decision-de-tuer-le-p.html",
 "./19-entre-le-plan-de-quraych-et-le-plan-d-allah-gloire.html",
 "./20-l-emigration-du-prophete.html",
 "./21-les-uvres-du-messager-d-allah-a-medine-l-illuminee.html",
 "./22-les-provocations-de-quraych.html",
 "./23-la-grande-bataille-de-badr.html",
 "./24-la-campagne-d-uhud.html",
 "./25-evenements-et-campagnes.html",
 "./26-la-campagne-des-banu-an-nadir.html",
 "./27-la-campagne-des-coalises-al-ahzab.html",
 "./28-la-campagne-des-banu-qurayza.html",
 "./29-la-campagne-des-banu-al-mustaliq-ou-campagne-d-al.html",
 "./30-la-umra-d-al-hudaybiya.html",
 "./31-la-correspondance-avec-les-rois-et-les-princes.html",
 "./32-entre-les-musulmans-et-les-autres-parties.html",
 "./33-la-campagne-de-khaybar.html",
 "./34-la-campagne-de-dhat-ar-riqa.html",
 "./35-la-umra-de-l-accomplissement-umrat-al-qada.html",
 "./36-la-bataille-de-mu-ta.html",
 "./37-la-grande-conquete-la-conquete-de-la-mecque-l-hono.html",
 "./38-la-campagne-de-hunayn.html",
 "./39-la-campagne-de-tabuk.html",
 "./40-un-mot-sur-les-campagnes.html",
 "./41-le-pelerinage-d-abu-bakr-as-siddiq-qu-allah-l-agre.html",
 "./42-les-delegations-les-predicateurs-et-les-gouverneur.html",
 "./43-le-pelerinage-d-adieu.html",
 "./44-vers-le-compagnon-supreme.html",
 "./45-la-maison-du-prophete.html",
 "./46-les-qualites-physiques-et-morales.html",
 "./assets/icons/apple-touch-icon.png",
 "./assets/icons/favicon-32.png",
 "./assets/icons/icon-192.png",
 "./assets/icons/icon-512.png",
 "./assets/icons/icon-maskable-192.png",
 "./assets/icons/icon-maskable-512.png",
 "./assets/pwa.css",
 "./assets/pwa.js",
 "./fonts/amiri-arabic-400-normal.woff2",
 "./fonts/amiri-arabic-700-normal.woff2",
 "./fonts/amiri-latin-400-normal.woff2",
 "./fonts/amiri-latin-700-normal.woff2",
 "./fonts/amiri-latin-ext-400-normal.woff2",
 "./fonts/amiri-latin-ext-700-normal.woff2",
 "./fonts/amiri-quran-arabic-400-normal.woff2",
 "./fonts/amiri-quran-latin-400-normal.woff2",
 "./fonts/fonts.css",
 "./fonts/literata-latin-400-italic.woff2",
 "./fonts/literata-latin-400-normal.woff2",
 "./fonts/literata-latin-600-normal.woff2",
 "./fonts/literata-latin-ext-400-italic.woff2",
 "./fonts/literata-latin-ext-400-normal.woff2",
 "./fonts/literata-latin-ext-600-normal.woff2",
 "./fonts/spectral-sc-latin-500-normal.woff2",
 "./fonts/spectral-sc-latin-600-normal.woff2",
 "./fonts/spectral-sc-latin-ext-500-normal.woff2",
 "./fonts/spectral-sc-latin-ext-600-normal.woff2",
 "./index.html",
 "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // fichier par fichier : un échec isolé ne bloque pas le reste
    await Promise.all(FILES.map(async (f) => {
      try {
        const res = await fetch(new Request(f, { cache: 'reload' }));
        if (res.ok) await cache.put(f, res);
      } catch (e) { /* ignoré, sera récupéré plus tard */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('rawda-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      if (res && res.status === 404 && req.mode === 'navigate') {
        return (await cache.match('./index.html')) || res;
      }
      return res;
    } catch (e) {
      if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
        const home = await cache.match('./index.html');
        if (home) return home;
      }
      return new Response('', { status: 503, statusText: 'Hors connexion' });
    }
  })());
});
