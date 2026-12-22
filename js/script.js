/* ============================================================================
   B-RAM · Lógica de la página
   ----------------------------------------------------------------------------
   1. Utilidades (movimiento reducido, easing)
   2. Scroll suave con easing para todos los enlaces internos
   3. Navbar: estado al bajar, ocultar/mostrar, progreso, sección activa, menú móvil
   4. Aparición de elementos al hacer scroll
   5. Contadores animados
   6. Parallax de fotos
   7. Línea de etapas de la metodología
   8. Pestañas de servicios
   9. Tema claro / oscuro
  10. Formularios (sección de contacto y panel lateral)
   ========================================================================== */
(function () {
  'use strict';

  /* 1. ───────────────────────────── Utilidades ─────────────────────────── */
  // Las animaciones se muestran siempre (decisión del cliente). Solo el parallax respeta
  // la preferencia del sistema de reducir movimiento, porque es lo que más puede marear.
  var reduceMotion = false;
  var noParallax = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;
  function easeInOutCubic(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  var nav = document.getElementById('nav');
  function navOffset() { return nav ? 66 * (parseFloat(getComputedStyle(document.documentElement).zoom) || 1) : 0; }

  /* 2. ──────────────────────── Scroll suave con easing ─────────────────── */
  var scrollAnim = null;
  function smoothScrollTo(targetY) {
    targetY = Math.max(0, Math.min(targetY, document.documentElement.scrollHeight - window.innerHeight));
    if (reduceMotion) { window.scrollTo(0, targetY); return; }
    if (scrollAnim) cancelAnimationFrame(scrollAnim);
    var startY = window.scrollY;
    var dist = targetY - startY;
    var duration = Math.min(1400, Math.max(550, Math.abs(dist) * 0.45));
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
  // Si el usuario gira la rueda durante la animación, se la devolvemos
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
    if (svcIdx !== null) setActiveService(parseInt(svcIdx, 10));
    smoothScrollTo(target.getBoundingClientRect().top + window.scrollY - navOffset());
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
    }
    updateParallax();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });

  function closeMenu() {
    if (!navLinks || !navLinks.classList.contains('open')) return;
    navLinks.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú');
    burger.querySelector('use').setAttribute('href', '#ic-menu');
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
      linkEls.forEach(function (a, i) { a.classList.toggle('active', i === best); });
      moveInk(best === null ? null : linkEls[best]);
    }, { threshold: [0, .15, .3, .5], rootMargin: '-30% 0px -40% 0px' });
    sections.forEach(function (s) { if (s) secIO.observe(s); });
    window.addEventListener('resize', function () { moveInk(navLinks.querySelector('a.active')); });
  }

  /* 4. ──────────────────────── Aparición al hacer scroll ───────────────── */
  var revealEls = document.querySelectorAll('[data-reveal], [data-stagger]');
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (c, i) { c.style.setProperty('--d', (i * 90) + 'ms'); });
  });
  if (html.classList.contains('js-motion') && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        if (el.hasAttribute('data-stagger')) {
          // Al terminar la entrada, quita los retrasos para que el hover responda al instante
          setTimeout(function () { el.classList.add('settled'); }, 1200 + el.children.length * 90);
        }
        el.querySelectorAll('[data-count]').forEach(countUp);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: .12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in', 'settled'); });
  }

  /* 5. ──────────────────────────── Contadores ──────────────────────────── */
  function countUp(el) {
    if (el.dataset.done || reduceMotion) return;
    el.dataset.done = '1';
    var end = parseFloat(el.getAttribute('data-count'));
    var dur = 1600, start = null;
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
  var parallaxEls = noParallax ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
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

  /* 7. ─────────────────── Metodología: etapas que avanzan solas ─────────── */
  var proc = document.getElementById('proc');
  if (proc) {
    var pTabs = Array.prototype.slice.call(proc.querySelectorAll('.proc-step'));
    var pPanels = Array.prototype.slice.call(proc.querySelectorAll('.proc-panel'));
    var pImgs = Array.prototype.slice.call(proc.querySelectorAll('.proc-media img'));
    var pBig = document.getElementById('proc-big');
    var pCur = 0;
    var pSide = document.getElementById('proc-side');
    // Mueve el indicador y llena el riel hasta la etapa activa
    var placeInd = function () {
      if (!pSide) return;
      var t = pTabs[pCur];
      var y = t.offsetTop, h = t.offsetHeight;
      pSide.style.setProperty('--ind-y', y + 'px');
      pSide.style.setProperty('--ind-h', h + 'px');
      pSide.style.setProperty('--fill', Math.max(0, y + h / 2 - 24) + 'px');
    };
    var numTimer;
    var setProc = function (idx) {
      if (idx === pCur) return;
      pCur = idx;
      pTabs.forEach(function (t, i) {
        var on = i === idx;
        t.classList.toggle('active', on);
        t.classList.toggle('done', i < idx);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        // reinicia la barra de progreso
        var bar = t.querySelector('.proc-bar i');
        if (on && bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      });
      pPanels.forEach(function (p, i) {
        var on = i === idx;
        p.classList.toggle('on', on);
        p.inert = !on;
        if (on) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true');
      });
      pImgs.forEach(function (im, i) { im.classList.toggle('on', i === idx); });
      placeInd();
      if (pBig) {
        clearTimeout(numTimer);
        pBig.classList.add('out');
        numTimer = setTimeout(function () { pBig.textContent = '0' + (idx + 1); pBig.classList.remove('out'); }, 300);
      }
    };
    placeInd();
    window.addEventListener('resize', placeInd);
    window.addEventListener('load', placeInd);
    pTabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setProc(i); });
      t.addEventListener('keydown', function (e) {
        var dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var n = (i + dir + pTabs.length) % pTabs.length;
        setProc(n); pTabs[n].focus();
      });
      // al completarse la barra, pasa a la siguiente etapa
      var bar = t.querySelector('.proc-bar i');
      if (bar) bar.addEventListener('animationend', function () { if (i === pCur) setProc((pCur + 1) % pTabs.length); });
    });
    // Solo avanza cuando está a la vista; se pausa con el mouse o el foco dentro
    proc.addEventListener('mouseenter', function () { proc.classList.add('paused'); });
    proc.addEventListener('mouseleave', function () { proc.classList.remove('paused'); });
    proc.addEventListener('focusin', function () { proc.classList.add('paused'); });
    proc.addEventListener('focusout', function (e) { if (!proc.contains(e.relatedTarget)) proc.classList.remove('paused'); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        proc.classList.toggle('running', en[0].isIntersecting);
      }, { threshold: .45 }).observe(proc);
    }
  }

  /* 8. ──────────────────────── Pestañas de servicios ───────────────────── */
  var SERVICES = [
    {
      icon: 'ic-coin',
      title: 'Gestión de subsidios a favor del empleador',
      body: 'Identificamos, validamos y gestionamos los subsidios a los que tu empresa tiene derecho: contratación, permanencia laboral, SUE y otros incentivos de la normativa vigente. Muchas empresas los pierden por falta de gestión oportuna.',
      items: ['Subsidios no gestionados', 'Validación de requisitos normativos', 'Aplicación correcta del beneficio', 'Regularización administrativa']
    },
    {
      icon: 'ic-exchange',
      title: 'Recuperación de pagos previsionales en exceso',
      body: 'Revisamos la trazabilidad histórica de cotizaciones para detectar pagos duplicados, mal imputados o excesivos. Cuantificamos el monto recuperable y gestionamos la devolución directamente ante las instituciones.',
      items: ['Excesos por licencias médicas', 'Trabajo pesado y SIS', 'Rezagos AFC', 'Cuantificación y recuperación']
    },
    {
      icon: 'ic-file-check',
      title: 'Regularización de deudas e inconsistencias previsionales',
      body: 'Diagnosticamos el origen técnico de deudas o inconsistencias y gestionamos su normalización ante AFP, Isapres, AFC u otras entidades. Intervenimos en el boletín laboral y previsional para proteger el cumplimiento de la empresa.',
      items: ['Boletín laboral y previsional', 'Regularización técnica', 'Apoyo administrativo', 'Normalización del registro']
    }
  ];
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function renderService(idx) {
    var s = SERVICES[idx];
    var items = s.items.map(function (it, i) {
      return '<div class="svc-detail-item" style="--i:' + i + '"><svg aria-hidden="true"><use href="#ic-check"/></svg><span>' + esc(it) + '</span></div>';
    }).join('');
    var n = '0' + (idx + 1);
    return '<div class="svc-detail-inner">'
      + '<span class="svc-detail-num" aria-hidden="true">' + n + '</span>'
      + '<div class="svc-detail-head">'
      + '<span class="svc-detail-ic"><svg aria-hidden="true"><use href="#' + s.icon + '"/></svg></span>'
      + '<span class="svc-detail-count">Frente ' + n + ' <i>/ 0' + SERVICES.length + '</i></span>'
      + '<h3>' + esc(s.title) + '</h3>'
      + '</div>'
      + '<p class="svc-detail-desc">' + esc(s.body) + '</p>'
      + '<p class="svc-detail-sub">Alcance</p>'
      + '<div class="svc-detail-items">' + items + '</div>'
      + '</div>';
  }
  var detail = document.getElementById('svc-detail');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#svc-tabs .svc-tab'));
  var currentSvc = -1;
  function setActiveService(idx) {
    if (!detail || idx === currentSvc || !SERVICES[idx]) return;
    tabs.forEach(function (t, i) {
      var on = i === idx;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    detail.setAttribute('aria-labelledby', 'svc-tab-' + idx);
    var old = detail.querySelector('.svc-detail-inner');
    var first = currentSvc === -1;
    currentSvc = idx;
    if (old && !reduceMotion && !first) {
      detail.style.minHeight = detail.offsetHeight + 'px';
      old.classList.add('out');
      setTimeout(function () { detail.innerHTML = renderService(idx); detail.style.minHeight = ''; }, 200);
    } else {
      detail.innerHTML = renderService(idx);
    }
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { setActiveService(i); });
    t.addEventListener('keydown', function (e) {
      var dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      var n = (i + dir + tabs.length) % tabs.length;
      setActiveService(n);
      tabs[n].focus();
    });
  });
  setActiveService(0);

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
      icon.classList.remove('spin'); void icon.offsetWidth; icon.classList.add('spin');
      setTimeout(function () { setIcon(next); }, 230);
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

  /* Barra de desplazamiento flotante */
  (function () {
    var bar = document.createElement('div');
    bar.className = 'sbar';
    bar.setAttribute('aria-hidden', 'true');
    var thumb = document.createElement('div');
    thumb.className = 'sbar-thumb';
    bar.appendChild(thumb);
    document.body.appendChild(bar);
    var th = 0, idleT;
    function metrics() {
      var vh = window.innerHeight, dh = document.documentElement.scrollHeight;
      return { vh: vh, dh: dh, max: Math.max(1, dh - vh) };
    }
    // Con zoom en <html>, los px de estilo se multiplican: se divide por el factor
    function zf() { return parseFloat(getComputedStyle(document.documentElement).zoom) || 1; }
    function place() {
      var m = metrics(), z = zf();
      bar.style.display = m.dh <= m.vh + 1 ? 'none' : '';
      th = Math.max(40, m.vh * m.vh / m.dh);
      thumb.style.height = (th / z) + 'px';
      var y = (window.scrollY / m.max) * (m.vh - th);
      thumb.style.transform = 'translateY(' + (y / z) + 'px)';
      bar.classList.remove('idle');
      clearTimeout(idleT);
      idleT = setTimeout(function () { bar.classList.add('idle'); }, 1200);
    }
    function toScroll(clientY, offset) {
      var m = metrics();
      var y = Math.min(Math.max(0, clientY - offset), m.vh - th);
      window.scrollTo({ top: y / (m.vh - th) * m.max, behavior: 'instant' });
    }
    var grab = 0;
    thumb.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      grab = e.clientY - thumb.getBoundingClientRect().top;
      bar.classList.add('drag');
      thumb.setPointerCapture(e.pointerId);
    });
    thumb.addEventListener('pointermove', function (e) { if (bar.classList.contains('drag')) toScroll(e.clientY, grab); });
    thumb.addEventListener('pointerup', function () { bar.classList.remove('drag'); });
    thumb.addEventListener('pointercancel', function () { bar.classList.remove('drag'); });
    bar.addEventListener('pointerdown', function (e) {
      if (e.target !== bar) return;
      var m = metrics();
      window.scrollTo({ top: Math.min(Math.max(0, (e.clientY - th / 2) / (m.vh - th)), 1) * m.max, behavior: 'smooth' });
    });
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    window.addEventListener('load', place);
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(document.body);
    place();
  })();

  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  onScroll();
})();
