/* Lógica pura del torneo y de la polla. Sin DOM: se puede probar con Node. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.WC = root.WC || {}; root.WC.logic = api; }
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  const PHASES = [
    { label: 'Grupos', test: (m) => Boolean(m.group) },
    { label: 'Dieciseisavos', test: (m) => m.round === 'Round of 32' },
    { label: 'Octavos', test: (m) => m.round === 'Round of 16' },
    { label: 'Cuartos', test: (m) => m.round === 'Quarter-final' },
    { label: 'Semifinales', test: (m) => m.round === 'Semi-final' },
    { label: '3er puesto y Final', test: (m) => m.round === 'Match for third place' || m.round === 'Final' }
  ];

  const ROUND_ES = {
    'Round of 32': 'Dieciseisavos', 'Round of 16': 'Octavos', 'Quarter-final': 'Cuartos',
    'Semi-final': 'Semifinal', 'Match for third place': 'Tercer puesto', 'Final': 'Final'
  };

  const roundName = (m) => (m.group ? m.group.replace('Group', 'Grupo') : ROUND_ES[m.round]);

  /**
   * Instante real del saque inicial. Los datos traen fecha y hora local de la sede
   * ("2026-06-11" + "13:00 UTC-6"); se convierte a un Date absoluto. null si no se entiende.
   */
  function kickoff(m) {
    const t = /^(\d{1,2}):(\d{2})\s+UTC([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(m.time || '');
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(m.date || '');
    if (!t || !d) return null;
    const offsetMin = (t[3] === '-' ? -1 : 1) * (Number(t[4]) * 60 + Number(t[5] || 0));
    const utc = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]) - offsetMin * 60000;
    return new Date(utc);
  }

  /** Marcador a los 90 minutos (el que se usa para la polla). */
  const regularScore = (m) => (m.score && m.score.ft) || null;

  /** Marcador final del partido, incluyendo la prórroga si la hubo. */
  const finalScore = (m) => m.score.et || m.score.ft;

  /** Equipo ganador (considera prórroga y penales). null si terminó empatado. */
  function winner(m) {
    const s = m.score;
    const r = s && (s.p || s.et || s.ft);
    if (!r) return null;
    if (r[0] > r[1]) return m.team1;
    if (r[1] > r[0]) return m.team2;
    return null;
  }

  const isScore = (n) => Number.isInteger(n) && n >= 0;
  const isValidPred = (p) => Array.isArray(p) && p.length === 2 && isScore(p[0]) && isScore(p[1]);

  /**
   * Puntos de una apuesta: 3 por marcador exacto, 1 por acertar ganador/empate,
   * 0 si falla. null si no hay apuesta válida o el partido no tiene resultado.
   */
  function points(pred, m) {
    const real = regularScore(m);
    if (!isValidPred(pred) || !real) return null;
    if (pred[0] === real[0] && pred[1] === real[1]) return 3;
    return Math.sign(pred[0] - pred[1]) === Math.sign(real[0] - real[1]) ? 1 : 0;
  }

  /** Tabla de posiciones de un grupo. */
  function standings(matches, group) {
    const table = {};
    const row = (n) => (table[n] = table[n] || { team: n, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 });
    matches.filter((m) => m.group === group).forEach((m) => {
      const [a, b] = regularScore(m);
      const A = row(m.team1), B = row(m.team2);
      A.pj++; B.pj++; A.gf += a; A.gc += b; B.gf += b; B.gc += a;
      if (a > b) { A.g++; B.p++; A.pts += 3; }
      else if (b > a) { B.g++; A.p++; B.pts += 3; }
      else { A.e++; B.e++; A.pts++; B.pts++; }
    });
    return Object.values(table).sort(
      (x, y) => y.pts - x.pts || (y.gf - y.gc) - (x.gf - x.gc) || y.gf - x.gf
    );
  }

  /** Leaderboard de una liga, ordenado por puntos, luego exactos, luego nombre. */
  function board(league, matches) {
    return league.players.map((p) => {
      let pts = 0, exact = 0, win = 0;
      matches.forEach((m) => {
        const x = points((league.preds[p.id] || {})[m.num], m);
        if (x === 3) { pts += 3; exact++; }
        else if (x === 1) { pts += 1; win++; }
      });
      return { id: p.id, name: p.name, pts, exact, win };
    }).sort((a, b) => b.pts - a.pts || b.exact - a.exact || a.name.localeCompare(b.name));
  }

  return { PHASES, roundName, kickoff, regularScore, finalScore, winner, isScore, isValidPred, points, standings, board };
});
