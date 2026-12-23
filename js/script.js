/* ============================================================================
   B-RAM · Lógica de la página
   ----------------------------------------------------------------------------
   1. Utilidades
   2. Scroll suave con easing para los enlaces internos
   3. Navbar: estado al bajar, progreso de lectura, sección activa, menú móvil
   4. Aparición de elementos al hacer scroll
   5. Contadores animados
   6. Parallax de fotos
   7. Servicios: acordeón nativo + foto que acompaña
   8. Metodología: recorrido por scroll con riel que se dibuja
   9. Tema claro / oscuro
  10. Formularios (sección de contacto y panel lateral)
   ========================================================================== */
(function () {
  'use strict';

  /* 1. ───────────────────────────── Utilidades ─────────────────────────── */
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduceMotion = mqReduce.matches;
  var html = document.documentElement;
  function easeInOutCubic(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  var nav = document.getElementById('nav');
  function navOffset() { return nav ? 62 : 0; }

  /* 2. ──────────────────────── Scroll suave con easing ─────────────────── */
  var scrollAnim = null;
  function smoothScrollTo(targetY) {
    targetY = Math.max(0, Math.min(targetY, document.documentElement.scrollHeight - window.innerHeight));
    if (reduceMotion) { window.scrollTo(0, targetY); return; }
    if (scrollAnim) cancelAnimationFrame(scrollAnim);
    var startY = window.scrollY;
    var dist = targetY - startY;
    var duration = Math.min(1300, Math.max(500, Math.abs(dist) * 0.4));
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      window.scrollTo(0, startY + dist * easeInOutCubic(p));
      if (p < 1) scrollAnim = requestAnimationFrame(step);
      else scrollAnim = null;
    }
    scrollAnim = requestAnimationFrame(step);
  }
  // Si el usuario gira la rueda durante la animación, se le devuelve el control
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = null; } }, { passive: true });
  });

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href');
    if (id === '#' || id === '#top' || link.hasAttribute('data-scroll-top')) {
      e.preventDefault();
      smoothScrollTo(0);
      closeMenu();
      return;
    }
    var target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    var svcIdx = link.getAttribute('data-svc-link');
    if (svcIdx !== null) openService(parseInt(svcIdx, 10));
    smoothScrollTo(target.getBoundingClientRect().top + window.scrollY - navOffset() - 16);
    closeMenu();
    if (history.replaceState) history.replaceState(null, '', id);
  });

  /* 3. ──────────────────────────────── Navbar ──────────────────────────── */
  var navLinks = document.getElementById('nav-links');
  var burger = document.getElementById('nav-burger');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    if (nav) {
      nav.classList.toggle('scrolled', y > 40);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      nav.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    }
    updateParallax();
    updateProc();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', function () { requestAnimationFrame(onScroll); });

  function closeMenu() {
    if (!navLinks || !navLinks.classList.contains('open')) return;
    navLinks.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú');
    burger.querySelector('use').setAttribute('href', '#ic-menu');
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }
  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      var open = !navLinks.classList.contains('open');
      navLinks.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      burger.querySelector('use').setAttribute('href', open ? '#ic-x' : '#ic-menu');
      if (open) nav.classList.add('scrolled');
      else nav.classList.toggle('scrolled', window.scrollY > 40);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  // Subrayado que sigue a la sección visible
  var ink = navLinks && navLinks.querySelector('.nav-ink');
  var linkEls = navLinks ? Array.prototype.slice.call(navLinks.querySelectorAll('a')) : [];
  function moveInk(a) {
    if (!ink) return;
    if (!a) { ink.style.opacity = '0'; return; }
    ink.style.opacity = '1';
    ink.style.width = (a.offsetWidth - 32) + 'px';
    ink.style.transform = 'translateX(' + (a.offsetLeft + 16) + 'px)';
  }
  if ('IntersectionObserver' in window && linkEls.length) {
    var sections = linkEls.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var visible = {};
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
      var best = null, bestRatio = 0;
      sections.forEach(function (s, i) { if (s && visible[s.id] > bestRatio) { bestRatio = visible[s.id]; best = i; } });
      linkEls.forEach(function (a, i) {
        var on = i === best;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      moveInk(best === null ? null : linkEls[best]);
    }, { threshold: [0, .1, .25, .5], rootMargin: '-35% 0px -45% 0px' });
    sections.forEach(function (s) { if (s) secIO.observe(s); });
    window.addEventListener('resize', function () { moveInk(navLinks.querySelector('a.active')); });
  }

  /* 4. ──────────────────────── Aparición al hacer scroll ───────────────── */
  var revealEls = document.querySelectorAll('[data-reveal], [data-stagger]');
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (c, i) { c.style.setProperty('--d', Math.min(i * 80, 480) + 'ms'); });
  });
  // Titular + bajada de un mismo bloque: la bajada entra un poco después
  document.querySelectorAll('[data-reveal] + [data-reveal]').forEach(function (el) { el.style.setProperty('--d', '120ms'); });
  if (html.classList.contains('js-motion') && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        if (el.hasAttribute('data-stagger')) {
          setTimeout(function () { el.classList.add('settled'); }, 1100 + el.children.length * 80);
        }
        el.querySelectorAll('[data-count]').forEach(countUp);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .1 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in', 'settled'); });
  }

  /* 5. ──────────────────────────── Contadores ──────────────────────────── */
  function countUp(el) {
    if (el.dataset.done || reduceMotion) return;
    el.dataset.done = '1';
    var end = parseFloat(el.getAttribute('data-count'));
    var dur = 1700, start = null;
    el.textContent = '0';
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      el.textContent = Math.round(end * easeOutExpo(p));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* 6. ──────────────────────────── Parallax ────────────────────────────── */
  var parallaxEls = reduceMotion ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  function updateParallax() {
    var vh = window.innerHeight;
    parallaxEls.forEach(function (img) {
      var box = img.parentElement.getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) return;
      var speed = parseFloat(img.getAttribute('data-parallax')) || .1;
      var center = box.top + box.height / 2 - vh / 2;
      img.style.transform = 'translate3d(0,' + (-center * speed - box.height * speed * .5).toFixed(1) + 'px,0)';
    });
  }

  /* 7. ──────────────────── Servicios: acordeón nativo ──────────────────── */
  var svcItems = Array.prototype.slice.call(document.querySelectorAll('#svc-list > details'));
  var svcImgs = Array.prototype.slice.call(document.querySelectorAll('.svc-photo img'));
  function syncSvcPhoto() {
    var idx = -1;
    svcItems.forEach(function (d, i) { if (d.open && idx === -1) idx = i; });
    if (idx === -1) return; // si se cierran todos, la foto se queda en la última
    svcImgs.forEach(function (im, i) { im.classList.toggle('on', i === idx); });
  }
  function openService(idx) {
    if (svcItems[idx]) svcItems[idx].open = true;
  }
  svcItems.forEach(function (d) { d.addEventListener('toggle', syncSvcPhoto); });
  // Navegadores sin "name" en <details>: se cierra el resto a mano
  if (!('name' in HTMLDetailsElement.prototype)) {
    svcItems.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) svcItems.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  }

  /* 8. ────────────── Metodología: recorrido por scroll ─────────────────── */
  var procSteps = document.getElementById('proc-steps');
  var steps = procSteps ? Array.prototype.slice.call(procSteps.querySelectorAll('.step')) : [];
  var pImgs = Array.prototype.slice.call(document.querySelectorAll('.proc-media img'));
  var pBig = document.getElementById('proc-big');
  var pMeterT = document.getElementById('proc-meter-t');
  var pMeterFill = document.getElementById('proc-meter-fill');
  var pCur = -1, numTimer;
  function setStep(idx) {
    if (idx === pCur) return;
    pCur = idx;
    steps.forEach(function (s, i) {
      s.classList.toggle('is-active', i === idx);
      s.classList.toggle('is-done', i < idx);
    });
    pImgs.forEach(function (im, i) { im.classList.toggle('on', i === idx); });
    if (pMeterT) pMeterT.textContent = steps[idx].querySelector('h3').textContent;
    if (pMeterFill) pMeterFill.style.setProperty('--prog', ((idx + 1) / steps.length).toFixed(3));
    if (pBig) {
      clearTimeout(numTimer);
      if (reduceMotion) { pBig.textContent = '0' + (idx + 1); return; }
      pBig.classList.add('out');
      numTimer = setTimeout(function () { pBig.textContent = '0' + (idx + 1); pBig.classList.remove('out'); }, 220);
    }
  }
  // El riel se llena según el avance del scroll; la etapa activa es la que cruza el 55 % de la pantalla
  function updateProc() {
    if (!procSteps || !steps.length) return;
    var vh = window.innerHeight;
    var line = vh * .55;
    var box = procSteps.getBoundingClientRect();
    if (box.bottom < -200 || box.top > vh + 200) return;
    var first = steps[0].getBoundingClientRect();
    var last = steps[steps.length - 1].getBoundingClientRect();
    var top = first.top + 24, bottom = last.top + 24;
    var fill = Math.max(0, Math.min(1, (line - top) / Math.max(1, bottom - top)));
    procSteps.style.setProperty('--fill', fill.toFixed(4));
    var idx = 0;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < line) idx = i; });
    setStep(idx);
  }
  if (steps.length) setStep(0);

  /* 9. ──────────────────────────── Tema ────────────────────────────────── */
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    var icon = themeBtn.querySelector('.theme-icon');
    var setIcon = function (t) {
      icon.querySelector('use').setAttribute('href', t === 'dark' ? '#ic-moon' : '#ic-sun');
      themeBtn.setAttribute('aria-label', t === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    };
    setIcon(html.getAttribute('data-theme') || 'dark');
    themeBtn.addEventListener('click', function () {
      var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.classList.add('theme-transitioning');
      html.setAttribute('data-theme', next);
      localStorage.setItem('bram-theme', next);
      if (!reduceMotion) { icon.classList.remove('spin'); void icon.offsetWidth; icon.classList.add('spin'); }
      setTimeout(function () { setIcon(next); }, reduceMotion ? 0 : 230);
      setTimeout(function () { html.classList.remove('theme-transitioning'); }, 500);
    });
  }

  /* 10. ──────────────────────────── Formularios ────────────────────────── */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* Envío de correos con EmailJS (https://www.emailjs.com).
     Completa estos tres valores desde el panel de EmailJS; ver EMAIL.md. */
  var EMAILJS = {
    publicKey: '',   // Account → General → Public Key
    serviceId: '',   // Email Services → Service ID
    templateId: ''   // Email Templates → Template ID
  };

  function sendMail(data) {
    if (!EMAILJS.publicKey || !EMAILJS.serviceId || !EMAILJS.templateId) {
      return Promise.reject(new Error('EmailJS sin configurar'));
    }
    return fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS.serviceId,
        template_id: EMAILJS.templateId,
        user_id: EMAILJS.publicKey,
        template_params: data
      })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(t || ('HTTP ' + r.status)); });
    });
  }
  function setupForm(form, names, opts, onSuccess) {
    if (!form) return;
    var touched = {};
    var get = function (k) { var el = form.querySelector('[name="' + k + '"]'); return el ? el.value.trim() : ''; };
    function validate() {
      var e = {};
      if (!get(names[0])) e[names[0]] = 'Escribe tu nombre.';
      if (!get(names[1])) e[names[1]] = 'Indica la empresa que representas.';
      var mail = get(names[2]);
      if (!mail) e[names[2]] = 'Necesitamos un correo para responderte.';
      else if (!EMAIL_RE.test(mail)) e[names[2]] = 'Revisa el correo: falta algo (ejemplo: nombre@empresa.cl).';
      return e;
    }
    function show(errs) {
      names.forEach(function (k) {
        var input = form.querySelector('[name="' + k + '"]');
        if (!input) return;
        var wrap = input.closest('.fld');
        var bad = errs[k] && touched[k];
        wrap.classList.remove('invalid');
        if (bad) { void wrap.offsetWidth; wrap.classList.add('invalid'); }
        input.setAttribute('aria-invalid', bad ? 'true' : 'false');
        wrap.querySelector('.err').textContent = bad ? errs[k] : '';
      });
    }
    names.forEach(function (k) {
      var input = form.querySelector('[name="' + k + '"]');
      if (!input) return;
      input.addEventListener('blur', function () { if (input.value.trim()) { touched[k] = true; show(validate()); } });
      input.addEventListener('input', function () { if (touched[k]) show(validate()); });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      names.forEach(function (k) { touched[k] = true; });
      var errs = validate();
      show(errs);
      var keys = Object.keys(errs);
      if (keys.length) { form.querySelector('[name="' + keys[0] + '"]').focus(); return; }
      var btn = form.querySelector('button[type="submit"]');
      var label = btn.querySelector('.btn-label');
      var labelText = label.textContent;
      var errBox = form.querySelector('.form-send-err');
      if (errBox) errBox.remove();
      // Campo trampa: si un bot lo completó, simulamos éxito sin enviar nada
      var hp = form.querySelector('[name="sitio_web"]');
      if (hp && hp.value) { onSuccess(); return; }
      btn.disabled = true;
      label.textContent = 'Enviando…';
      var now = new Date();
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      sendMail({
        referencia: 'SOL-' + String(now.getFullYear()).slice(2) + pad(now.getMonth() + 1) + pad(now.getDate())
          + '-' + pad(now.getHours()) + pad(now.getMinutes()),
        origen: opts.origen,
        nombre: get(names[0]),
        empresa: get(names[1]),
        email: get(names[2]),
        reply_to: get(names[2]),
        mensaje: get(names[3]) || 'Sin mensaje adicional.',
        fecha: now.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })
          + ' · ' + now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) + ' h'
      }).then(onSuccess, function (err) {
        if (window.console) console.error('Error al enviar el formulario:', err);
        btn.disabled = false;
        label.textContent = labelText;
        var box = document.createElement('p');
        box.className = 'form-send-err';
        box.setAttribute('role', 'alert');
        box.innerHTML = 'No pudimos enviar tu solicitud. Inténtalo de nuevo o escríbenos a '
          + '<a href="mailto:contacto@b-ram.cl">contacto@b-ram.cl</a>.';
        btn.closest('.form-foot, .float-form-foot').insertAdjacentElement('beforebegin', box);
      });
    });
  }

  function successHtml(btnId, btnText) {
    return '<div class="form-success" role="status">'
      + '<div class="check"><svg aria-hidden="true"><use href="#ic-check"/></svg></div>'
      + '<div class="t">Solicitud recibida</div>'
      + '<p>Un especialista te contactará en las próximas <strong>48 horas hábiles</strong> para coordinar la sesión inicial.</p>'
      + '<button class="btn btn-ghost" type="button" id="' + btnId + '">' + btnText + '</button>'
      + '</div>';
  }

  setupForm(document.getElementById('diag-form'), ['nombre', 'empresa', 'email', 'mensaje'], { origen: 'formulario de contacto' }, function () {
    var w = document.getElementById('form-wrapper');
    w.innerHTML = successHtml('form-reset', 'Enviar otra solicitud');
    document.getElementById('form-reset').addEventListener('click', function () { location.reload(); });
  });

  /* Panel lateral */
  var trigger = document.getElementById('float-trigger');
  var panel = document.getElementById('float-panel');
  var overlay = document.getElementById('float-overlay');
  var closeBtn = document.getElementById('float-panel-close');
  var lastFocus = null;

  function openPanel() {
    if (!panel) return;
    lastFocus = document.activeElement;
    closeMenu();
    panel.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        panel.classList.add('open');
        overlay.classList.add('open');
      });
    });
    trigger.setAttribute('aria-expanded', 'true');
    trigger.classList.add('hidden');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { var f = panel.querySelector('input, textarea, button.btn'); if (f) f.focus({ preventScroll: true }); }, 650);
  }
  function closePanel() {
    if (!panel || !panel.classList.contains('open')) return;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    overlay.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    trigger.classList.remove('hidden');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-form]')) { e.preventDefault(); openPanel(); }
  });
  if (trigger) trigger.addEventListener('click', openPanel);
  if (overlay) overlay.addEventListener('click', closePanel);
  if (closeBtn) closeBtn.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (e) {
    if (!panel || !panel.classList.contains('open')) return;
    if (e.key === 'Escape') closePanel();
    if (e.key === 'Tab') { // mantiene el foco dentro del panel
      var f = panel.querySelectorAll('button, input, textarea, a[href]');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  setupForm(document.getElementById('float-form'), ['ff_nombre', 'ff_empresa', 'ff_email', 'ff_mensaje'], { origen: 'panel «Diagnóstico sin costo»' }, function () {
    var inner = document.getElementById('float-panel-inner');
    inner.innerHTML = successHtml('float-success-close', 'Cerrar');
    document.getElementById('float-success-close').addEventListener('click', closePanel);
    document.getElementById('float-success-close').focus();
  });

  /* Copiar correo */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var label = b.querySelector('span');
      var done = function () {
        b.classList.add('done'); label.textContent = 'Copiado';
        setTimeout(function () { b.classList.remove('done'); label.textContent = 'Copiar'; }, 1800);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, function () {});
    });
  });

  /* El botón flotante se retira al llegar al footer */
  var footEl = document.querySelector('.footer');
  var floatBtn = document.getElementById('float-trigger');
  if (footEl && floatBtn && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      floatBtn.classList.toggle('at-end', en[0].isIntersecting);
    }).observe(footEl);
  }

  /* El botón flotante no aparece mientras el hero (que ya tiene su botón) está a la vista */
  var heroEl = document.getElementById('top');
  if (heroEl && floatBtn && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      floatBtn.classList.toggle('in-hero', en[0].isIntersecting);
    }, { threshold: .35 }).observe(heroEl);
  }

  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  onScroll();
  window.addEventListener('load', onScroll);
})();
