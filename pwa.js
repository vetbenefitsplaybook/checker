(function () {
  'use strict';
  var KEY = 'vbp-saved-v1';

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (e) {
      return {};
    }
  }

  function updateCount() {
    var el = document.getElementById('saved-count');
    if (!el) return;
    var n = Object.keys(load()).length;
    el.textContent = n ? ' (' + n + ')' : '';
  }

  function persist(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    updateCount();
    try { document.dispatchEvent(new CustomEvent('vbp-saved')); } catch (e) {}
  }

  function sourcesFrom(input) {
    var sources = [];
    try { sources = JSON.parse(input.getAttribute('data-save-sources') || '[]'); } catch (e) { sources = []; }
    if (!Array.isArray(sources)) return [];
    return sources.map(function (s) {
      return { url: s && s.url ? String(s.url) : '', label: s && s.label ? String(s.label) : '' };
    }).filter(function (s) { return s.url; });
  }

  window.VBP = {
    load: load,
    has: function (id) { return !!load()[id]; },
    clear: function () { persist({}); },
    replace: function (data) {
      if (JSON.stringify(load()) === JSON.stringify(data)) return;
      persist(data);
    }
  };

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute || !t.getAttribute('data-save-id')) return;
    var data = load();
    var id = t.getAttribute('data-save-id');
    if (t.checked) {
      data[id] = {
        id: id,
        title: t.getAttribute('data-save-title') || '',
        sources: sourcesFrom(t),
        tag: t.getAttribute('data-save-tag') || '',
        page: location.origin + location.pathname + location.search
      };
    } else {
      delete data[id];
    }
    persist(data);
    var li = t.closest ? t.closest('.item') : null;
    if (li) li.classList.toggle('is-saved', !!t.checked);
  });

  function pagePath() {
    var p = location.pathname;
    if (p.endsWith('/index.html')) p = p.slice(0, -'index.html'.length);
    return p;
  }

  function sourceLabel(text) {
    return String(text || '').replace(/^\s*Official source:\s*/, '').trim();
  }

  function enhanceStatic() {
    var items = document.querySelectorAll('.list > .item');
    if (!items.length) return;
    var saved = load();
    var used = {};
    var changed = false;
    var path = pagePath();
    for (var i = 0; i < items.length; i++) {
      var li = items[i];
      if (li.querySelector('[data-save-id]')) continue;
      var h = li.querySelector('h4');
      if (!h) continue;
      var title = (h.textContent || '').replace(/\s+/g, ' ').trim();
      if (!title) continue;
      var id = 'p:' + path + '::' + title;
      if (used[id]) id = id + '::' + i;
      used[id] = 1;
      var anchors = li.querySelectorAll('.meta a[href]');
      var sources = [];
      for (var a = 0; a < anchors.length; a++) {
        var href = anchors[a].getAttribute('href');
        if (!href) continue;
        sources.push({ url: href, label: sourceLabel(anchors[a].textContent) });
      }
      var tagEl = li.querySelector('.tag');
      var tag = tagEl ? (tagEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (saved[id]) {
        saved[id].title = title;
        saved[id].sources = sources;
        saved[id].tag = tag;
        changed = true;
      }
      var row = li.querySelector('.row') || li;
      var label = document.createElement('label');
      label.className = 'tick';
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('data-save-id', id);
      input.setAttribute('data-save-title', title);
      input.setAttribute('data-save-sources', JSON.stringify(sources));
      input.setAttribute('data-save-tag', tag);
      input.setAttribute('aria-label', 'Check off: ' + title);
      if (saved[id]) {
        input.checked = true;
        li.classList.add('is-saved');
      }
      label.appendChild(input);
      row.insertBefore(label, row.firstChild);
    }
    if (changed) window.VBP.replace(saved);
  }

  function manifestBase() {
    var link = document.querySelector('link[rel="manifest"]');
    if (!link) return new URL('./', location.href);
    return new URL('./', link.href);
  }

  function norm(p) {
    if (p.endsWith('/index.html')) p = p.slice(0, -'index.html'.length);
    if (!p.endsWith('/')) p += '/';
    return p;
  }

  function showToast(msg) {
    var el = document.getElementById('share-status');
    if (!el) return;
    el.textContent = msg;
    el.hidden = !msg;
  }

  function shareUrl() {
    return location.origin + location.pathname + location.search;
  }

  function fallbackCopy(url) {
    var box = document.getElementById('copy-fallback');
    var input = document.getElementById('copy-url');
    if (input) {
      input.value = url;
      box.hidden = false;
      input.focus();
      input.select();
    }
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    if (ok) {
      if (box) box.hidden = true;
      showToast('Link copied');
    }
  }

  function copy(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        var box = document.getElementById('copy-fallback');
        if (box) box.hidden = true;
        showToast('Link copied');
      }).catch(function () { fallbackCopy(url); });
    } else {
      fallbackCopy(url);
    }
  }

  function share() {
    var url = shareUrl();
    var title = document.title;
    if (navigator.share) {
      navigator.share({ title: title, text: title, url: url }).then(function () {
        showToast('');
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copy(url);
      });
    } else {
      copy(url);
    }
  }

  function appBar(base) {
    var nav = document.createElement('nav');
    nav.className = 'appbar';
    nav.setAttribute('aria-label', 'App');
    var checker = document.createElement('a');
    checker.href = base.href;
    checker.textContent = 'Checker';
    var saved = document.createElement('a');
    saved.href = new URL('#saved', base).href;
    saved.appendChild(document.createTextNode('Saved'));
    var count = document.createElement('span');
    count.id = 'saved-count';
    saved.appendChild(count);
    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.id = 'vbp-share';
    shareBtn.textContent = 'Share';
    shareBtn.addEventListener('click', share);
    var status = document.createElement('p');
    status.id = 'share-status';
    status.className = 'toast';
    status.setAttribute('role', 'status');
    status.hidden = true;
    var fall = document.createElement('div');
    fall.id = 'copy-fallback';
    fall.className = 'copyfall';
    fall.hidden = true;
    var lab = document.createElement('label');
    lab.appendChild(document.createTextNode('Copy link'));
    var input = document.createElement('input');
    input.id = 'copy-url';
    input.readOnly = true;
    lab.appendChild(input);
    fall.appendChild(lab);
    nav.appendChild(checker);
    nav.appendChild(saved);
    nav.appendChild(shareBtn);
    document.body.appendChild(nav);
    document.body.appendChild(status);
    document.body.appendChild(fall);

    function mark() {
      var here = norm(location.pathname) === norm(new URL(base.href).pathname);
      if (here && location.hash !== '#saved') checker.setAttribute('aria-current', 'page');
      else checker.removeAttribute('aria-current');
      if (here && location.hash === '#saved') saved.setAttribute('aria-current', 'page');
      else saved.removeAttribute('aria-current');
    }
    mark();
    window.addEventListener('hashchange', mark);
    updateCount();
  }

  function installUI() {
    var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (standalone) return;
    var nav = document.querySelector('.appbar');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'install-btn';
    btn.hidden = true;
    btn.textContent = 'Install';
    btn.setAttribute('aria-label', 'Add to home screen');
    if (nav) nav.appendChild(btn);

    var hint = document.createElement('div');
    hint.id = 'install-msg';
    hint.className = 'installhint';
    hint.hidden = true;
    var text = document.createElement('p');
    text.id = 'install-hint-text';
    text.textContent = 'On iPhone, open the browser Share menu, then tap Add to Home Screen.';
    var dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'btn';
    dismiss.textContent = 'Dismiss';
    dismiss.addEventListener('click', function () {
      hint.hidden = true;
      try { localStorage.setItem('vbp-ios-hint', '1'); } catch (e) {}
    });
    hint.appendChild(text);
    hint.appendChild(dismiss);
    var main = document.getElementById('main');
    if (main) main.insertBefore(hint, main.firstChild);
    else document.body.appendChild(hint);

    if (/iphone|ipad|ipod/i.test(navigator.userAgent || '')) {
      btn.hidden = false;
      btn.onclick = function () {
        try { localStorage.removeItem('vbp-ios-hint'); } catch (e) {}
        hint.hidden = false;
        try { hint.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      };
    }

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      btn.hidden = false;
      btn.onclick = function () {
        e.prompt();
        e.userChoice.then(function () { btn.hidden = true; }).catch(function () {});
      };
    });
  }

  function register() {
    if (!('serviceWorker' in navigator)) return;
    var link = document.querySelector('link[rel="manifest"]');
    if (!link) return;
    var base = new URL('./', link.href);
    var opts = { scope: base.pathname };
    try { opts.updateViaCache = 'none'; } catch (e) {}
    navigator.serviceWorker.register(new URL('sw.js', base).href, opts).catch(function (err) {
      console.error('Service worker registration failed', err);
    });
  }

  function isWantedGumroad(a) {
    try { return new URL(a.href).searchParams.get('wanted') === 'true'; } catch (e) { return false; }
  }
  function markWantedLink(el) {
    if (!el) return;
    if (el.nodeType === 1 && el.matches && el.matches('a[href*="gumroad.com/l/"]') && isWantedGumroad(el)) {
      el.setAttribute('data-gumroad-ignore', 'true');
    }
    if (!el.querySelectorAll) return;
    var links = el.querySelectorAll('a[href*="gumroad.com/l/"]');
    for (var i = 0; i < links.length; i++) {
      if (isWantedGumroad(links[i])) links[i].setAttribute('data-gumroad-ignore', 'true');
    }
  }
  function gumroadOverlay() {
    var nodes = document.body ? document.body.querySelectorAll('*') : [];
    for (var i = 0; i < nodes.length; i++) {
      var root = nodes[i].shadowRoot;
      if (!root) continue;
      var frame = root.querySelector('iframe');
      var panel = root.querySelector('.inset-0');
      if (frame && panel) return { frame: frame, panel: panel };
    }
    return null;
  }
  document.addEventListener('click', function (e) {
    var node = e.target;
    var a = node && node.closest ? node.closest('a[href*="gumroad.com/l/"]') : null;
    if (!a) return;
    if (!navigator.onLine) {
      e.stopImmediatePropagation();
      return;
    }
    if (!isWantedGumroad(a)) return;
    var overlay = gumroadOverlay();
    if (!overlay) return;
    var url;
    try { url = new URL(a.href); } catch (err) { return; }
    e.preventDefault();
    url.searchParams.set('overlay', 'true');
    overlay.frame.src = url.toString();
    overlay.frame.style.height = '80vh';
    overlay.panel.style.display = '';
    document.body.style.overflow = 'hidden';
  }, true);
  markWantedLink(document);
  if (window.MutationObserver && document.body) {
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j++) markWantedLink(added[j]);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (/iphone|ipad|ipod/i.test(navigator.userAgent || '') && !standalone) document.documentElement.classList.add('ios-browser');

  var skip = document.querySelector('a.skip');
  var header = document.querySelector('header');
  if (skip && header && skip.parentNode !== header) header.insertBefore(skip, header.firstChild);

  var base = manifestBase();
  appBar(base);
  enhanceStatic();
  installUI();
  register();
})();
