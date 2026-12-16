/* Helpers de presentación. Todo texto dinámico pasa por esc() antes de ir a innerHTML. */
(function (root) {
  'use strict';

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);

  const SIZES = { xl: 72, lg: 48 };

  /**
   * Bandera decorativa (el nombre del equipo va siempre al lado, por eso alt vacío).
   * Con size 'xl' o 'lg' se envuelve en una "moneda" con anillos orbitales giratorios.
   */
  function flag(team, size) {
    const url = root.WC.teams.flagUrl(team);
    const px = SIZES[size] || 26;
    const img = url
      ? '<img class="flag" src="' + esc(url) + '" alt="" width="' + px + '" height="' + px + '" loading="lazy" decoding="async">'
      : '<span class="flag" aria-hidden="true"></span>';
    return SIZES[size] ? '<span class="coin coin--' + size + '">' + img + '</span>' : img;
  }

  const fmtDate = (iso) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });

  /** Zona horaria del navegador (ej. "America/Bogota"); UTC si no se puede detectar. */
  function userTimeZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; }
  }

  /** "America/Bogota (GMT-5)" */
  function zoneLabel(tz) {
    try {
      const part = new Intl.DateTimeFormat('es', { timeZone: tz, timeZoneName: 'shortOffset' })
        .formatToParts(new Date()).find((p) => p.type === 'timeZoneName');
      return tz + (part ? ' (' + part.value + ')' : '');
    } catch (e) { return tz; }
  }

  /** Fecha y hora del partido en la zona del usuario: "sáb, 18 jul · 16:00". */
  function when(m, tz) {
    const d = root.WC.logic.kickoff(m);
    if (!d) return fmtDate(m.date) + ' · ' + m.time; // formato desconocido: muestra el dato original
    const zone = tz || userTimeZone();
    const date = d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', timeZone: zone });
    const time = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zone });
    return date + ' · ' + time;
  }

  const minute = (g) => g.minute + (g.offset ? '+' + g.offset : '') + "'";

  root.WC.dom = { esc, flag, fmtDate, minute, userTimeZone, zoneLabel, when };
})(self);
