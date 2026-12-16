/* Persistencia de ligas en localStorage, con validación de lo que entra. */
(function (root) {
  'use strict';

  const KEY = 'wc26_polla';
  const MAX_NAME = 40;
  const EMPTY = () => ({ leagues: [], active: null });

  const newId = () => Math.random().toString(36).slice(2, 9);
  const cleanName = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

  /** Reconstruye una liga solo con campos y tipos esperados (descarta el resto). */
  function sanitizeLeague(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = cleanName(raw.name);
    if (!name || !Array.isArray(raw.players) || typeof raw.preds !== 'object' || !raw.preds) return null;

    const players = [];
    const preds = {};
    raw.players.slice(0, 50).forEach((p) => {
      const pname = cleanName(p && p.name);
      if (!pname) return;
      const id = newId();
      players.push({ id, name: pname });
      const src = raw.preds[p.id] || {};
      preds[id] = {};
      Object.keys(src).forEach((num) => {
        const v = src[num];
        if (/^\d{1,3}$/.test(num) && root.WC.logic.isValidPred(v) && v[0] < 100 && v[1] < 100) {
          preds[id][num] = [v[0], v[1]];
        }
      });
    });
    return { id: newId(), name, players, preds };
  }

  const isStr = (v) => typeof v === 'string';
  const isValidShape = (l) =>
    Boolean(l) && isStr(l.id) && isStr(l.name) && Array.isArray(l.players) &&
    Boolean(l.preds) && typeof l.preds === 'object' &&
    l.players.every((p) => p && isStr(p.id) && isStr(p.name));

  function load() {
    try {
      const data = JSON.parse(root.localStorage.getItem(KEY));
      if (!data || !Array.isArray(data.leagues)) return EMPTY();
      const leagues = data.leagues.filter(isValidShape);
      return { leagues, active: leagues.some((l) => l.id === data.active) ? data.active : null };
    } catch (e) {
      return EMPTY();
    }
  }

  function save(state) {
    try {
      root.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false; // modo privado o cuota llena
    }
  }

  /** Código para compartir una liga (JSON → UTF-8 → base64). */
  function encodeLeague(league) {
    const bytes = new TextEncoder().encode(JSON.stringify(league));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return root.btoa(bin);
  }

  /** Devuelve una liga válida y nueva, o null si el código no sirve. */
  function decodeLeague(code) {
    try {
      const bin = root.atob(String(code).trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return sanitizeLeague(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (e) {
      return null;
    }
  }

  root.WC.storage = { load, save, newId, cleanName, encodeLeague, decodeLeague };
})(self);
