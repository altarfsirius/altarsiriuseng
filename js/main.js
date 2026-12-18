(function () {
  var C = window.ALTARF || {}, d = document;
  d.querySelectorAll('[data-portal]').forEach(function (a) { if (C.portalUrl) { a.href = C.portalUrl; a.target = '_blank'; } else a.hidden = true; });
  function slot(n, h) { d.querySelectorAll('[data-slot="' + n + '"]').forEach(function (e) { if (h) e.innerHTML = h; else e.hidden = true; }); }
  slot('email', C.email ? 'Email: <a href="mailto:' + C.email + '">' + C.email + '</a>' : '');
  slot('phone', C.phone ? 'Phone: <a href="tel:' + C.phone.replace(/[^+\d]/g, '') + '">' + C.phone + '</a>' : '');
  slot('wa', C.whatsapp ? 'WhatsApp: <a href="https://wa.me/' + C.whatsapp + '" target="_blank" rel="noopener">Chat now</a>' : '');
  var y = d.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
  var b = d.querySelector('.burger'), n = d.getElementById('nav');
  b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  n.addEventListener('click', function (e) { if (e.target.tagName === 'A') { n.classList.remove('open'); b.setAttribute('aria-expanded', false); } });
  var els = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add('in'); });
  var f = d.getElementById('cf');
  if (f) {
    var q = new URLSearchParams(location.search).get('service');
    if (q && f.service.querySelector('[value="' + q + '"]')) f.service.value = q;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = d.getElementById('cnote'), sv = f.service.options[f.service.selectedIndex].text;
      if (!f.name.value.trim() || !/.+@.+\..+/.test(f.email.value) || !f.msg.value.trim()) { note.textContent = 'Please fill in your name, a valid email and a message.'; return; }
      var body = 'Name: ' + f.name.value + '\nCompany: ' + f.company.value + '\nEmail: ' + f.email.value + '\nService: ' + sv + '\n\n' + f.msg.value;
      if (C.email) { location.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Enquiry: ' + sv) + '&body=' + encodeURIComponent(body); note.textContent = 'Your email app should open with the message ready to send.'; }
      else if (C.whatsapp) { window.open('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(body), '_blank', 'noopener'); note.textContent = 'WhatsApp opened with your message.'; }
      else note.textContent = 'Contact details are not published yet. Please try again later.';
    });
  }
})();
