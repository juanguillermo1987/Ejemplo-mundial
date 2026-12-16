/* Controlador: router por hash, estado de la interfaz y eventos (delegados). */
(function (root) {
  'use strict';

  const { logic, views, storage } = root.WC;
  const doc = root.document;
  const app = doc.getElementById('app');
  const matches = root.WC_MATCHES;

  let store = storage.load();
  const ui = { phase: 0, editPhase: 0, editPlayer: null, message: '' };

  const activeLeague = () => store.leagues.find((l) => l.id === store.active) || null;
  const persist = () => {
    if (!storage.save(store)) ui.message = 'No se pudo guardar en este navegador (¿modo privado o almacenamiento lleno?).';
  };

  /* ---------- Router ---------- */
  function parseRoute() {
    const hash = root.location.hash || '#/';
    const m = /^#\/match\/(\d+)$/.exec(hash);
    if (m && views.byNum[+m[1]]) return { name: 'match', n: +m[1] };
    if (hash === '#/polla') return { name: 'polla' };
    return { name: 'results' };
  }

  const TITLES = { results: 'Resultados', polla: 'Leaderboards' };

  function render(opts) {
    const moveFocus = Boolean(opts && opts.moveFocus);
    const prevFocus = doc.activeElement && doc.activeElement.dataset ? doc.activeElement.dataset.focus : null;
    const route = parseRoute();

    if (route.name === 'match') {
      app.innerHTML = views.match(route.n, activeLeague());
      const m = views.byNum[route.n];
      doc.title = root.WC.teams.name(m.team1) + ' vs ' + root.WC.teams.name(m.team2) + ' · Mundial 2026';
    } else if (route.name === 'polla') {
      const league = activeLeague();
      if (league && !league.players.some((p) => p.id === ui.editPlayer)) {
        ui.editPlayer = league.players.length ? league.players[0].id : null;
      }
      app.innerHTML = views.polla(ui, store);
      doc.title = TITLES.polla + ' · Mundial 2026';
    } else {
      app.innerHTML = views.results(ui);
      doc.title = TITLES.results + ' · Mundial 2026';
    }
    ui.message = '';

    doc.querySelectorAll('.main-nav a').forEach((a) => {
      const on = a.dataset.route === (route.name === 'match' ? 'match' : route.name);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    if (moveFocus) {
      app.focus({ preventScroll: true });
    } else if (prevFocus) {
      const el = app.querySelector('[data-focus="' + prevFocus + '"]');
      if (el) el.focus({ preventScroll: true });
    }
  }

  /* ---------- Acciones ---------- */
  const actions = {
    click: {
      phase(el) { ui.phase = +el.dataset.index; render(); },
      'edit-phase'(el) { ui.editPhase = +el.dataset.index; render(); },
      'del-player'(el) {
        const l = activeLeague();
        l.players = l.players.filter((p) => p.id !== el.dataset.id);
        delete l.preds[el.dataset.id];
        persist(); render();
      },
      'random-fill'() {
        const pr = (activeLeague().preds[ui.editPlayer] = {});
        matches.forEach((m) => { pr[m.num] = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 3)]; });
        persist(); render();
      },
      'del-league'() {
        if (!root.confirm('¿Eliminar esta liga? Esta acción no se puede deshacer.')) return;
        store.leagues = store.leagues.filter((l) => l.id !== store.active);
        store.active = store.leagues.length ? store.leagues[0].id : null;
        persist(); render();
      },
      'copy-code'(el) {
        const box = doc.getElementById('export-code');
        box.select();
        const done = () => { el.textContent = '¡Copiado!'; };
        if (root.navigator.clipboard) root.navigator.clipboard.writeText(box.value).then(done, () => doc.execCommand('copy'));
        else { doc.execCommand('copy'); done(); }
      }
    },
    change: {
      'select-league'(el) { store.active = el.value || null; persist(); render(); },
      'select-player'(el) { ui.editPlayer = el.value; render(); },
      'set-pred'(el) {
        const l = activeLeague();
        const num = el.dataset.num, side = +el.dataset.side;
        const v = parseInt(el.value, 10);
        const pr = (l.preds[ui.editPlayer] = l.preds[ui.editPlayer] || {});
        const cur = pr[num] || [null, null];
        cur[side] = Number.isNaN(v) ? null : Math.min(99, Math.max(0, v));
        if (cur[0] === null && cur[1] === null) delete pr[num]; else pr[num] = cur;
        persist();
        // Actualiza solo lo necesario para no robar el foco al campo siguiente.
        const badge = app.querySelector('[data-pts="' + num + '"]');
        if (badge) {
          const x = logic.points(pr[num], views.byNum[num]);
          badge.textContent = views.ptsBadge(x);
          badge.className = 'pred__pts pts-' + (x === null ? 0 : x);
        }
        const boardEl = doc.getElementById('board');
        if (boardEl) boardEl.innerHTML = views.boardTable(l);
      }
    },
    submit: {
      'new-league'(form) {
        const name = storage.cleanName(form.elements[0].value);
        if (!name) return;
        const l = { id: storage.newId(), name, players: [], preds: {} };
        store.leagues.push(l); store.active = l.id;
        persist(); render();
      },
      'add-player'(form) {
        const name = storage.cleanName(form.elements[0].value);
        if (!name) return;
        const p = { id: storage.newId(), name };
        activeLeague().players.push(p); ui.editPlayer = p.id;
        persist(); render();
      },
      'import-league'(form) {
        const league = storage.decodeLeague(form.elements[0].value);
        if (!league) { ui.message = 'Código inválido. Pégalo completo, tal como se exportó.'; render(); return; }
        store.leagues.push(league); store.active = league.id;
        persist(); render();
      }
    }
  };

  function delegate(type) {
    doc.addEventListener(type, (e) => {
      const el = e.target.closest && e.target.closest('[data-action]');
      const fn = el && actions[type][el.dataset.action];
      if (!fn) return;
      if (type === 'submit') e.preventDefault();
      fn(el);
    });
  }
  ['click', 'change', 'submit'].forEach(delegate);

  /* ---------- Atajos de teclado (solo en el detalle de partido) ---------- */
  doc.addEventListener('keydown', (e) => {
    const route = parseRoute();
    if (route.name !== 'match' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(doc.activeElement && doc.activeElement.tagName)) return;
    const n = route.n;
    if (e.key === 'ArrowLeft') root.location.hash = '#/match/' + (n > 1 ? n - 1 : views.LAST);
    else if (e.key === 'ArrowRight') root.location.hash = '#/match/' + (n < views.LAST ? n + 1 : 1);
    else if (e.key === 'Escape') root.location.hash = '#/';
    else return;
    e.preventDefault();
  });

  /* Banderas que no cargan (sin red): se ocultan en vez de mostrar un icono roto. */
  doc.addEventListener('error', (e) => {
    if (e.target.classList && e.target.classList.contains('flag')) e.target.classList.add('flag--broken');
  }, true);

  root.addEventListener('hashchange', () => { render({ moveFocus: true }); root.scrollTo(0, 0); });
  render();
})(self);
