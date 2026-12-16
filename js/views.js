/* Vistas: cada función devuelve HTML (todo texto dinámico escapado con esc). */
(function (root) {
  'use strict';

  const { logic, teams, dom, bracket } = root.WC;
  const { esc, flag, minute, when, userTimeZone, zoneLabel } = dom;
  const matches = root.WC_MATCHES;
  const byNum = {};
  matches.forEach((m) => { byNum[m.num] = m; });
  const LAST = matches.length;

  const pressed = (on) => (on ? 'true' : 'false');
  const ptsBadge = (x) => (x === null ? '' : '+' + x);

  /* ---------- Vista 1: resultados ---------- */
  function matchCard(m) {
    const win = logic.winner(m), s = m.score, sc = logic.finalScore(m);
    const extra = s.p ? ' · pen ' + s.p[0] + '-' + s.p[1] : s.et ? ' · prórroga' : '';
    const row = (t, i) =>
      '<div class="match-card__row' + (win === t ? ' match-card__row--win' : '') + '">' +
      flag(t) + '<span>' + esc(teams.name(t)) + '</span><b>' + sc[i] + '</b></div>';
    return '<li><a class="match-card" href="#/match/' + m.num + '">' +
      '<div class="match-card__meta">#' + m.num + ' · ' + esc(logic.roundName(m)) + ' · ' + esc(when(m)) + esc(extra) + '</div>' +
      row(m.team1, 0) + row(m.team2, 1) +
      '<div class="match-card__meta no-margin mt">📍 ' + esc(m.ground) + '</div></a></li>';
  }

  function groupTable(group) {
    const rows = logic.standings(matches, group).map((t, i) => {
      const dg = t.gf - t.gc;
      return '<tr' + (i < 2 ? ' class="row--qualified"' : '') + '><td>' + flag(t.team) + ' ' + esc(teams.name(t.team)) +
        '</td><td>' + t.pj + '</td><td>' + (dg > 0 ? '+' : '') + dg + '</td><td>' + t.pts + '</td></tr>';
    }).join('');
    const title = group.replace('Group', 'Grupo');
    return '<div class="card"><h3>' + esc(title) + '</h3><table><caption class="sr-only">Posiciones del ' + esc(title) + '</caption>' +
      '<thead><tr><th scope="col">Equipo</th><th scope="col">PJ</th><th scope="col">DG</th><th scope="col">Pts</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  function phaseChips(action, selected) {
    return '<div class="chips" role="group" aria-label="Fase del torneo">' + logic.PHASES.map((p, i) =>
      '<button type="button" class="chip" data-action="' + action + '" data-index="' + i + '" data-focus="' + action + i +
      '" aria-pressed="' + pressed(i === selected) + '">' + esc(p.label) + '</button>').join('') + '</div>';
  }

  function results(ui) {
    const { svg, champion } = bracket.render(matches);
    let groups = '';
    if (ui.phase === 0) {
      const names = Array.from(new Set(matches.filter((m) => m.group).map((m) => m.group))).sort();
      groups = '<div class="groups">' + names.map(groupTable).join('') + '</div>';
    }
    return '<h1 class="sr-only">Resultados del Mundial 2026</h1>' +
      '<section class="card card--rail bracket-card" aria-labelledby="bracket-title">' +
      '<p class="eyebrow">Fase eliminatoria</p><h2 id="bracket-title">World Cup <span class="accent">2026</span></h2>' +
      '<p class="muted">Toca una bandera para ver el partido</p>' + svg +
      '<p class="champion"><span class="eyebrow no-margin">🏆 Campeón</span>' + flag(champion, 'lg') +
      '<span class="accent">' + esc(teams.name(champion)) + '</span></p></section>' +
      '<section aria-labelledby="matches-title"><h2 id="matches-title">Todos los <span class="accent">partidos</span></h2>' +
      '<p class="muted">Horarios en tu zona: ' + esc(zoneLabel(userTimeZone())) + '</p>' + phaseChips('phase', ui.phase) + groups +
      '<ul class="match-list">' + matches.filter(logic.PHASES[ui.phase].test).map(matchCard).join('') + '</ul></section>';
  }

  /* ---------- Vista 2: detalle ---------- */
  function goalList(goals, side) {
    if (!goals.length) return '<ul class="goals__col goals__col--' + side + '"><li class="muted">—</li></ul>';
    return '<ul class="goals__col goals__col--' + side + '">' + goals.map((g) => {
      const label = esc(g.name) + (g.penalty ? ' (p)' : '') + (g.owngoal ? ' (a.g.)' : '');
      const min = '<span class="minute">' + esc(minute(g)) + '</span>';
      return '<li>' + (side === 'home' ? label + ' ' + min : min + ' ' + label) + '</li>';
    }).join('') + '</ul>';
  }

  function match(n, league) {
    const m = byNum[n];
    const s = m.score, win = logic.winner(m), sc = logic.finalScore(m);
    const t1 = teams.name(m.team1), t2 = teams.name(m.team2);
    const notes = [];
    if (s.ht) notes.push('Descanso: ' + s.ht[0] + '-' + s.ht[1]);
    if (s.et) notes.push("Tras 90': " + s.ft[0] + '-' + s.ft[1] + ' · prórroga: ' + s.et[0] + '-' + s.et[1]);
    if (s.p) notes.push('Penales: ' + s.p[0] + '-' + s.p[1]);

    let preds;
    if (league) {
      preds = '<section class="card" aria-labelledby="preds-title"><h2 id="preds-title">Predicciones · ' + esc(league.name) + '</h2>' +
        (league.players.length ? league.players.map((p) => {
          const pr = (league.preds[p.id] || {})[m.num];
          const x = logic.points(pr, m);
          return '<div class="pred"><span class="pred__teams">' + esc(p.name) + '</span><span>' +
            (logic.isValidPred(pr) ? pr[0] + ' - ' + pr[1] : '<span class="muted">sin apuesta</span>') +
            '</span><span class="pred__pts pts-' + (x === null ? 0 : x) + '">' + ptsBadge(x) + '</span></div>';
        }).join('') : '<p class="muted no-margin">La liga no tiene jugadores.</p>') + '</section>';
    } else {
      preds = '<p class="card muted">Crea una liga en <a href="#/polla">Leaderboards</a> para apostar con tus amigos.</p>';
    }

    const prev = n > 1 ? n - 1 : LAST, next = n < LAST ? n + 1 : 1;
    return '<h1 class="sr-only">' + esc(t1 + ' ' + sc[0] + '-' + sc[1] + ' ' + t2) + '</h1>' +
      '<section class="card card--rail hero" aria-label="Resultado">' +
      '<p class="muted">#' + m.num + ' · ' + esc(logic.roundName(m)) + '</p>' +
      '<p class="muted"><strong>Tu hora:</strong> ' + esc(when(m)) + ' · ' + esc(zoneLabel(userTimeZone())) + ' · Hora de la sede: ' + esc(m.time) + '</p>' +
      '<div class="hero__teams"><div class="hero__team">' + flag(m.team1, 'xl') + esc(t1) + '</div>' +
      '<div class="hero__score" aria-hidden="true">' + sc[0] + ' - ' + sc[1] + '</div>' +
      '<div class="hero__team">' + flag(m.team2, 'xl') + esc(t2) + '</div></div>' +
      '<p class="mt"><strong>' + (win ? 'Ganador: ' + esc(teams.name(win)) : 'Empate') + '</strong></p>' +
      '<p class="muted">' + esc(notes.join(' · ')) + '</p><p class="no-margin">📍 ' + esc(m.ground) + '</p></section>' +
      '<section class="card" aria-labelledby="goals-title"><h2 id="goals-title">Goles</h2>' +
      '<div class="goals">' + goalList(m.goals1 || [], 'home') + goalList(m.goals2 || [], 'away') + '</div>' +
      ((m.goals1 || []).length + (m.goals2 || []).length === 0 ? '<p class="muted center no-margin">Sin goles</p>' : '') + '</section>' +
      preds +
      '<nav class="match-nav" aria-label="Navegación entre partidos">' +
      '<a href="#/match/' + prev + '" rel="prev" title="Flecha izquierda">← Anterior</a>' +
      '<a href="#/" title="Esc">Ver todos</a>' +
      '<a href="#/match/' + next + '" rel="next" title="Flecha derecha">Siguiente →</a></nav>';
  }

  /* ---------- Vista 3: leaderboards ---------- */
  function boardTable(league) {
    const rows = logic.board(league, matches);
    if (!rows.length) return '<p class="muted">Aún no hay jugadores.</p>';
    const medal = (p, i) => '<span class="rank-node' + (p.pts > 0 && i < 3 ? ' rank-node--' + (i + 1) : '') + '">' + (i + 1) + '</span>';
    return '<table><caption class="sr-only">Tabla de posiciones de ' + esc(league.name) + '</caption>' +
      '<thead><tr><th scope="col">#</th><th scope="col">Jugador</th><th scope="col">Exactos (3)</th><th scope="col">Ganador (1)</th><th scope="col">Pts</th></tr></thead><tbody>' +
      rows.map((p, i) => '<tr><td>' + medal(p, i) + '</td><td>' + esc(p.name) + '</td><td>' + p.exact +
        '</td><td>' + p.win + '</td><td class="points">' + p.pts + '</td></tr>').join('') + '</tbody></table>';
  }

  function predRow(m, pred) {
    const x = logic.points(pred, m), real = logic.regularScore(m);
    const input = (side) => '<input class="field field--score" type="number" min="0" max="99" inputmode="numeric" data-action="set-pred" data-num="' +
      m.num + '" data-side="' + side + '" aria-label="Goles de ' + esc(teams.name(side === 0 ? m.team1 : m.team2)) + '" value="' +
      (pred && logic.isScore(pred[side]) ? pred[side] : '') + '">';
    return '<div class="pred"><span class="pred__teams">' + flag(m.team1) + ' ' + esc(teams.name(m.team1)) +
      ' <span class="muted">vs</span> ' + flag(m.team2) + ' ' + esc(teams.name(m.team2)) +
      '<br><a class="muted" href="#/match/' + m.num + '">#' + m.num + ' · real ' + real[0] + '-' + real[1] + '</a></span>' +
      input(0) + input(1) + '<span class="pred__pts pts-' + (x === null ? 0 : x) + '" data-pts="' + m.num + '">' + ptsBadge(x) + '</span></div>';
  }

  function importCard() {
    return '<form class="card" data-action="import-league"><h2>Importar liga</h2>' +
      '<label for="import-code" class="sr-only">Código de la liga</label>' +
      '<textarea id="import-code" class="field" placeholder="Pega aquí el código de una liga" required></textarea>' +
      '<div class="mt"><button class="btn" type="submit">Importar</button></div></form>';
  }

  function polla(ui, store) {
    const league = store.leagues.find((l) => l.id === store.active) || null;
    let h = '<p class="eyebrow">Polla del Mundial</p><h1>Leader<span class="accent">boards</span></h1>' +
      (ui.message ? '<p class="form-message" role="alert">' + esc(ui.message) + '</p>' : '') +
      '<section class="card" aria-label="Ligas"><div class="flex">' +
      '<label for="league-select" class="sr-only">Liga activa</label>' +
      '<select id="league-select" class="field" data-action="select-league"><option value="">— Elige una liga —</option>' +
      store.leagues.map((l) => '<option value="' + esc(l.id) + '"' + (l.id === store.active ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('') + '</select>' +
      '<form class="flex" data-action="new-league"><label for="new-league" class="sr-only">Nombre de la nueva liga</label>' +
      '<input id="new-league" class="field" maxlength="40" placeholder="Nombre de nueva liga" required autocomplete="off">' +
      '<button class="btn" type="submit">Crear liga</button></form></div>' +
      '<p class="muted mt no-margin">Puntos: <b>1</b> por acertar el ganador (o empate), <b>3</b> por el marcador exacto (no se suman). ' +
      'Se compara con el marcador a los 90 minutos.</p></section>';

    if (!league) return h + '<p class="card muted">Crea o selecciona una liga para empezar.</p>' + importCard();

    h += '<section class="card" aria-labelledby="board-title"><h2 id="board-title">🏅 ' + esc(league.name) + '</h2>' +
      '<div id="board">' + boardTable(league) + '</div></section>' +
      '<section class="card" aria-labelledby="players-title"><h2 id="players-title">Jugadores</h2><div class="flex">' +
      league.players.map((p) => '<span class="chip chip--tag">' + esc(p.name) +
        '<button type="button" class="chip__remove" data-action="del-player" data-id="' + esc(p.id) + '" aria-label="Quitar a ' + esc(p.name) + '">✕</button></span>').join('') +
      '<form class="flex" data-action="add-player"><label for="new-player" class="sr-only">Nombre del amigo</label>' +
      '<input id="new-player" class="field" maxlength="40" placeholder="Nombre del amigo" required autocomplete="off">' +
      '<button class="btn" type="submit">Añadir</button></form></div></section>';

    if (league.players.length) {
      const preds = league.preds[ui.editPlayer] || {};
      h += '<section class="card" aria-labelledby="bets-title"><h2 id="bets-title">Apuestas</h2><div class="flex">' +
        '<label for="player-select" class="sr-only">Jugador</label>' +
        '<select id="player-select" class="field" data-action="select-player">' +
        league.players.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === ui.editPlayer ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' +
        '<button type="button" class="btn btn--ghost" data-action="random-fill">🎲 Rellenar al azar (demo)</button></div>' +
        phaseChips('edit-phase', ui.editPhase) +
        matches.filter(logic.PHASES[ui.editPhase].test).map((m) => predRow(m, preds[m.num])).join('') + '</section>';
    }

    h += '<section class="card" aria-labelledby="share-title"><h2 id="share-title">Compartir / respaldo</h2>' +
      '<p class="muted">Tus datos viven en este navegador. Copia el código para pasárselo a un amigo o guardarlo.</p>' +
      '<label for="export-code" class="sr-only">Código de la liga</label>' +
      '<textarea id="export-code" class="field" readonly>' + esc(root.WC.storage.encodeLeague(league)) + '</textarea>' +
      '<div class="flex mt"><button type="button" class="btn btn--ghost" data-action="copy-code">Copiar código</button>' +
      '<button type="button" class="btn btn--danger" data-action="del-league">Eliminar liga</button></div></section>' + importCard();
    return h;
  }

  root.WC.views = { results, match, polla, boardTable, ptsBadge, byNum, LAST };
})(self);
