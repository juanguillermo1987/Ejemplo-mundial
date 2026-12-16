/* Bracket radial en SVG. Cada bandera es un enlace al detalle del partido. */
(function (root) {
  'use strict';

  const { logic, teams, dom } = root.WC;
  const CX = 450, CY = 450, LEAF_R = 392, LEAF_SIZE = 24, SLOTS = 32;
  const DEPTH = { 'Final': 0, 'Semi-final': 1, 'Quarter-final': 2, 'Round of 16': 3, 'Round of 32': 4 };
  const NODE_R = [0, 100, 178, 255, 330];
  const NODE_SIZE = [0, 30, 28, 25, 21];
  const PREV = { 'Round of 16': 'Round of 32', 'Quarter-final': 'Round of 16', 'Semi-final': 'Quarter-final', 'Final': 'Semi-final' };

  const point = (r, a) => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  const slotAngle = (i) => -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / SLOTS;
  const f = (n) => n.toFixed(1);

  function arcPath(r, a1, a2) {
    const p1 = point(r, a1), p2 = point(r, a2);
    return 'M' + f(p1[0]) + ',' + f(p1[1]) + ' A' + r + ',' + r + ' 0 0 ' + (a2 > a1 ? 1 : 0) + ' ' + f(p2[0]) + ',' + f(p2[1]);
  }

  /** Árbol del cuadro: cada partido apunta a los dos partidos cuyo ganador lo juega. */
  function buildTree(matches) {
    let slot = 0;
    const final = matches.find((m) => m.round === 'Final');

    function walk(m) {
      const depth = DEPTH[m.round];
      if (m.round === 'Round of 32') {
        const a1 = slotAngle(slot++), a2 = slotAngle(slot++);
        return { m, depth, angle: (a1 + a2) / 2, kids: [{ leaf: m.team1, angle: a1 }, { leaf: m.team2, angle: a2 }] };
      }
      const kids = [m.team1, m.team2].map((t) =>
        walk(matches.find((x) => x.round === PREV[m.round] && logic.winner(x) === t)));
      return { m, depth, angle: (kids[0].angle + kids[1].angle) / 2, kids };
    }
    return walk(final);
  }

  function flagLink(clipId, team, r, angle, size, match, label) {
    const p = point(r, angle), x = f(p[0]), y = f(p[1]);
    return '<a href="#/match/' + match.num + '" aria-label="' + dom.esc(label) + '">' +
      '<title>' + dom.esc(label) + '</title>' +
      '<clipPath id="' + clipId + '"><circle cx="' + x + '" cy="' + y + '" r="' + size + '"/></clipPath>' +
      '<image href="' + dom.esc(teams.flagUrl(team) || '') + '" x="' + f(p[0] - size) + '" y="' + f(p[1] - size) +
      '" width="' + size * 2 + '" height="' + size * 2 + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + clipId + ')"/>' +
      '<circle class="ring" cx="' + x + '" cy="' + y + '" r="' + size + '" fill="none" stroke="#fff" stroke-width="2.5"/></a>';
  }

  /** Devuelve { svg, champion } listo para insertar en la página. */
  function render(matches) {
    const root_ = buildTree(matches);
    let lines = '', light = '', flags = '', id = 0;

    (function draw(node) {
      const r = NODE_R[node.depth];
      const winTeam = logic.winner(node.m);
      node.kids.forEach((k) => {
        const rk = k.leaf ? LEAF_R : NODE_R[k.depth];
        const a = point(rk, k.angle), b = point(r, k.angle);
        // El camino del ganador se resalta y lleva una luz animada.
        const advances = (k.leaf ? k.leaf : logic.winner(k.m)) === winTeam;
        const cls = advances ? ' class="win"' : '';
        const seg = (d) => {
          lines += '<path' + cls + ' d="' + d + '"/>';
          if (advances) light += '<path pathLength="100" d="' + d + '"/>';
        };
        seg('M' + f(a[0]) + ',' + f(a[1]) + ' L' + f(b[0]) + ',' + f(b[1]));
        if (r > 0) seg(arcPath(r, k.angle, node.angle));
        if (k.leaf) {
          flags += flagLink('c' + id++, k.leaf, LEAF_R, k.angle, LEAF_SIZE, node.m,
            teams.name(k.leaf) + ', ' + logic.roundName(node.m));
        } else {
          draw(k);
        }
      });
      if (r > 0) {
        const m = node.m, s = logic.finalScore(m);
        flags += flagLink('c' + id++, logic.winner(m), r, node.angle, NODE_SIZE[node.depth], m,
          logic.roundName(m) + ': ' + teams.name(m.team1) + ' ' + s[0] + '-' + s[1] + ' ' + teams.name(m.team2));
      }
    })(root_);

    const champion = logic.winner(root_.m);
    const svg =
      '<svg class="bracket" viewBox="0 0 900 900" xmlns="http://www.w3.org/2000/svg" role="group" ' +
      'aria-label="Cuadro de eliminatorias. Cada bandera enlaza al partido.">' +
      '<g class="bracket__lines">' + lines + '</g><g class="bracket__light" aria-hidden="true">' + light + '</g>' +
      '<g aria-hidden="true"><circle class="halo" cx="' + CX + '" cy="' + CY + '" r="30"/>' +
      '<circle class="orbit orbit--a" cx="' + CX + '" cy="' + CY + '" r="44"/>' +
      '<circle class="orbit orbit--b" cx="' + CX + '" cy="' + CY + '" r="58"/></g>' + flags +
      '<a href="#/match/' + root_.m.num + '" aria-label="Final">' +
      '<circle class="bracket__center" cx="' + CX + '" cy="' + CY + '" r="30"/>' +
      '<text x="' + CX + '" y="' + (CY + 12) + '" font-size="32" text-anchor="middle">🏆</text></a></svg>';

    return { svg, champion };
  }

  root.WC.bracket = { render };
})(self);
