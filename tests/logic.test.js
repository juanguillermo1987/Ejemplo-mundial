'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

require('../data/matches.js');
const logic = require('../js/logic.js');
const matches = globalThis.WC_MATCHES;
const byNum = (n) => matches.find((m) => m.num === n);

test('datos: 104 partidos, todos con marcador a los 90 minutos', () => {
  assert.equal(matches.length, 104);
  assert.ok(matches.every((m) => logic.isValidPred(m.score.ft)));
  assert.equal(new Set(matches.map((m) => m.num)).size, 104);
});

test('datos: 32 equipos únicos en dieciseisavos', () => {
  const teams = matches.filter((m) => m.round === 'Round of 32').flatMap((m) => [m.team1, m.team2]);
  assert.equal(teams.length, 32);
  assert.equal(new Set(teams).size, 32);
});

test('winner: considera prórroga y penales', () => {
  assert.equal(logic.winner(byNum(74)), 'Paraguay');   // 1-1, penales 3-4
  assert.equal(logic.winner(byNum(82)), 'Belgium');    // prórroga 3-2
  assert.equal(logic.winner(byNum(104)), 'Spain');
  assert.equal(logic.winner({ team1: 'A', team2: 'B', score: { ft: [1, 1] } }), null);
});

test('points: 3 exacto, 1 ganador/empate, 0 fallo, null sin datos', () => {
  const m = { score: { ft: [2, 1] } };
  assert.equal(logic.points([2, 1], m), 3);
  assert.equal(logic.points([3, 0], m), 1);
  assert.equal(logic.points([0, 1], m), 0);
  assert.equal(logic.points([1, 1], m), 0);
  assert.equal(logic.points(undefined, m), null);
  assert.equal(logic.points([2, null], m), null);
  assert.equal(logic.points([2, 1], { score: {} }), null);
  assert.equal(logic.points([0, 0], { score: { ft: [1, 1] } }), 1); // empate acertado, no exacto
});

test('points: usa el marcador a los 90 minutos, no la prórroga', () => {
  const m = byNum(86); // Argentina–Cabo Verde, 1-1 a los 90', 3-2 en prórroga
  assert.equal(logic.points([1, 1], m), 3);
});

test('board: ordena por puntos, luego exactos, luego nombre', () => {
  const league = {
    players: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Beto' }, { id: 'c', name: 'Caro' }],
    preds: {
      a: { 1: [2, 0], 2: [9, 0] },   // exacto (3) + fallo
      b: { 1: [1, 0], 2: [1, 0] },   // ganador acertado en el partido 1 (el partido 2 queda fuera de la lista)
      c: {}
    }
  };
  const rows = logic.board(league, [byNum(1)]);
  assert.deepEqual(rows.map((r) => r.name), ['Ana', 'Beto', 'Caro']);
  assert.equal(rows[0].pts, 3);
  assert.equal(rows[0].exact, 1);
  assert.equal(rows[1].pts, 1);
  assert.equal(rows[2].pts, 0);
});

test('standings: México lidera el grupo A', () => {
  const t = logic.standings(matches, 'Group A');
  assert.equal(t.length, 4);
  assert.equal(t[0].team, 'Mexico');
  assert.equal(t[0].pts, 9);
});
