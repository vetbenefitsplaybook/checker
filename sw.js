/* Vet Benefits Playbook checker.
   CACHE is the only cache this worker keeps. Activate deletes every other
   cache, so bump the version when a publish should drop offline copies now.
   GET requests are network-first: a good response replaces the cache, and
   the cache is used only when the network fails. Data updates show up online,
   and a cached copy is not kept forever across published versions. */
var CACHE = 'vbp-v15';
var PAGES = [
    'alabama/index.html',
    'alaska/index.html',
    'arizona/index.html',
    'arkansas/index.html',
    'california/index.html',
    'colorado/index.html',
    'connecticut/index.html',
    'delaware/index.html',
    'florida/index.html',
    'georgia/index.html',
    'hawaii/index.html',
    'idaho/index.html',
    'illinois/index.html',
    'index.html',
    'indiana/index.html',
    'iowa/index.html',
    'kansas/index.html',
    'kentucky/index.html',
    'louisiana/index.html',
    'maine/index.html',
    'maryland/index.html',
    'massachusetts/index.html',
    'michigan/index.html',
    'minnesota/index.html',
    'mississippi/index.html',
    'missouri/index.html',
    'montana/index.html',
    'nebraska/index.html',
    'nevada/index.html',
    'new-hampshire/index.html',
    'new-jersey/index.html',
    'new-mexico/index.html',
    'new-york/index.html',
    'north-carolina/index.html',
    'north-dakota/index.html',
    'ohio/index.html',
    'oklahoma/index.html',
    'oregon/index.html',
    'pa/index.html',
    'pennsylvania/index.html',
    'rhode-island/index.html',
    'south-carolina/index.html',
    'south-dakota/index.html',
    'states/index.html',
    'tennessee/index.html',
    'texas/index.html',
    'utah/index.html',
    'vermont/index.html',
    'virginia/index.html',
    'washington/index.html',
    'west-virginia/index.html',
    'wisconsin/index.html',
    'wyoming/index.html'
];
var ASSETS = [
    'style.css',
    'email-signup.css',
    'email-signup.js',
    'email-signup-service-member.jpg',
    'app.js',
    'pwa.js',
    'manifest.json',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-192.png',
    'icon-maskable-512.png',
    'apple-touch-icon.png',
    'favicon-32.png',
    'data/benefits.json'
];

function putBoth(cache, rel) {
  var indexUrl = new URL(rel, self.registration.scope).href;
  return fetch(indexUrl).then(function (res) {
    if (!res || res.status !== 200) throw new Error('precache ' + rel + ' ' + (res && res.status));
    var dirUrl = new URL(rel.replace(/index\.html$/, ''), self.registration.scope).href;
    var copy = res.clone();
    return cache.put(indexUrl, res).then(function () {
      if (dirUrl !== indexUrl) return cache.put(dirUrl, copy);
    });
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      var pages = Promise.allSettled(PAGES.map(function (rel) {
        return putBoth(cache, rel).catch(function (err) {
          console.error('precache skipped', rel, err);
        });
      }));
      var assets = Promise.all(ASSETS.map(function (rel) {
        return cache.add(new URL(rel, self.registration.scope).href);
      }));
      return Promise.all([pages, assets]);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function relKey(pathname) {
  var scopePath = new URL(self.registration.scope).pathname;
  if (pathname.indexOf(scopePath) !== 0) return '';
  var p = pathname.slice(scopePath.length);
  if (p === '' || p === '/') return 'index.html';
  if (p.endsWith('/')) p += 'index.html';
  return p;
}

function isDoc(req) {
  if (req.mode === 'navigate') return true;
  var accept = req.headers.get('accept') || '';
  return accept.indexOf('text/html') !== -1;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  // Checkout hosts are never cached or answered here.
  if (/(^|\.)gumroad\.com$/.test(url.hostname) || /(^|\.)gum\.co$/.test(url.hostname)) return;
  if (url.origin !== self.location.origin) return;
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;
  if (url.pathname.endsWith('/sw.js')) return;
  event.respondWith(networkFirst(req, url));
});

function networkFirst(req, url) {
  var doc = isDoc(req);
  return fetch(req).then(function (res) {
    if (res && res.status === 200 && res.type === 'basic' && !res.redirected) {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) {
        if (doc) {
          var rel = relKey(url.pathname);
          if (rel) return cache.put(new URL(rel, self.registration.scope).href, copy);
        }
        return cache.put(req, copy);
      }).catch(function () {});
    }
    return res;
  }).catch(function () {
    return caches.open(CACHE).then(function (cache) {
      var rel = relKey(url.pathname);
      var lookup = rel ? cache.match(new URL(rel, self.registration.scope).href) : Promise.resolve(undefined);
      return lookup.then(function (hit) {
        if (hit) return hit;
        return cache.match(req, { ignoreSearch: true }).then(function (hit2) {
          if (hit2) return hit2;
          if (doc && rel && rel !== 'index.html') return Response.redirect(self.registration.scope, 302);
          return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain;charset=UTF-8' } });
        });
      });
    });
  });
}
