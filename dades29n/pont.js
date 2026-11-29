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
    if (document.body.classList.contains('present')) { b.style.display = 'none'; return; }
    b.style.display = 'flex'; b.style.borderColor = color || 'rgba(255,255,255,.25)'; b.innerHTML = html;
    var r = b.querySelector('[data-a="reprendre"]'); if (r) r.onclick = function () { mem.pausa = false; mem.fp = ''; save(); tick(true); };
    var p = b.querySelector('[data-a="pausa"]'); if (p) p.onclick = function () { mem.pausa = true; save(); render(); };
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
