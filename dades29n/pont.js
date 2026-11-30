/* Pont 29N: porta les dades centrals (dades29n/<municipi>.json) a l'espai Election Night del simulador.
   S'injecta des de la pàgina d'accés, abans que arrenqui l'aplicació. No toca el model ni la contrasenya:
   només escriu l'entrada de la nit (input) a l'emmagatzematge local del simulador i recarrega la pàgina
   quan hi ha una versió nova. Si l'usuari edita les dades a mà al simulador, el pont es posa en pausa. */
(function () {
  'use strict';
  if (window.__pont29n) return; window.__pont29n = true;
  var me = document.currentScript, MUN = me && me.getAttribute('data-mun'), KEY = me && me.getAttribute('data-key');
  if (!MUN || !KEY) return;
  var K = 'pont29n.' + MUN, CADA = 60000, RAW = 'https://raw.githubusercontent.com/jordicrisol/thinkoclock-web/main/dades29n/';
  var mem = {}; try { mem = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { mem = {}; }
  function save() { try { localStorage.setItem(K, JSON.stringify(mem)); } catch (e) {} }
  function appState() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function fp(i) { if (!i) return ''; return JSON.stringify([i.census || 0, i.blank || 0, i.null || 0, i.scrutinized == null ? null : +i.scrutinized, (i.candidates || []).map(function (c) { return [c.name, c.family, c.votes || 0]; })]); }
  function hhmm(iso) { try { return new Date(iso).toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }); } catch (e) { return '–'; } }
  function pct(x) { return (+x || 0).toLocaleString('ca-ES', { maximumFractionDigits: 2 }) + ' %'; }
  var last = 0; ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach(function (ev) { addEventListener(ev, function () { last = Date.now(); }, true); });

  /* --- barra d'estat --- */
  var bar;
  function ensureBar() {
    if (bar || !document.body) return bar;
    bar = document.createElement('div'); bar.id = 'pont29n';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483000;max-width:calc(100vw - 24px);font:600 13px/1.35 "Source Sans 3",Arial,sans-serif;background:#111213;color:#f0eee9;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:8px 12px;box-shadow:0 4px 18px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;flex-wrap:wrap';
    document.body.appendChild(bar); return bar;
  }
  function show(html, color) {
    var b = ensureBar(); if (!b) return;
    html += '<button data-a="informe" ' + btn + ' title="Informe en PDF amb totes les pàgines, en disseny clar">Informe PDF</button>';
    if (document.body.classList.contains('present')) { b.style.display = 'none'; return; }
    b.style.display = 'flex'; b.style.borderColor = color || 'rgba(255,255,255,.25)'; b.innerHTML = html;
    var r = b.querySelector('[data-a="reprendre"]'); if (r) r.onclick = function () { mem.pausa = false; mem.fp = ''; save(); tick(true); };
    var p = b.querySelector('[data-a="pausa"]'); if (p) p.onclick = function () { mem.pausa = true; save(); render(); };
    var inf = b.querySelector('[data-a="informe"]'); if (inf) inf.onclick = function () { informe(); };
  }
  var btn = 'style="font:inherit;font-weight:700;background:#f0eee9;color:#111213;border:0;border-radius:6px;padding:3px 9px;cursor:pointer"';
  var cur = null, err = '';
  function render() {
    if (!cur) { show('<span>29N · dades centrals: ' + (err ? 'sense connexió (' + err + ')' : 'connectant…') + '</span>', err ? '#e0a100' : null); return; }
    if (!cur.versio || cur.origen === 'cap') { show('<span>29N · encara no hi ha dades centrals per a aquest municipi · es comprova cada minut</span>'); return; }
    var tag = cur.origen === 'manual' ? '<b style="background:#c9a84c;color:#111;border-radius:4px;padding:1px 6px">MANUAL</b>' : '<b style="background:#2f8f4e;color:#fff;border-radius:4px;padding:1px 6px">AUTOMÀTIC</b>';
    var base = '<span>29N · dades centrals ' + tag + ' · <b>' + pct(cur.escrutat || 0) + '</b> escrutat · actualitzat a les <b>' + hhmm(cur.actualitzat) + '</b></span>';
    if (mem.pausa) show(base + '<span style="color:#ffcf6b">· en pausa: el simulador mostra dades entrades aquí</span><button data-a="reprendre" ' + btn + '>Tornar a les dades centrals</button>', '#e0a100');
    else if (mem.pendent) show(base + '<span style="color:#9fd3ff">· versió nova: es carregarà en deixar d\'escriure</span>', '#5b9bf0');
    else show(base + (err ? '<span style="color:#ffcf6b">· última lectura fallida (' + err + ')</span>' : '') + '<button data-a="pausa" ' + btn + ' title="Deixar de seguir les dades centrals i treballar a mà en aquest simulador">Pausa</button>', cur.origen === 'manual' ? '#c9a84c' : '#2f8f4e');
  }

  /* --- informe PDF: totes les pàgines del simulador, en disseny clar, per imprimir o desar com a PDF --- */
  var printing = false;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* converteix els controls (camps, desplegables, lliscadors, botons) en text llegible per a l'informe */
  function flatten(src, dst) {
    var ca = src.querySelectorAll('canvas'), cb = dst.querySelectorAll('canvas');
    for (var k = 0; k < ca.length && k < cb.length; k++) { try { var img = document.createElement('img'); img.src = ca[k].toDataURL('image/png'); img.style.maxWidth = '100%'; cb[k].parentNode.replaceChild(img, cb[k]); } catch (e) {} }
    var a = src.querySelectorAll('input,select,textarea'), b = dst.querySelectorAll('input,select,textarea');
    for (var i = 0; i < a.length && i < b.length; i++) {
      var el = a[i], t = '';
      if (el.tagName === 'SELECT') t = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '';
      else if (el.type === 'checkbox' || el.type === 'radio') t = el.checked ? '✓' : '–';
      else if (el.type === 'file' || el.type === 'hidden') t = '';
      else t = el.value;
      var sp = document.createElement('span'); sp.className = 'pont-val' + (el.type === 'range' ? ' rng' : ''); sp.textContent = t;
      b[i].parentNode.replaceChild(sp, b[i]);
    }
    var bt = dst.querySelectorAll('button');
    for (var j = 0; j < bt.length; j++) {
      if (bt[j].getAttribute('aria-pressed') === 'true') { var c = document.createElement('span'); c.className = 'pont-chip'; c.textContent = bt[j].textContent; bt[j].parentNode.replaceChild(c, bt[j]); }
      else bt[j].parentNode.removeChild(bt[j]);
    }
    var det = dst.querySelectorAll('details'); for (var d = 0; d < det.length; d++) det[d].parentNode.removeChild(det[d]);
  }
  function informe() {
    if (printing) return; printing = true;
    var links = Array.prototype.slice.call(document.querySelectorAll('nav a[href^="#"]')).map(function (a) { return { id: a.getAttribute('href').slice(1), label: a.textContent.trim() }; });
    if (!links.length) { printing = false; alert('No trobo les pàgines del simulador.'); return; }
    var prevHash = location.hash, prevTheme = document.documentElement.dataset.theme, prevTitle = document.title;
    var brand = (document.querySelector('.brand b') || {}).textContent || document.title;
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(17,18,19,.82);color:#f0eee9;display:grid;place-items:center;font:600 18px "Source Sans 3",Arial,sans-serif';
    document.body.appendChild(ov);
    var box = document.createElement('div'); box.id = 'pont29n-print';
    var st = document.getElementById('pont29n-print-css');
    if (!st) { st = document.createElement('style'); st.id = 'pont29n-print-css'; document.head.appendChild(st); }
    st.textContent = '@media screen{#pont29n-print{display:none}}' +
      '@media print{@page{size:A4 landscape;margin:9mm 10mm}' +
      'html,body{background:#fff!important;display:block!important;height:auto!important;min-height:0!important;overflow:visible!important}' +
      'body>*:not(#pont29n-print){display:none!important}' +
      '#pont29n-print{display:block!important;width:1040px;max-width:100%;overflow:hidden}#pont29n-print svg{max-width:100%;height:auto}#pont29n-print img{max-width:100%}' +
      '#pont29n-print *{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '#pont29n-print .pont-sec{display:block!important;break-before:page;page-break-before:always}#pont29n-print .pont-sec.first{break-before:auto;page-break-before:auto}' +
      '#pont29n-print main{display:block!important;max-width:none!important;width:auto!important;padding:0!important;margin:0!important}' +
      '#pont29n-print .page{margin:0!important;padding:0!important}' +
      '#pont29n-print .s8{grid-column:span 8!important}#pont29n-print .s7{grid-column:span 7!important}#pont29n-print .s6{grid-column:span 6!important}#pont29n-print .s5{grid-column:span 5!important}#pont29n-print .s4{grid-column:span 4!important}#pont29n-print .row{gap:18px 24px!important}' +
    '#pont29n-print .hero{grid-template-columns:minmax(0,5fr) minmax(0,7fr)!important;padding-top:8px!important}#pont29n-print .hero svg{max-height:300px;width:auto}' +
    '#pont29n-print .block{margin-top:20px!important}#pont29n-print .kpis,#pont29n-print .hero{break-inside:avoid;page-break-inside:avoid}#pont29n-print p,#pont29n-print li{orphans:3;widows:3}#pont29n-print .pont-h{break-after:avoid;page-break-after:avoid}#pont29n-print .block>header+*{break-before:avoid;page-break-before:avoid}#pont29n-print svg{max-height:560px!important}#pont29n-print .smap svg{height:440px!important;max-height:440px!important;width:auto!important;max-width:100%!important;display:block;margin:0 auto}#pont29n-print .smap-tip,#pont29n-print .smap-zoom{display:none!important}#pont29n-print .smap,#pont29n-print .block:has(.smap){break-inside:avoid;page-break-inside:avoid}' +
      '#pont29n-print .block>header,#pont29n-print h1,#pont29n-print h2,#pont29n-print h3,#pont29n-print .eb{break-after:avoid;page-break-after:avoid}' +
      '#pont29n-print .scroll{overflow:hidden!important}#pont29n-print table{min-width:0!important;max-width:100%}#pont29n-print table{break-inside:auto}#pont29n-print tr,#pont29n-print svg,#pont29n-print figure,#pont29n-print .fig{break-inside:avoid;page-break-inside:avoid}' +
      '#pont29n-print [style*="sticky"],#pont29n-print .sticky,#pont29n-print aside{position:static!important;top:auto!important}' +
      '#pont29n-print input[type=file],#pont29n-print .noprint{display:none!important}' +
      '#pont29n-print .pont-val{display:inline-block;min-width:3ch;padding:1px 6px;border:1px solid #d9d5cc;border-radius:4px;font-variant-numeric:tabular-nums;text-align:right;background:#faf9f6}' +
      '#pont29n-print .pont-val.rng{border:0;background:none;padding:0;font-weight:600}' +
      '#pont29n-print .pont-chip{display:inline-block;padding:2px 8px;border:1px solid #111;border-radius:5px;font-size:12px;margin:0 6px 4px 0}' +
      '.pont-cover{border-bottom:2px solid #111;padding:0 0 12px;margin:0 0 6px;font-family:"Source Sans 3",Arial,sans-serif}.pont-cover h1{font:700 30px "Playfair Display",Georgia,serif;margin:6px 0}.pont-cover p{margin:2px 0;color:#444;font-size:13px}' +
      '.pont-h{font:700 12px "Space Grotesk",Arial,sans-serif;letter-spacing:.12em;color:#6b6862;border-bottom:1px solid #d9d5cc;padding-bottom:6px;margin:0 0 4px}}';
    var now = new Date(), hh = now.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
    var dades = cur && cur.versio && cur.origen !== 'cap' ? ('Dades del 29N: ' + (cur.origen === 'manual' ? 'entrades manualment' : 'automàtiques (Ministeri de l\'Interior)') + ' · ' + pct(cur.escrutat || 0) + ' escrutat · actualitzades a les ' + hhmm(cur.actualitzat)) : 'Sense dades del 29N: el simulador mostra la referència del 23J.';
    box.innerHTML = '<div class="pont-cover"><p style="font:700 13px Space Grotesk,Arial,sans-serif;letter-spacing:.04em;color:#111">THINK | O\'CLOCK</p><h1>' + brand + ' · Informe de la nit electoral 29N</h1><p>' + dades + '</p><p>Generat el ' + now.toLocaleDateString('ca-ES', { timeZone: 'Europe/Madrid' }) + ' a les ' + hh + ' · Model exploratori: estimacions orientatives, no prediccions.</p></div>';
    document.documentElement.dataset.theme = 'light';
    /* l'aplicació es dibuixa a l'amplada de la pàgina A4 apaïsada (1040 px) perquè els gràfics es mesurin per a l'informe */
    var root = document.getElementById('root'), prevRoot = root ? root.getAttribute('style') : null;
    if (root) { root.style.width = '1040px'; root.style.maxWidth = '1040px'; }
    var i = 0;
    (function next() {
      if (i >= links.length) return finish();
      if (i === 0 && !next.started) { next.started = true; return void setTimeout(next, 600); }
      var L = links[i]; ov.textContent = 'Preparant l\'informe… ' + (i + 1) + ' / ' + links.length + ' · ' + L.label;
      var before = document.querySelector('.page');
      if (location.hash !== '#' + L.id) location.hash = L.id;
      var t0 = Date.now();
      (function poll() {
        var pg = document.querySelector('.page');
        if ((pg && pg !== before) || Date.now() - t0 > 2500 || (pg && i === 0 && location.hash === prevHash && prevHash === '#' + L.id)) {
          wait(700).then(function () {
            pg = document.querySelector('.page');
            if (pg) {
              var sec = document.createElement('section'); sec.className = 'pont-sec' + (i === 0 ? ' first' : '');
              sec.innerHTML = '<p class="pont-h">' + L.label.replace(/^(\d\d)/, '$1 · ') + '</p>';
              var wrap = document.createElement('main'); wrap.className = (pg.parentNode && pg.parentNode.className) || 'wrap';
              var c = pg.cloneNode(true); flatten(pg, c); wrap.appendChild(c); sec.appendChild(wrap); box.appendChild(sec);
            }
            i++; next();
          });
        } else setTimeout(poll, 100);
      })();
    })();
    function finish() {
      document.body.appendChild(box);
      if (prevHash !== location.hash) location.hash = prevHash ? prevHash.slice(1) : 'overview';
      ov.textContent = 'Obrint el diàleg d\'impressió: tria «Desa com a PDF».';
      document.title = brand + ' - Informe 29N - ' + hh.replace(':', 'h');
      var done = false;
      function cleanup() { if (done) return; done = true; box.remove(); if (root) { if (prevRoot == null) root.removeAttribute('style'); else root.setAttribute('style', prevRoot); } ov.remove(); document.documentElement.dataset.theme = prevTheme || ''; document.title = prevTitle; printing = false; }
      addEventListener('afterprint', function h() { removeEventListener('afterprint', h); setTimeout(cleanup, 300); });
      setTimeout(function () { ov.remove(); window.print(); setTimeout(cleanup, 60000); }, 400);
    }
  }

  /* --- lectura del fitxer --- */
  function get(url) {
    return fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function read() {
    var a = get('/dades29n/' + MUN + '.json').catch(function () { return null; });
    var b = get(RAW + MUN + '.json').catch(function () { return null; });
    /* còpia desada pel panell global en aquest mateix navegador (mode sense token) */
    var loc = null; try { loc = (JSON.parse(localStorage.getItem('dades29n.local') || '{}') || {})[MUN] || null; } catch (e) { loc = null; }
    return Promise.all([a, b]).then(function (r) {
      var ok = r.concat([loc]).filter(function (x) { return x && typeof x.versio === 'number'; });
      if (!ok.length) throw new Error('fitxer no disponible');
      ok.sort(function (x, y) { return String(y.actualitzat || '').localeCompare(String(x.actualitzat || '')) || (y.versio - x.versio); });
      return ok[0];
    });
  }
  function toInput(d) {
    var st = d.origen === 'cap' ? 'empty' : d.estat === 'definitiu' ? 'definitive' : 'provisional';
    return {
      census: d.cens || undefined, blank: d.blancs || 0, null: d.nuls || 0, scrutinized: d.escrutat, status: st,
      updatedAt: d.actualitzat, source: d.origen === 'cap' ? '29N · reiniciat' : '29N · ' + (d.origen === 'manual' ? 'MANUAL (panell global)' : 'AUTOMÀTIC (Ministeri de l\'Interior)') + ' · v' + d.versio,
      candidates: (d.candidatures || []).map(function (c, i) { return { id: 'p29n' + d.versio + '_' + i, name: c.nom, family: c.familia, votes: Math.max(0, Math.round(+c.vots || 0)) }; })
    };
  }
  function idOf(d) { return d.versio + '|' + d.actualitzat; }
  function busy() {
    if (printing) return true;
    var a = document.activeElement;
    if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return true;
    if (document.body && document.body.classList.contains('present')) return true;
    return Date.now() - last < 15000;
  }
  function apply(d, force) {
    var s = appState();
    /* si l'usuari ha canviat les dades d'aquest simulador després de l'última aplicació, pausa */
    if (s && s.input && mem.fp && fp(s.input) !== mem.fp && (s.input.candidates || []).some(function (c) { return c.votes > 0; })) { mem.pausa = true; save(); return false; }
    if (s && s.input && mem.v === idOf(d) && fp(s.input) === mem.fp) return false;
    if (!force && busy()) { mem.pendent = true; render(); return false; }
    var input = toInput(d);
    if (!s || s.v !== 1) s = { v: 1, rev: 0, params: { families: {}, hypotheses: {} }, log: [], theme: 'auto' };
    s.rev = (s.rev || 0) + 1; s.input = input; s.present = false;
    s.log = [{ at: new Date().toISOString(), status: input.status, scrutinized: input.scrutinized, input: input, note: d.origen === 'cap' ? 'Dades centrals reiniciades (sense dades)' : 'Dades centrals ' + (d.origen === 'manual' ? 'MANUALS' : 'AUTOMÀTIQUES') + ' · ' + pct(d.escrutat || 0) + ' · v' + d.versio }].concat(s.log || []).slice(0, 40);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { return false; }
    mem.v = idOf(d); mem.fp = fp(input); mem.pendent = false; save();
    location.reload(); return true;
  }
  function tick(force) {
    read().then(function (d) {
      err = ''; cur = d;
      if (!d.versio) { render(); return; }   /* versio > 0 amb origen 'cap' = reinici: el simulador torna a la plantilla buida */
      if (force) { mem.pausa = false; mem.fp = ''; mem.v = -1; }
      if (!mem.pausa) apply(d, force);
      render();
    }).catch(function (e) { err = e.message; render(); });
  }
  function start() { render(); tick(false); setInterval(function () { tick(false); }, CADA); setInterval(function () { if (mem.pendent && !mem.pausa && cur && !busy()) apply(cur); }, 5000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
