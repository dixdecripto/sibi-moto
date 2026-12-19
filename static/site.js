/* Sibi Moto: menu telefono e reveal allo scroll. Il sito funziona anche senza. */
(function () {
  var d = document;
  var btn = d.querySelector('.menu-btn');
  var menu = d.getElementById('menu-principale');
  if (btn && menu) {
    btn.hidden = false;
    var chiudi = function () {
      menu.classList.remove('aperto');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Apri il menu');
    };
    btn.addEventListener('click', function () {
      var aperto = menu.classList.toggle('aperto');
      btn.setAttribute('aria-expanded', aperto ? 'true' : 'false');
      btn.setAttribute('aria-label', aperto ? 'Chiudi il menu' : 'Apri il menu');
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aperto')) { chiudi(); btn.focus(); }
    });
  }

  var ridotto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ridotto || !('IntersectionObserver' in window)) return;
  var bersagli = d.querySelectorAll('.sezione > .titolo-sezione, .testa-sezione, .due-colonne > *, .numeri > *');
  if (!bersagli.length) return;
  var oss = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) {
      if (v.isIntersecting) { v.target.classList.add('visto'); oss.unobserve(v.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var alto = window.innerHeight;
  Array.prototype.forEach.call(bersagli, function (el, i) {
    if (el.getBoundingClientRect().top < alto) return; /* già in vista: niente effetto */
    el.classList.add('rivela');
    if (el.classList.contains('card')) el.style.transitionDelay = ((i % 3) * 70) + 'ms';
    oss.observe(el);
  });
})();

/* Movimento della home: sipario una volta per visita, sfondo che cambia, parallasse, contatori, carosello. */
(function () {
  var d = document, w = window;
  try {
    if (sessionStorage.getItem('sibi-visto')) d.documentElement.classList.add('visto-prima');
    else sessionStorage.setItem('sibi-visto', '1');
  } catch (e) {}
  var ridotto = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* carosello: frecce e trascinamento */
  Array.prototype.forEach.call(d.querySelectorAll('[data-binario]'), function (b) {
    var frecce = b.parentNode.querySelectorAll('[data-verso]');
    Array.prototype.forEach.call(frecce, function (f) {
      f.addEventListener('click', function () {
        b.scrollBy({ left: Number(f.getAttribute('data-verso')) * Math.min(b.clientWidth * 0.8, 760), behavior: ridotto ? 'auto' : 'smooth' });
      });
    });
    var giu = false, x0 = 0, s0 = 0, mosso = false;
    b.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; giu = true; mosso = false; x0 = e.clientX; s0 = b.scrollLeft; });
    w.addEventListener('pointermove', function (e) {
      if (!giu) return;
      if (Math.abs(e.clientX - x0) > 6) { mosso = true; b.classList.add('presa'); }
      b.scrollLeft = s0 - (e.clientX - x0);
    });
    w.addEventListener('pointerup', function () { giu = false; b.classList.remove('presa'); });
    b.addEventListener('click', function (e) { if (mosso) { e.preventDefault(); mosso = false; } }, true);
    b.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  if (ridotto) return;

  /* sfondo dell'apertura che cambia */
  var foto = d.querySelectorAll('.palco-sfondo img');
  if (foto.length > 1) {
    var i = 0;
    setInterval(function () {
      foto[i].classList.remove('su');
      i = (i + 1) % foto.length;
      foto[i].classList.add('su');
    }, 4200);
  }

  /* parallasse leggera */
  var para = d.querySelectorAll('[data-para]');
  if (para.length) {
    var inCorso = false;
    var muovi = function () {
      inCorso = false;
      Array.prototype.forEach.call(para, function (el) {
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < 0 || r.top > w.innerHeight) return;
        el.style.transform = 'translate3d(0,' + (-r.top * Number(el.getAttribute('data-para'))).toFixed(1) + 'px,0)';
      });
    };
    w.addEventListener('scroll', function () { if (!inCorso) { inCorso = true; requestAnimationFrame(muovi); } }, { passive: true });
  }

  if (!('IntersectionObserver' in w)) return;

  /* contatori */
  var conta = function (el) {
    var fine = Number(el.getAttribute('data-conta')), t0 = null;
    var passo = function (t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1300);
      el.textContent = Math.round(fine * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(passo);
    };
    el.textContent = '0';
    setTimeout(function () { requestAnimationFrame(passo); }, d.documentElement.classList.contains('visto-prima') ? 200 : 1900);
  };
  Array.prototype.forEach.call(d.querySelectorAll('[data-conta]'), conta);

  /* comparse: tessere, fascia, sede */
  var oss = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('visto'); oss.unobserve(v.target); } });
  }, { threshold: 0.18 });
  Array.prototype.forEach.call(d.querySelectorAll('.porta'), function (el, n) {
    el.classList.add('svela'); el.style.transitionDelay = (n * 120) + 'ms'; oss.observe(el);
  });
  Array.prototype.forEach.call(d.querySelectorAll('.fascia-in > *, .sede > *, .marche, .binario .card'), function (el, n) {
    if (el.getBoundingClientRect().top < w.innerHeight) return;
    el.classList.add('rivela'); el.style.transitionDelay = ((n % 4) * 90) + 'ms'; oss.observe(el);
  });
})();

/* Scena d'apertura: le moto passano una dopo l'altra e la scena segue lo scroll. */
(function () {
  var d = document, w = window;
  var palco = d.querySelector('.scena-moto');
  if (!palco) return;
  if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var foto = palco.querySelectorAll('img'), i = 0;
  if (foto.length > 1) {
    setInterval(function () {
      if (d.hidden) return;
      var esce = foto[i];
      i = (i + 1) % foto.length;
      var entra = foto[i];
      palco.classList.add('cambia');
      esce.classList.remove('qui'); esce.classList.add('via');
      entra.classList.remove('via'); entra.classList.add('qui');
      setTimeout(function () { esce.style.transition = 'none'; esce.classList.remove('via'); void esce.offsetWidth; esce.style.transition = ''; }, 950);
    }, 4600);
  }
  var parola = d.querySelector('.scena-parola'), scena = d.querySelector('.scena'), base = '', inCorso = false;
  var segui = function () {
    inCorso = false;
    var y = w.scrollY;
    if (y > scena.offsetHeight) return;
    var largo = w.innerWidth >= 1024;
    palco.style.transform = 'translate3d(' + (-y * 0.35).toFixed(1) + 'px,' + (y * 0.12).toFixed(1) + 'px,0)';
    if (parola) parola.style.transform = 'translateY(-50%) translate3d(' + (y * 0.25).toFixed(1) + 'px,0,0)';
  };
  w.addEventListener('scroll', function () { if (!inCorso) { inCorso = true; requestAnimationFrame(segui); } }, { passive: true });
})();

/* Il bottone WhatsApp della home compare dopo l'apertura, così non copre i suoi bottoni. */
(function () {
  var s = document.querySelector('.scena');
  if (!s) return;
  var f = function () { document.body.classList.toggle('oltre', window.scrollY > s.offsetHeight * 0.7); };
  window.addEventListener('scroll', f, { passive: true }); f();
})();

/* Chi scorre veloce non deve trovare buchi: tutto quello già raggiunto si mostra comunque. */
(function () {
  var t = 0;
  window.addEventListener('scroll', function () {
    if (t) return;
    t = setTimeout(function () {
      t = 0;
      Array.prototype.forEach.call(document.querySelectorAll('.rivela:not(.visto),.svela:not(.visto)'), function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.95) el.classList.add('visto');
      });
    }, 160);
  }, { passive: true });
})();
