/* Nombres en español y códigos ISO (para las banderas) de los 48 equipos. */
(function (root) {
  'use strict';

  const TEAMS = {
    'Algeria': ['Argelia', 'dz'], 'Argentina': ['Argentina', 'ar'], 'Australia': ['Australia', 'au'],
    'Austria': ['Austria', 'at'], 'Belgium': ['Bélgica', 'be'], 'Bosnia & Herzegovina': ['Bosnia y Herz.', 'ba'],
    'Brazil': ['Brasil', 'br'], 'Canada': ['Canadá', 'ca'], 'Cape Verde': ['Cabo Verde', 'cv'],
    'Colombia': ['Colombia', 'co'], 'Croatia': ['Croacia', 'hr'], 'Curacao': ['Curazao', 'cw'],
    'Czech Republic': ['Chequia', 'cz'], 'DR Congo': ['RD Congo', 'cd'], 'Ecuador': ['Ecuador', 'ec'],
    'Egypt': ['Egipto', 'eg'], 'England': ['Inglaterra', 'gb-eng'], 'France': ['Francia', 'fr'],
    'Germany': ['Alemania', 'de'], 'Ghana': ['Ghana', 'gh'], 'Haiti': ['Haití', 'ht'],
    'Iran': ['Irán', 'ir'], 'Iraq': ['Irak', 'iq'], 'Ivory Coast': ['Costa de Marfil', 'ci'],
    'Japan': ['Japón', 'jp'], 'Jordan': ['Jordania', 'jo'], 'Mexico': ['México', 'mx'],
    'Morocco': ['Marruecos', 'ma'], 'Netherlands': ['Países Bajos', 'nl'], 'New Zealand': ['Nueva Zelanda', 'nz'],
    'Norway': ['Noruega', 'no'], 'Panama': ['Panamá', 'pa'], 'Paraguay': ['Paraguay', 'py'],
    'Portugal': ['Portugal', 'pt'], 'Qatar': ['Catar', 'qa'], 'Saudi Arabia': ['Arabia Saudita', 'sa'],
    'Scotland': ['Escocia', 'gb-sct'], 'Senegal': ['Senegal', 'sn'], 'South Africa': ['Sudáfrica', 'za'],
    'South Korea': ['Corea del Sur', 'kr'], 'Spain': ['España', 'es'], 'Sweden': ['Suecia', 'se'],
    'Switzerland': ['Suiza', 'ch'], 'Tunisia': ['Túnez', 'tn'], 'Turkey': ['Turquía', 'tr'],
    'USA': ['Estados Unidos', 'us'], 'Uruguay': ['Uruguay', 'uy'], 'Uzbekistan': ['Uzbekistán', 'uz']
  };

  // La fuente de datos escribe "Curaçao" con cedilla (a veces mal codificada).
  function info(name) {
    if (TEAMS[name]) return TEAMS[name];
    if (name.indexOf('Cura') === 0) return TEAMS.Curacao;
    return [name, null];
  }

  root.WC = root.WC || {};
  root.WC.teams = {
    name: (n) => info(n)[0],
    flagUrl: (n) => (info(n)[1] ? 'https://flagcdn.com/w80/' + info(n)[1] + '.png' : null)
  };
})(self);
