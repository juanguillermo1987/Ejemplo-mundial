/* Helpers de presentación. Todo texto dinámico pasa por esc() antes de ir a innerHTML. */
(function (root) {
  'use strict';

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);

  /** Bandera decorativa (el nombre del equipo va siempre al lado, por eso alt vacío). */
  function flag(team, xl) {
    const url = root.WC.teams.flagUrl(team);
    const size = xl ? 64 : 26;
    const cls = 'flag' + (xl ? ' flag--xl' : '');
    if (!url) return '<span class="' + cls + '" aria-hidden="true"></span>';
    return '<img class="' + cls + '" src="' + esc(url) + '" alt="" width="' + size + '" height="' + size +
      '" loading="lazy" decoding="async">';
  }

  const fmtDate = (iso) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });

  const minute = (g) => g.minute + (g.offset ? '+' + g.offset : '') + "'";

  root.WC.dom = { esc, flag, fmtDate, minute };
})(self);
