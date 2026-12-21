/* Versione statica (GitHub Pages): filtri nel browser, carrello sul telefono, richieste via WhatsApp.
   Nessun dato viene salvato o spedito da questa pagina: il messaggio parte solo se la persona lo invia. */
(function () {
  var d = document, w = window, S = w.SIBI, B = S.base;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var tutti = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var euro = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'; };
  var q = new URLSearchParams(location.search);
  var el = function (tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  var json = function (nome) { return fetch(B + 'dati/' + nome + '.json').then(function (r) { if (!r.ok) throw Error(r.status); return r.json(); }); };

  /* ---------- carrello ---------- */
  var leggi = function () { try { var c = JSON.parse(localStorage.getItem('sibi-carrello')) || {}; return typeof c === 'object' ? c : {}; } catch (e) { return {}; } };
  var scrivi = function (c) { try { localStorage.setItem('sibi-carrello', JSON.stringify(c)); } catch (e) {} conta(); };
  var conta = function () {
    var c = leggi(), n = Object.keys(c).reduce(function (t, k) { return t + c[k]; }, 0), a = $('.icona-carrello');
    if (!a) return;
    var b = $('.conta', a);
    if (n && !b) { b = el('span', 'conta'); a.appendChild(b); }
    if (b) { if (n) b.textContent = n; else b.remove(); }
    a.setAttribute('aria-label', 'Carrello, ' + n + (n === 1 ? ' pezzo' : ' pezzi'));
  };
  conta();
  w.addEventListener('pageshow', conta);

  var aggiungi = $('form[data-aggiungi]');
  if (aggiungi) aggiungi.addEventListener('submit', function (e) {
    e.preventDefault();
    var c = leggi(), i = $('[name=qta]', aggiungi), max = Number(i.max) || 1, id = $('[name=id]', aggiungi).value;
    c[id] = Math.min(max, (c[id] || 0) + Math.max(1, Number(i.value) || 1));
    scrivi(c); location.href = B + 'carrello/';
  });

  /* ---------- WhatsApp ---------- */
  var manda = function (righe) {
    var url = 'https://wa.me/' + S.wa + '?text=' + encodeURIComponent(righe.filter(Boolean).join('\n'));
    var f = w.open(url, '_blank'); if (f) f.opener = null; else location.href = url;
  };
  var val = function (f, n) { var c = f.elements[n]; return c ? (c.type === 'checkbox' ? c.checked : c.value.trim()) : ''; };
  var controlla = function (f) {
    tutti('.errore', f).forEach(function (x) { x.remove(); });
    var primo = null;
    var err = function (n, t) {
      var c = f.elements[n], p = el('p', 'errore', t); p.setAttribute('role', 'alert');
      c.setAttribute('aria-invalid', 'true'); c.closest('.campo').appendChild(p); if (!primo) primo = c;
    };
    tutti('[aria-invalid]', f).forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (!val(f, 'nome')) err('nome', 'Scrivi il tuo nome.');
    if (f.elements.telefono && val(f, 'telefono').replace(/\D/g, '').length < 8) err('telefono', 'Scrivi un numero di telefono valido.');
    var oggi = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (f.elements.mezzo && !val(f, 'mezzo')) err('mezzo', 'Scrivi che moto hai.');
    if (f.elements.giorno && val(f, 'giorno') && val(f, 'giorno') < oggi) err('giorno', 'Scegli un giorno da oggi in poi.');
    if (f.elements.dal && val(f, 'dal') < oggi) err('dal', 'Scegli un giorno da oggi in poi.');
    if (f.elements.al && (!val(f, 'al') || val(f, 'al') < val(f, 'dal'))) err('al', 'Scegli il giorno di fine noleggio.');
    if (val(f, 'consegna') === 'spedizione' && val(f, 'indirizzo').length < 8) err('indirizzo', 'Per la spedizione serve l\'indirizzo completo.');
    if (primo) primo.focus();
    return !primo;
  };

  /* ---------- moduli moto: preventivo e acconto ---------- */
  var modulo = $('form[data-richiesta]');
  if (modulo) {
    var tipo = modulo.getAttribute('data-richiesta'), scelta = null, id = q.get('moto');
    var pronto = id ? json('moto').then(function (m) {
      scelta = m[id] || null;
      var box = $('#mezzo');
      if (scelta) {
        box.className = 'riepilogo';
        box.appendChild(el('p', 'nota', 'Mezzo scelto'));
        var a = el('a', '', scelta.t); a.href = B + 'moto/' + id + '/';
        var p = el('p'), s = el('strong'); s.appendChild(a); p.appendChild(s); box.appendChild(p);
        box.appendChild(el('p', '', [scelta.a, scelta.k, euro(scelta.p)].filter(Boolean).join(' · ')));
      }
    }).catch(function () {}) : Promise.resolve();
    pronto.then(function () { if (tipo === 'acconto' && !scelta) { modulo.hidden = true; $('#senza-mezzo').hidden = false; } });
    modulo.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!controlla(modulo)) return;
      var data = function (n) { return val(modulo, n).split('-').reverse().join('/'); };
      if (tipo === 'officina' || tipo === 'noleggio') return manda([
        'Buongiorno, sono ' + val(modulo, 'nome') + '.',
        tipo === 'noleggio' ? 'Vorrei noleggiare: ' + val(modulo, 'cosa') + ', dal ' + data('dal') + ' al ' + data('al')
          : 'Vorrei prenotare in officina: ' + val(modulo, 'lavoro'),
        tipo === 'officina' && 'Mezzo: ' + val(modulo, 'mezzo'),
        tipo === 'officina' && val(modulo, 'giorno') && 'Giorno preferito: ' + data('giorno'),
        val(modulo, 'messaggio'),
        'Il mio numero: ' + val(modulo, 'telefono')
      ]);
      var mezzo = scelta ? scelta.t + (scelta.a ? ' ' + scelta.a : '') + ', ' + euro(scelta.p) : '';
      manda([
        'Buongiorno, sono ' + val(modulo, 'nome') + '.',
        tipo === 'acconto' ? 'Vorrei bloccare con un acconto questo mezzo: ' + mezzo
          : mezzo ? 'Vorrei un preventivo per: ' + mezzo : 'Vorrei un preventivo.',
        scelta ? scelta.u : '',
        val(modulo, 'permuta') && 'In permuta ho: ' + val(modulo, 'permuta'),
        val(modulo, 'finanziamento') && 'Mi interessa un finanziamento.',
        val(modulo, 'messaggio'),
        'Il mio numero: ' + val(modulo, 'telefono')
      ]);
    });
  }

  /* ---------- pagina carrello ---------- */
  var ordine = $('#ordine');
  if (ordine) json('accessori').then(function (A) {
    var f = $('form', ordine), lista = $('#righe');
    var disegna = function () {
      var c = leggi(), tot = 0;
      Object.keys(c).forEach(function (k) { if (!A[k] || c[k] < 1) delete c[k]; else c[k] = Math.min(c[k], A[k].g); });
      scrivi(c); lista.textContent = '';
      Object.keys(c).forEach(function (k) {
        var r = A[k], riga = el('div', 'riga'), t = el('div', 'riga-testo'), a = el('a', '', r.t), im = el('img');
        im.src = r.f; im.alt = ''; a.href = B + 'accessori/' + k + '/'; t.appendChild(a);
        var z = el('div', 'riga-qta'), x = el('button', 'riga-togli', 'Togli'); x.type = 'button';
        x.setAttribute('aria-label', 'Togli ' + r.t);
        x.addEventListener('click', function () { var n = leggi(); delete n[k]; scrivi(n); disegna(); });
        if (r.g > 1) {
          var i = el('input'); i.type = 'number'; i.min = 1; i.max = r.g; i.value = c[k]; i.setAttribute('aria-label', 'Quantità ' + r.t);
          i.addEventListener('change', function () { var n = leggi(); n[k] = Math.max(1, Math.min(r.g, Number(i.value) || 1)); scrivi(n); disegna(); });
          z.appendChild(i);
        }
        z.appendChild(x);
        [im, t, z, el('div', 'riga-prezzo', euro(r.p * c[k]))].forEach(function (n) { riga.appendChild(n); });
        lista.appendChild(riga); tot += r.p * c[k];
      });
      var vuoto = !Object.keys(c).length;
      ordine.hidden = vuoto; $('#vuoto').hidden = !vuoto; $('#totale').textContent = euro(tot);
    };
    disegna();
    var via = $('#via'), sped = function () { via.hidden = val(f, 'consegna') !== 'spedizione'; };
    f.addEventListener('change', sped); sped();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!controlla(f)) return;
      var c = leggi(), tot = 0;
      var voci = Object.keys(c).map(function (k) { tot += A[k].p * c[k]; return '- ' + c[k] + ' x ' + A[k].t + ', ' + euro(A[k].p * c[k]) + '\n  ' + A[k].u; });
      manda(['Buongiorno, sono ' + val(f, 'nome') + '. Vorrei ordinare:'].concat(voci, [
        'Totale accessori: ' + euro(tot),
        val(f, 'consegna') === 'spedizione' ? 'Spedizione a: ' + val(f, 'indirizzo') : 'Ritiro in sede.',
        val(f, 'note'), 'Il mio numero: ' + val(f, 'telefono')]));
    });
  }).catch(function () { $('#vuoto').hidden = false; });

  /* ---------- filtri dei cataloghi ---------- */
  var form = $('form.filtri'), griglia = $('.griglia');
  if (form && griglia) {
    var carte = tutti('.card', griglia), nota = $('.conteggio'), nulla = $('#nulla');
    var norma = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ''); };
    carte.forEach(function (c) { c._t = norma($('h3', c).textContent + ' ' + (c.dataset.marca || '')); });
    ['q', 'marca', 'tipo', 'max', 'ordine', 'categoria'].forEach(function (n) { if (q.get(n) && form.elements[n]) form.elements[n].value = q.get(n); });
    var linguette = $('.schede'), campo = linguette ? linguette.dataset.campo : 'categoria';
    var applica = function (salva) {
      var v = function (n) { return form.elements[n] ? form.elements[n].value : ''; };
      var parole = v('q').trim().split(/\s+/).map(norma).filter(Boolean), max = Number(v('max')), n = 0, o = v('ordine');
      carte.forEach(function (c) {
        var x = c.dataset;
        var ok = (!v('marca') || x.marca === v('marca')) && (!v('tipo') || x.tipo === v('tipo')) && (!v('categoria') || x.categoria === v('categoria'))
          && (!max || Number(x.prezzo) <= max) && parole.every(function (p) { return c._t.indexOf(p) >= 0; });
        c.hidden = !ok; if (ok) n++;
      });
      var chiave = { prezzo: ['prezzo', 1], prezzo_desc: ['prezzo', -1], anno: ['anno', -1] }[o] || ['nuovo', -1];
      carte.sort(function (a, b) { return chiave[1] * (a.dataset[chiave[0]] - b.dataset[chiave[0]]) || b.dataset.nuovo - a.dataset.nuovo; })
        .forEach(function (c) { griglia.appendChild(c); });
      nota.textContent = n === 1 ? '1 risultato' : n + ' risultati';
      nulla.hidden = n > 0;
      var sola = v(campo) && !v('q') && !v('marca') && !max;
      $('p', nulla).textContent = sola ? 'Per la sezione ' + v(campo) + ' scrivici cosa cerchi: ti diciamo disponibilità e prezzo.'
        : 'Nessun risultato con questi filtri. Scrivici: ti diciamo disponibilità e prezzo.';
      $('#chiedi').href = 'https://wa.me/' + S.wa + '?text=' + encodeURIComponent('Buongiorno, cerco: ' + (v('q') || v(campo) || 'un mezzo') + (campo === 'categoria' ? '. La mia moto è: ' : '.'));
      tutti('.schede a').forEach(function (a) {
        if ((new URL(a.href).searchParams.get(campo) || '') === v(campo)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      if (salva) {
        var u = new URLSearchParams();
        ['q', 'marca', 'tipo', 'max', 'ordine', 'categoria'].forEach(function (k) { if (v(k) && !(k === 'ordine' && v(k) === 'nuovi')) u.set(k, v(k)); });
        history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : ''));
      }
    };
    form.addEventListener('input', function () { applica(true); });
    form.addEventListener('submit', function (e) { e.preventDefault(); applica(true); if (d.activeElement) d.activeElement.blur(); nota.scrollIntoView({ block: 'center' }); });
    tutti('.schede a').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); form.elements[campo].value = new URL(a.href).searchParams.get(campo) || ''; applica(true); });
    });
    $('#azzera').addEventListener('click', function (e) {
      e.preventDefault(); tutti('input,select', form).forEach(function (c) { c.value = c.name === 'ordine' ? 'nuovi' : ''; }); applica(true);
    });
    applica(false);
    var attiva = $('.schede a[aria-current]'); if (attiva) linguette.scrollLeft = attiva.offsetLeft - 20;
  }
})();
