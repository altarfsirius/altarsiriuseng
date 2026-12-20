(function () {
  var d = document, W = window, BASE = W.SITE_CONTENT || {}, S = BASE, A = W.SITE_API || {};
  var lang = 'en', origEn = {};
  /* Narrative published in Altair Aero Engineering (database) overrides the built-in text; only known keys are accepted. */
  function strv(x, fb) { return (typeof x === 'string') ? x : fb; }
  function mergeRemote(b, r) {
    if (!r || typeof r !== 'object' || !r.text || typeof r.text !== 'object') return b;
    var o = JSON.parse(JSON.stringify(b));
    ['brand', 'contact'].forEach(function (p) { if (r[p] && typeof r[p] === 'object') Object.keys(o[p] || {}).forEach(function (k) { o[p][k] = strv(r[p][k], o[p][k]); }); });
    if (Array.isArray(r.languages)) { var L = r.languages.filter(function (x) { return x === 'en' || x === 'id'; }); if (L.length) o.languages = L; }
    if (r.defaultLang === 'en' || r.defaultLang === 'id') o.defaultLang = r.defaultLang;
    Object.keys(o.text || {}).forEach(function (k) { var e = r.text[k]; if (e && typeof e === 'object') o.text[k] = { en: strv(e.en, o.text[k].en), id: strv(e.id, o.text[k].id) }; });
    return o;
  }
  var CK = 'altarf.remote.v1';
  try { var cj = localStorage.getItem(CK); if (cj) S = mergeRemote(BASE, JSON.parse(cj)); } catch (e) {}
  function langs() { return (S.languages && S.languages.length) ? S.languages : ['en']; }
  function pick() {
    var q = new URLSearchParams(location.search).get('lang'), v = null;
    try { v = localStorage.getItem('altarf.lang'); } catch (e) {}
    var L = langs(), first = q || v || S.defaultLang || L[0];
    return L.indexOf(first) >= 0 ? first : L[0];
  }
  function tx(key, fb) {
    var e = (S.text || {})[key]; if (!e) return fb;
    var v = e[lang]; if (v == null || String(v).trim() === '') v = e.en;
    return (v == null || String(v).trim() === '') ? fb : String(v);
  }
  function el(tag, txt, attrs) { var n = d.createElement(tag); if (txt) n.textContent = txt; for (var k in (attrs || {})) n.setAttribute(k, attrs[k]); return n; }
  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }
  function slot(name, build) {
    d.querySelectorAll('[data-slot="' + name + '"]').forEach(function (e) {
      e.textContent = ''; var n = build(); if (n) { e.appendChild(n); e.hidden = false; } else e.hidden = true;
    });
  }
  function link(label, text, href, ext) {
    var f = d.createDocumentFragment(); f.appendChild(d.createTextNode(label + ': '));
    var a = el('a', text, { href: href }); if (ext) { a.target = '_blank'; a.rel = 'noopener'; } f.appendChild(a); return f;
  }
  function render() {
    var C = S.contact || {}, B = S.brand || {};
    d.documentElement.lang = lang;
    d.querySelectorAll('[data-c]').forEach(function (e) {
      var k = e.getAttribute('data-c');
      if (k === 'ui.legal') return;
      if (!(k in origEn)) origEn[k] = e.textContent;
      e.textContent = tx(k, origEn[k]);
    });
    var pg = d.body.getAttribute('data-page') || 'index';
    var t = tx('meta.' + pg + '.title', d.title); if (t) d.title = t;
    var md = d.querySelector('meta[name="description"]'), ds = tx('meta.' + pg + '.desc', ''); if (md && ds) md.setAttribute('content', ds);
    d.querySelectorAll('.brand b').forEach(function (e) { if (B.name) e.textContent = B.name; });
    d.querySelectorAll('.brand i').forEach(function (e) { if (B.sub) e.textContent = B.sub; });
    var legalName = B.legalName || ((B.name || 'Altarf Sirius') + ' ' + (B.sub || 'Engineering'));
    d.querySelectorAll('[data-c="ui.legal"]').forEach(function (e) {
      e.textContent = tx('ui.legal', '\u00a9 {year} {name}. All rights reserved.').replace('{year}', new Date().getFullYear()).replace('{name}', legalName);
    });
    d.querySelectorAll('[data-portal]').forEach(function (a) { if (/^https:\/\/[^\s<>"]+$/i.test(C.portalUrl || '')) { a.href = C.portalUrl; a.target = '_blank'; a.hidden = false; } else a.hidden = true; });
    slot('email', function () { return /.+@.+\..+/.test(C.email || '') ? link(tx('ui.email', 'Email'), C.email, 'mailto:' + C.email) : null; });
    slot('phone', function () { var p = String(C.phone || '').replace(/[^+\d]/g, ''); return p ? link(tx('ui.phone', 'Phone'), C.phone, 'tel:' + p) : null; });
    slot('wa', function () { var w = digits(C.whatsapp); return w ? link(tx('ui.wa', 'WhatsApp'), tx('ui.chat', 'Chat now'), 'https://wa.me/' + w, true) : null; });
    slot('addr', function () { if (!String(C.address || '').trim()) return null; var f = d.createDocumentFragment(); f.appendChild(d.createTextNode(tx('ui.addr', 'Address') + ': ' + C.address)); return f; });
    paintOffers();
    var bar = d.querySelector('.lang'); if (bar) {
      bar.hidden = langs().length < 2;
      bar.querySelectorAll('[data-lang]').forEach(function (b) { var on = b.getAttribute('data-lang') === lang; b.setAttribute('aria-pressed', on); b.hidden = langs().indexOf(b.getAttribute('data-lang')) < 0; });
    }
  }
  /* Offerings: approved items published in Altair Aero Engineering. The menu stays hidden unless at least one approved item is returned. */
  var OFFERS = [], ofcat = 'all', CATS = ['aircraft', 'component', 'part'];
  function pickL(o, f) { var v = o[f + '_' + lang]; return (v != null && String(v).trim() !== '') ? String(v) : String(o[f + '_en'] || ''); }
  function validOffer(o) { return o && typeof o === 'object' && CATS.indexOf(o.category) >= 0 && typeof o.title_en === 'string' && o.title_en.trim() !== ''; }
  function ensureNav() {
    if (d.querySelector('[data-offers-nav]')) return;
    function mk(after) { var a = el('a', 'Offerings', { href: 'offers.html', 'data-c': 'nav.offers', 'data-offers-nav': '' }); a.hidden = true; if (/offers\.html$/.test(location.pathname)) a.setAttribute('aria-current', 'page'); after.parentNode.insertBefore(a, after.nextSibling); }
    var s1 = d.querySelector('#nav a[href="services.html"]'); if (s1) mk(s1);
    var s2 = d.querySelector('footer a[href="services.html"]'); if (s2) mk(s2);
  }
  function paintOffers() {
    ensureNav();
    d.querySelectorAll('[data-offers-nav]').forEach(function (a) { a.textContent = tx('nav.offers', 'Offerings'); });
    var has = OFFERS.length > 0;
    d.querySelectorAll('[data-offers-nav]').forEach(function (a) { a.hidden = !has; });
    var grid = d.getElementById('ogrid'); if (!grid) return;
    var fl = d.getElementById('ofilter'), em = d.getElementById('oempty');
    grid.textContent = ''; fl.textContent = '';
    if (!has) { em.hidden = false; em.setAttribute('data-c', loaded ? 'offers.empty' : 'offers.loading'); em.textContent = tx(loaded ? 'offers.empty' : 'offers.loading', loaded ? 'There are no offerings at the moment. Please contact us for a specific request.' : 'Loading\u2026'); return; }
    em.hidden = true;
    var present = CATS.filter(function (c) { return OFFERS.some(function (o) { return o.category === c; }); });
    if (present.indexOf(ofcat) < 0) ofcat = 'all';
    if (present.length > 1) ['all'].concat(present).forEach(function (c) {
      var b = el('button', tx(c === 'all' ? 'offers.all' : 'offers.cat.' + c, c), { type: 'button', 'aria-pressed': String(c === ofcat) });
      b.addEventListener('click', function () { ofcat = c; paintOffers(); }); fl.appendChild(b);
    });
    present.forEach(function (c) {
      if (ofcat !== 'all' && ofcat !== c) return;
      var h = el('h2', tx('offers.cat.' + c, c), { 'class': 'ocat' }); grid.appendChild(h);
      var row = el('div', null, { 'class': 'orow' });
      OFFERS.filter(function (o) { return o.category === c; }).forEach(function (o) {
        var card = el('article', null, { 'class': 'ocard' });
        card.appendChild(el('span', tx('offers.type.' + o.offer_type, ''), { 'class': 'otype' }));
        card.appendChild(el('h3', pickL(o, 'title')));
        var ds = pickL(o, 'desc'); if (ds) card.appendChild(el('p', ds));
        var sp = pickL(o, 'spec'); if (sp) card.appendChild(el('p', sp, { 'class': 'ospec' }));
        card.appendChild(el('p', tx('offers.price', 'Price') + ': ' + (String(o.price_text || '').trim() || tx('offers.onrequest', 'On request')), { 'class': 'oprice' }));
        card.appendChild(el('a', tx('offers.enquire', 'Enquire about this'), { 'class': 'btn small', href: 'contact.html?service=' + (c === 'aircraft' ? 'eng' : 'parts') + '&offer=' + encodeURIComponent(pickL(o, 'title').slice(0, 150)) }));
        row.appendChild(card);
      });
      grid.appendChild(row);
    });
  }
  var loaded = false, DIAG = { fetch: 'not started', n: 0 };
  function diag() {
    if (!/[?&]diag=1/.test(location.search)) return;
    var b = d.getElementById('diagbox') || d.body.appendChild(el('div', null, { id: 'diagbox' }));
    b.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:9999;max-width:340px;background:#fff;color:#111;border:2px solid #c9a02f;border-radius:10px;padding:10px 12px;font:12px/1.5 monospace;white-space:pre-wrap';
    b.textContent = ['main.js 1.73.3 (offers code present)', 'content.js has nav.offers: ' + !!((S.text || {})['nav.offers']), 'languages: ' + langs().join(','), 'page has Offerings link: ' + !!d.querySelector('[data-offers-nav]'), 'link hidden: ' + (d.querySelector('[data-offers-nav]') || {}).hidden, 'anon key length: ' + String(A.anonKey || '').length, 'offers request: ' + DIAG.fetch, 'valid offers: ' + OFFERS.length].join('\n');
  }
  function loadOffers() {
    if (!(A.url && A.anonKey && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(A.url) && 'fetch' in W)) { DIAG.fetch = 'NOT SENT (url or anon key missing or invalid)'; loaded = true; paintOffers(); diag(); return; }
    var ctl = ('AbortController' in W) ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch(A.url + '/rest/v1/rpc/site_offers_public', { method: 'POST', headers: { apikey: A.anonKey, Authorization: 'Bearer ' + A.anonKey, 'Content-Type': 'application/json' }, body: '{}', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { DIAG.fetch = 'HTTP ' + r.status; return r.ok ? r.json() : []; })
      .then(function (j) { clearTimeout(to); OFFERS = Array.isArray(j) ? j.filter(validOffer).slice(0, 200) : []; })
      .catch(function (e) { clearTimeout(to); OFFERS = []; DIAG.fetch = 'FAILED: ' + (e && e.name); })
      .then(function () { loaded = true; paintOffers(); diag(); });
  }
  lang = pick(); render(); loadOffers();
  d.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { lang = b.getAttribute('data-lang'); try { localStorage.setItem('altarf.lang', lang); } catch (e) {} render(); });
  });
  var y = d.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
  var bu = d.querySelector('.burger'), n = d.getElementById('nav');
  if (bu && n) {
    bu.addEventListener('click', function () { var o = n.classList.toggle('open'); bu.setAttribute('aria-expanded', o); });
    n.addEventListener('click', function (e) { if (e.target.tagName === 'A') { n.classList.remove('open'); bu.setAttribute('aria-expanded', false); } });
  }
  var els = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in W) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add('in'); });
  var f = d.getElementById('cf');
  if (f) {
    var q = new URLSearchParams(location.search).get('service');
    if (q && f.service.querySelector('[value="' + q + '"]')) f.service.value = q;
    var of = new URLSearchParams(location.search).get('offer');
    if (of && !f.msg.value) f.msg.value = tx('ui.offer_re', 'Regarding the offering') + ': ' + of.slice(0, 150) + '\n\n';
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var C = S.contact || {}, note = d.getElementById('cnote'), sv = f.service.options[f.service.selectedIndex].text, w = digits(C.whatsapp), em = /.+@.+\..+/.test(C.email || '') ? C.email : '';
      if (!f.name.value.trim() || !/.+@.+\..+/.test(f.email.value) || !f.msg.value.trim()) { note.textContent = tx('ui.n_fill', 'Please fill in your name, a valid email and a message.'); return; }
      var body = tx('ui.b_name', 'Name') + ': ' + f.name.value + '\n' + tx('ui.b_company', 'Company') + ': ' + f.company.value + '\n' + tx('ui.b_email', 'Email') + ': ' + f.email.value + '\n' + tx('ui.b_service', 'Service') + ': ' + sv + '\n\n' + f.msg.value;
      if (em) { location.href = 'mailto:' + em + '?subject=' + encodeURIComponent(tx('ui.subj', 'Enquiry') + ': ' + sv) + '&body=' + encodeURIComponent(body); note.textContent = tx('ui.n_mail', 'Your email app should open with the message ready to send.'); }
      else if (w) { W.open('https://wa.me/' + w + '?text=' + encodeURIComponent(body), '_blank', 'noopener'); note.textContent = tx('ui.n_wa', 'WhatsApp opened with your message.'); }
      else note.textContent = tx('ui.n_none', 'Contact details are not published yet. Please try again later.');
    });
  }
  if (A.url && A.anonKey && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(A.url) && 'fetch' in W) {
    var ctl = ('AbortController' in W) ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch(A.url + '/rest/v1/rpc/site_content_public', { method: 'POST', headers: { apikey: A.anonKey, Authorization: 'Bearer ' + A.anonKey, 'Content-Type': 'application/json' }, body: '{}', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        clearTimeout(to); if (!j) return;
        var m = mergeRemote(BASE, j);
        if (JSON.stringify(m) !== JSON.stringify(S)) {
          S = m; try { localStorage.setItem(CK, JSON.stringify(j)); } catch (e) {}
          if (langs().indexOf(lang) < 0) lang = langs()[0];
          render();
        } else { try { localStorage.setItem(CK, JSON.stringify(j)); } catch (e) {} }
      }).catch(function () { clearTimeout(to); });
  }
})();
