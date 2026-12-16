# Mundial 2026 · Resultados y Polla

Sitio estático (HTML + CSS + JS, sin dependencias ni build) con tres vistas:

1. **Resultados** (`#/`): bracket radial, tablas de grupos y todos los partidos.
2. **Partido** (`#/match/N`): marcador, goles con minuto, sede y predicciones de la liga.
   Atajos: `←` anterior, `→` siguiente, `Esc` volver a resultados.
3. **Leaderboards** (`#/polla`): ligas con amigos. 1 punto por acertar ganador/empate,
   3 por marcador exacto (no se suman); se compara con el marcador a los 90 minutos.

## Uso

Abre `index.html` en el navegador (o sirve la carpeta con cualquier servidor estático).
Las ligas se guardan en `localStorage`; se comparten con el código de exportar/importar.

## Estructura

```
index.html          Página única (HTML semántico, CSP, sin scripts inline)
css/styles.css      Estilos (tema oscuro con acento menta, componentes, animaciones)
fonts/              Inter y IBM Plex Mono (licencia OFL), alojadas localmente
data/matches.js     Datos de los 104 partidos (openfootball/worldcup.json)
js/teams.js         Nombres en español y códigos de bandera
js/logic.js         Lógica pura: ganador, puntos, posiciones, leaderboard
js/storage.js       localStorage + exportar/importar con validación
js/dom.js           Helpers de presentación (escape de HTML, banderas)
js/bracket.js       Bracket radial en SVG
js/views.js         Vistas
js/app.js           Router, eventos y atajos
tests/              Tests de la lógica (node:test)
```

## Tests

```
npm test        # requiere Node 18+
```

## Notas

- Los datos vienen de un repositorio comunitario y no se han contrastado con otra fuente.
- Los horarios se muestran en la zona horaria detectada del navegador (`Intl`); la hora de la sede original aparece en el detalle del partido.
- Las animaciones (anillos giratorios, luz sobre el bracket, entrada de secciones) se desactivan con `prefers-reduced-motion`.
- Las banderas se cargan desde `flagcdn.com`; sin conexión se ocultan.
