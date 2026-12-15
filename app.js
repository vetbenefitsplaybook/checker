(function () {
  'use strict';
  var form = document.getElementById('f'), out = document.getElementById('out');
  var selState = document.getElementById('state'), selRating = document.getElementById('rating');
  var PAGES={"Alaska": "alaska", "Arkansas": "arkansas", "Connecticut": "connecticut", "Delaware": "delaware", "Hawaii": "hawaii", "Idaho": "idaho", "Iowa": "iowa", "Kansas": "kansas", "Kentucky": "kentucky", "Louisiana": "louisiana", "Maine": "maine", "Massachusetts": "massachusetts", "Minnesota": "minnesota", "Mississippi": "mississippi", "Montana": "montana", "Nebraska": "nebraska", "Nevada": "nevada", "New Hampshire": "new-hampshire", "New Jersey": "new-jersey", "New Mexico": "new-mexico", "North Dakota": "north-dakota", "Oklahoma": "oklahoma", "Oregon": "oregon", "Rhode Island": "rhode-island", "South Dakota": "south-dakota", "Utah": "utah", "Vermont": "vermont", "West Virginia": "west-virginia", "Wyoming": "wyoming"};
  var DATA = null;
  var last = null;
  var BUNDLE = 'https://vetbenefitsplaybook.gumroad.com/l/disabled-veteran-benefits-by-state';
  // Free-test checklists (same five as the static state pages). Ends Dec 19, 2026; reverted with the static pages.
  var FREE_TEST = {'california-disabled-veteran-benefits-checklist': 1, 'florida-disabled-veteran-benefits-checklist': 1, 'pa-disabled-veteran-benefits-checklist': 1, 'illinois-disabled-veteran-benefits-checklist': 1, 'connecticut-disabled-veteran-benefits-checklist': 1};
  // Same event names as the static pages: gumroad-<Gumroad permalink>.
  function clk(url){var m=/gumroad\.com\/l\/([^?#\/]+)/.exec(url||'');return m?' data-goatcounter-click="gumroad-'+esc(m[1])+'"':'';}
  function link(cls,url,text){var ignore=(url&&String(url).indexOf('/l/disabled-veteran-benefits-by-state')>=0)?' data-gumroad-ignore="true"':'';return '<a class="gumroad-button btn '+cls+'" href="'+esc(gum(url))+'" rel="noopener"'+ignore+clk(url)+'>'+text+'</a>';}
  function addOn(name,url,verb){var m=/\/l\/([^?#\/]+)/.exec(url||''),free=m&&FREE_TEST[m[1]];return link('alt',url,(verb||'Add the full')+' '+esc(name)+' checklist'+(free?': free during a short test (ends Dec 19)':' ($5)'));}
  // Playbook first, then the state checklist add-on, then the bundle (same order as the static state pages).
  function buy(name,url){return link('buy',L_GUIDE,'Get the Playbook ($9.99)')+(url?addOn(name,url):'')+link('alt',BUNDLE,'Playbook + all 50 state checklists ($19.99)');}
  var L_GUIDE = 'https://vetbenefitsplaybook.gumroad.com/l/yvewf';
  function gum(url){if(!url||(url.indexOf('gumroad.com')<0&&url.indexOf('shop.vetbenefitsplaybook.com')<0))return url;if(url.indexOf('referrer=')<0)url=url+(url.indexOf('?')>=0?'&':'?')+'referrer='+encodeURIComponent('https://vetbenefitsplaybook.com/checker');var fm=/\/l\/([^?#\/]+)/.exec(url);if(fm&&(FREE_TEST[fm[1]]||fm[1]==='free-checklist')&&url.indexOf('price=')<0)url+='&wanted=true&price=0';return url;}
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function matches(m, r, pt) {
    if (m.kind === 'all') return true;
    if (m.pt_alone && pt) return true;
    if (m.min_rating !== null && r >= m.min_rating && r <= m.max_rating && (!m.pt_required || pt)) return true;
    return false;
  }
  function card(b) {
    var on = window.VBP && window.VBP.has(b.id);
    var sources = esc(JSON.stringify([{ url: b.source_url, label: b.source_label || 'link' }]));
    var box = '<label class="tick"><input type="checkbox" data-save-id="' + esc(b.id) + '" data-save-title="' + esc(b.title) + '" data-save-sources="' + sources + '" data-save-tag="' + esc(b.label) + '"' + (on ? ' checked' : '') + ' aria-label="Check off: ' + esc(b.title) + '"></label>';
    return '<li class="item' + (on ? ' is-saved' : '') + '"><div class="row">' + box + '<h4>' + esc(b.title) + '</h4><span class="tag">' + esc(b.label) + '</span></div>' +
      (b.qualifies ? '<ul class="q">' + b.qualifies.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(b.summary) + '</p>') + '<p class="meta"><a href="' + esc(b.source_url) + '" rel="noopener">Official source: ' +
      esc(b.source_label || 'link') + '</a> · Last verified ' + esc(b.last_verified) + '</p></li>';
  }
  function list(arr) { return arr.length ? '<ul class="list">' + arr.map(card).join('') + '</ul>' : '<p class="meta">Nothing in this group for your answers.</p>'; }
  var FOOT = document.querySelector('footer.disc').outerHTML;
  function safeUrl(url) {
    try {
      var u = new URL(url, location.href);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    } catch (e) {}
    return '';
  }
  function renderSaved(focus) {
    document.body.classList.add('view-saved');
    var data = window.VBP ? window.VBP.load() : {};
    var ids = Object.keys(data);
    var h = '<div class="panel result"><h2 tabindex="-1" id="rh">Saved</h2>';
    h += '<p class="hint">Checks stay on this device.</p>';
    if (!ids.length) {
      h += '<p>Nothing saved on this device yet.</p>';
    } else {
      h += '<ul class="list">';
      ids.forEach(function (id) {
        var b = data[id] || {};
        var sourcesAttr = esc(JSON.stringify(b.sources || []));
        var links = (b.sources || []).map(function (s) {
          var href = safeUrl(s && s.url);
          if (!href) return '';
          return '<a href="' + esc(href) + '" rel="noopener">Official source: ' + esc((s && s.label) || 'link') + '</a>';
        }).filter(Boolean).join(' · ');
        var pageLink = '';
        try {
          var u = new URL(b.page, location.href);
          if (u.origin === location.origin) pageLink = '<a href="' + esc(u.pathname + u.search) + '">Open this list</a>';
        } catch (e) {}
        h += '<li class="item is-saved"><div class="row"><label class="tick"><input type="checkbox" checked data-save-id="' + esc(id) + '" data-save-title="' + esc(b.title) + '" data-save-sources="' + sourcesAttr + '" data-save-tag="' + esc(b.tag || '') + '" aria-label="Check off: ' + esc(b.title) + '"></label><h3 class="itemtitle">' + esc(b.title) + '</h3>' + (b.tag ? '<span class="tag">' + esc(b.tag) + '</span>' : '') + '</div>';
        h += '<p class="meta">' + links + (links && pageLink ? ' · ' : '') + pageLink + '</p></li>';
      });
      h += '</ul><button type="button" class="btn" id="clear-saved">Clear saved on this device</button>';
    }
    h += '</div>';
    out.innerHTML = h;
    if (focus) {
      var rh = document.getElementById('rh');
      if (rh) { rh.focus(); try { rh.scrollIntoView({ block: 'start' }); } catch (e) {} }
    }
  }
  function refreshSavedFromData() {
    if (!window.VBP || !DATA) return;
    var saved = window.VBP.load();
    var next = JSON.parse(JSON.stringify(saved));
    var changed = false;
    DATA.benefits.forEach(function (b) {
      if (!next[b.id]) return;
      var sources = [{ url: b.source_url, label: b.source_label || 'link' }];
      var cur = next[b.id];
      if (cur.title !== b.title || cur.tag !== b.label || JSON.stringify(cur.sources) !== JSON.stringify(sources)) {
        cur.title = b.title;
        cur.tag = b.label;
        cur.sources = sources;
        changed = true;
      }
    });
    if (changed) window.VBP.replace(next);
  }
  function onRoute() {
    if (location.hash === '#saved') renderSaved(true);
    else if (last) render(last.s, last.r, last.pt);
    else { document.body.classList.remove('view-saved'); out.innerHTML = ''; }
  }
  function render(stateVal, r, pt) {
    document.body.classList.remove('view-saved');
    last = { s: stateVal, r: r, pt: pt };
    var L = DATA.links, live = null, name;
    if (stateVal.indexOf('other:') === 0) { name = stateVal.slice(6); }
    else { live = DATA.live_states.filter(function (s) { return s.slug === stateVal; })[0]; name = live ? live.name : ''; }
    var cleared = DATA.benefits.filter(function (b) { return b.status === 'cleared'; });
    var fed = cleared.filter(function (b) { return b.scope === 'federal'; });
    var st = live ? cleared.filter(function (b) { return b.states.indexOf(live.slug) > -1; }) : [];
    var fedM = fed.filter(function (b) { return matches(b.match, r, pt); });
    var stM = st.filter(function (b) { return matches(b.match, r, pt); });
    var stO = st.filter(function (b) { return !matches(b.match, r, pt); });
    var h = '<div class="panel result"><h2 tabindex="-1" id="rh">Benefits to look into: ' + esc(name) + ', ' + r + '%' + (pt ? ', P&amp;T' : '') + '</h2>';
    var ckUrl = live ? live.checklist_url : null;
    if (!live) { var ck0 = (DATA.checklist_states || []).filter(function (s) { return s.name === name; })[0]; ckUrl = ck0 ? ck0.checklist_url : null; }
    var BUY = buy(name, ckUrl);
    h += '<div class="buybox"><p class="bb-h">Get the Playbook ($9.99)</p>' + BUY + '</div>';
    h += '<p class="meta">These are starting points, not a decision about what you get. Each item has more rules on its official page.</p>';
    h += '<p class="hint">Check an item to save it on this device.</p>';
    var fedO = fed.filter(function (b) { return !matches(b.match, r, pt); });
    h += '<h3>Federal</h3>' + list(fedM);
    if (fedO.length) h += '<details><summary>Other federal benefits with different rules (' + fedO.length + ')</summary>' + list(fedO) + '</details>';
    if (live) {
      h += '<h3>' + esc(name) + '</h3><p class="meta">Last verified ' + esc(live.last_verified) + '</p>' + list(stM);
      if (stO.length) h += '<details><summary>Other ' + esc(name) + ' benefits with different rules (' + stO.length + ')</summary>' + list(stO) + '</details>';
      h += '<div class="ctas">';
    } else {
      var ck = (DATA.checklist_states || []).filter(function (s) { return s.name === name; })[0];
      if (ck && PAGES[name]) {
        h += '<h3>' + esc(name) + '</h3><p>This filter lists federal benefits only. ' + esc(name) + ' state benefits are on the free state page. This checker does not screen them by rating.</p>';
        h += '<div class="ctas">';
        h += '<a class="btn" href="' + esc(PAGES[name]) + '/">Browse ' + esc(name) + ' state benefits</a>';
      } else if (ck) {
        h += '<h3>' + esc(name) + '</h3><p>' + esc(name) + ' benefits aren\'t in this filter. The ' + esc(name) + ' checklist is ready.</p>';
        h += '<div class="ctas">';
      } else if (name === 'District of Columbia') {
        h += '<h3>' + esc(name) + '</h3><p>We don\'t have a DC checklist. The full guide covers every state + DC.</p>';
        h += '<div class="ctas">';
      } else {
        h += '<h3>' + esc(name) + '</h3><p>Our ' + esc(name) + ' checklist isn\'t out yet. The full guide covers every state + DC.</p>';
        h += '<div class="ctas">';
      }
    }
    h += link('', L.free_checklist, 'Free 100% P&amp;T checklist');
    h += '<a class="btn" href="states/">Pick your state (A–Z)</a>';
    h += '<a class="btn" href="' + esc(L.subscribe) + '" rel="noopener">Subscribe on YouTube</a></div>';
    h += FOOT + '</div>';
    out.innerHTML = h;
    try { if (window.goatcounter && window.goatcounter.bind_events) window.goatcounter.bind_events(); } catch (x) {}
    var rh = document.getElementById('rh');
    if (rh) { rh.focus(); try { rh.scrollIntoView({ block: 'start' }); } catch (e) {} }
  }
  function current() {
    var pt = form.querySelector('input[name=pt]:checked');
    return { s: selState.value, r: parseInt(selRating.value, 10), pt: pt && pt.value === 'yes' };
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var c = current();
    if (!c.s) { out.innerHTML = '<p class="panel err" role="alert">Please choose your state.</p>'; selState.focus(); return; }
    if (!DATA) { out.innerHTML = '<p class="panel">Loading…</p>'; return; }
    render(c.s, c.r, c.pt);
    try { history.replaceState(null, '', '?state=' + encodeURIComponent(c.s) + '&rating=' + c.r + '&pt=' + (c.pt ? 'yes' : 'no')); } catch (x) {}
  });
  window.addEventListener('hashchange', onRoute);
  document.addEventListener('vbp-saved', function () {
    if (location.hash === '#saved') renderSaved(false);
  });
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'clear-saved' && window.VBP) window.VBP.clear();
  });
  if (location.hash === '#saved') renderSaved(true);
  fetch('data/benefits.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    DATA = d;
    refreshSavedFromData();
    if (location.hash === '#saved') return;
    var q = new URLSearchParams(location.search), s = q.get('state');
    if (s && selState.querySelector('option[value="' + s.replace(/"/g, '') + '"]')) {
      selState.value = s;
      var r = q.get('rating'); if (r && /^(100|[0-9]0|0)$/.test(r)) selRating.value = r;
      var p = q.get('pt'); if (p === 'no' || p === 'yes') form.querySelector('input[name=pt][value=' + p + ']').checked = true;
      if (q.get('rating')) form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit'));
    }
  }).catch(function () { if (location.hash !== '#saved') out.innerHTML = '<p class="panel err" role="alert">Could not load the benefits list. Please refresh.</p>'; });
})();
