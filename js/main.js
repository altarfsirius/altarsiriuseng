(function () {
  var d = document, W = window, S = W.SITE_CONTENT || {};
  var PREVIEW = /[?&]preview=1/.test(location.search);
  var lang = 'en', origEn = {};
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
    d.querySelectorAll('[data-portal]').forEach(function (a) { if (C.portalUrl) { a.href = C.portalUrl; a.target = '_blank'; a.hidden = false; } else a.hidden = true; });
    slot('email', function () { return /.+@.+\..+/.test(C.email || '') ? link(tx('ui.email', 'Email'), C.email, 'mailto:' + C.email) : null; });
    slot('phone', function () { var p = String(C.phone || '').replace(/[^+\d]/g, ''); return p ? link(tx('ui.phone', 'Phone'), C.phone, 'tel:' + p) : null; });
    slot('wa', function () { var w = digits(C.whatsapp); return w ? link(tx('ui.wa', 'WhatsApp'), tx('ui.chat', 'Chat now'), 'https://wa.me/' + w, true) : null; });
    slot('addr', function () { if (!String(C.address || '').trim()) return null; var f = d.createDocumentFragment(); f.appendChild(d.createTextNode(tx('ui.addr', 'Address') + ': ' + C.address)); return f; });
    var bar = d.querySelector('.lang'); if (bar) {
      bar.hidden = langs().length < 2;
      bar.querySelectorAll('[data-lang]').forEach(function (b) { var on = b.getAttribute('data-lang') === lang; b.setAttribute('aria-pressed', on); b.hidden = langs().indexOf(b.getAttribute('data-lang')) < 0; });
    }
  }
  lang = pick(); render();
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
  if (PREVIEW) {
    W.addEventListener('message', function (e) {
      var m = e.data; if (!m || m.type !== 'altarf-preview' || !m.content) return;
      S = m.content; if (m.lang && langs().indexOf(m.lang) >= 0) lang = m.lang; else if (langs().indexOf(lang) < 0) lang = langs()[0];
      render();
    });
    try { W.parent.postMessage({ type: 'altarf-ready' }, '*'); } catch (e) {}
  }
})();
