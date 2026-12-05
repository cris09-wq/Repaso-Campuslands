'use strict';

/**
 * plantilla-pdf.js
 * ------------------------------------------------------------------
 * Genera temp/pdf-template.html a partir del contenido extraído.
 * El PDF final lo produce scripts/generar-pdf.js con Playwright.
 * ------------------------------------------------------------------
 */

const { escaparHtml } = require('./contenido');
const { pad2 } = require('./naming');

/** Formatea una fecha ISO en español. */
function fechaLegible(iso) {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });
}

/** Renderiza los bloques (párrafos, listas y subtítulos) de una sección. */
function renderizarBloques(bloques) {
  return bloques
    .map((bloque) => {
      if (bloque.tipo === 'lista') {
        return `<ul>${bloque.items.map((item) => `<li>${escaparHtml(item)}</li>`).join('')}</ul>`;
      }
      if (bloque.tipo === 'subtitulo') {
        return `<h5>${escaparHtml(bloque.texto)}</h5>`;
      }
      return `<p>${escaparHtml(bloque.texto)}</p>`;
    })
    .join('\n');
}

/** Renderiza las imágenes de una sección (máximo 4 para no alargar el PDF). */
function renderizarImagenes(imagenes, tituloSeccion, contador) {
  const seleccion = imagenes.slice(0, 4);
  if (!seleccion.length) return '';

  return `<div class="figuras">${seleccion
    .map((imagen, indice) => {
      const numero = contador.valor + indice + 1;
      const alt = imagen.alt ? escaparHtml(imagen.alt) : `Diagrama de la sección ${escaparHtml(tituloSeccion)}`;
      return `
        <figure class="figura">
          <img src="${escaparHtml(imagen.src)}" alt="${alt}" onerror="this.closest('figure').remove()">
          <figcaption>Figura ${numero} · ${escaparHtml(tituloSeccion)}</figcaption>
        </figure>`;
    })
    .join('\n')}</div>`;
}

/** Renderiza los bloques del complemento para el PDF. */
function renderizarBloquesComplemento(bloques) {
  return bloques
    .map((bloque) => {
      if (bloque.tipo === 'lista') {
        return `<ul>${bloque.items.map((item) => `<li>${escaparHtml(item)}</li>`).join('')}</ul>`;
      }
      if (bloque.tipo === 'codigo') {
        return `<pre class="codigo"><code>${escaparHtml(bloque.texto)}</code></pre>`;
      }
      if (bloque.tipo === 'destacado') {
        return `<div class="nota"><strong>${escaparHtml(bloque.titulo)}:</strong> ${escaparHtml(
          bloque.texto
        )}</div>`;
      }
      return `<p>${escaparHtml(bloque.texto)}</p>`;
    })
    .join('\n');
}

/** Genera el HTML completo de la guía. */
function generarPlantillaHtml({ data, definiciones, secciones, resumen, ejercicios, complemento }) {
  const sesion = data.sesion || {};
  const curso = data.curso || {};
  const titulo = sesion.titulo || 'Sesión';
  const numero = pad2(sesion.numero);
  const contadorFiguras = { valor: 0 };

  const temario = resumen.temario
    .map(
      (tema) =>
        `<li class="${tema.nivel === 1 ? 'tema-principal' : 'tema-secundario'}">${escaparHtml(
          tema.titulo
        )}</li>`
    )
    .join('');

  const ideas = resumen.ideas
    .map(
      (idea) =>
        `<div class="idea"><strong>${escaparHtml(idea.titulo)}</strong><span>${escaparHtml(
          idea.texto
        )}</span></div>`
    )
    .join('');

  const glosario = definiciones
    .map(
      (item) => `
        <div class="concepto">
          <div class="concepto-term">${escaparHtml(item.termino)}</div>
          <p>${escaparHtml(item.definicion)}</p>
          <div class="concepto-sec">${escaparHtml(item.seccion)}</div>
        </div>`
    )
    .join('');

  const contenido = secciones
    .map((seccion) => {
      const etiqueta =
        seccion.nivel <= 1 ? 'h2' : seccion.nivel === 2 ? 'h3' : 'h4';
      const figuras = renderizarImagenes(seccion.imagenes, seccion.titulo, contadorFiguras);
      contadorFiguras.valor += Math.min(seccion.imagenes.length, 4);
      const codigo = seccion.codigo
        .map(
          (bloque) => `<pre class="codigo"><code>${escaparHtml(bloque)}</code></pre>`
        )
        .join('\n');

      return `
        <article class="tema nivel-${seccion.nivel}">
          <${etiqueta}>${escaparHtml(seccion.titulo)}</${etiqueta}>
          ${renderizarBloques(seccion.bloques)}
          ${codigo}
          ${figuras}
        </article>`;
    })
    .join('\n');

  const ejerciciosHtml = ejercicios
    .map(
      (ejercicio, indice) => `
        <div class="ejercicio">
          <div class="ejercicio-head">
            <span class="ejercicio-num">Ejercicio ${indice + 1}</span>
            <span class="ejercicio-titulo">${escaparHtml(ejercicio.titulo)}</span>
          </div>
          <p class="ejercicio-enunciado">${escaparHtml(ejercicio.enunciado).replace(/\n/g, '<br>')}</p>
        </div>`
    )
    .join('');

  const solucionesHtml = ejercicios
    .map(
      (ejercicio, indice) => `
        <div class="solucion">
          <div class="solucion-titulo">Solución · Ejercicio ${indice + 1} — ${escaparHtml(
            ejercicio.titulo
          )}</div>
          <p>${escaparHtml(ejercicio.solucion).replace(/\n/g, '<br>')}</p>
        </div>`
    )
    .join('');

  const temasComplemento = (complemento && complemento.temas) || [];
  const complementoHtml = temasComplemento
    .map(
      (tema) => `
        <article class="comp-tema">
          <div class="comp-eyebrow">${escaparHtml(tema.eyebrow || 'Extra')}</div>
          <h3>${escaparHtml(tema.titulo)}</h3>
          <p class="comp-intro">${escaparHtml(tema.intro)}</p>
          ${renderizarBloquesComplemento(tema.bloques)}
        </article>`
    )
    .join('\n');

  let seccionActual = 0;
  const numResumen = ++seccionActual;
  const numConceptos = definiciones.length ? ++seccionActual : null;
  const numContenido = ++seccionActual;
  const numComplemento = temasComplemento.length ? ++seccionActual : null;
  const numEjercicios = ejercicios.length ? ++seccionActual : null;
  const numSoluciones = ejercicios.length ? ++seccionActual : null;
  const numRepaso = ++seccionActual;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Sesión ${numero} — ${escaparHtml(titulo)}</title>
<style>
  :root {
    --navy: #0f2a43;
    --navy-soft: #1e3a56;
    --teal: #0f766e;
    --teal-soft: #e6f4f1;
    --purple: #6d28d9;
    --purple-soft: #f3e8ff;
    --amber: #b45309;
    --amber-soft: #fef3c7;
    --ink: #1f2937;
    --muted: #64748b;
    --line: #e2e8f0;
    --bg: #f8fafc;
  }

  * { box-sizing: border-box; }

  html, body { margin: 0; padding: 0; }

  body {
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    color: var(--ink);
    font-size: 10.4pt;
    line-height: 1.55;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  @page { size: A4; margin: 15mm 14mm 16mm 14mm; }

  .hero {
    background: linear-gradient(135deg, var(--navy) 0%, #16405f 58%, #5b21b6 145%);
    color: #fff;
    border-radius: 14px;
    padding: 22px 24px 20px;
    position: relative;
    overflow: hidden;
    page-break-inside: avoid;
  }

  .hero::after {
    content: "";
    position: absolute;
    right: -70px;
    top: -80px;
    width: 240px;
    height: 240px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.07);
  }

  .eyebrow {
    font-size: 8.4pt;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    color: #b7e7de;
    font-weight: 700;
    margin: 0 0 8px;
  }

  .hero h1 {
    font-size: 25pt;
    line-height: 1.1;
    margin: 0 0 6px;
    font-weight: 800;
    letter-spacing: -0.4px;
  }

  .hero .modulo {
    font-size: 10pt;
    color: #d7e6f2;
    margin: 0;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }

  .chip {
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 8px;
    padding: 6px 10px;
    min-width: 108px;
  }

  .chip .k {
    display: block;
    font-size: 7.2pt;
    letter-spacing: 1.1px;
    text-transform: uppercase;
    color: #a9cbe0;
    margin-bottom: 1px;
  }

  .chip .v { font-size: 9.8pt; font-weight: 600; color: #fff; }

  .lead {
    margin: 16px 0 0;
    background: var(--teal-soft);
    border-left: 4px solid var(--teal);
    border-radius: 0 10px 10px 0;
    padding: 12px 16px;
    font-size: 10.6pt;
    page-break-inside: avoid;
  }

  .lead strong { color: var(--teal); }

  .temario {
    margin-top: 14px;
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px 16px;
    background: #fff;
    page-break-inside: avoid;
  }

  .temario h3 {
    margin: 0 0 8px;
    font-size: 10pt;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    color: var(--muted);
  }

  .temario ul { margin: 0; padding-left: 18px; }

  .temario li { margin: 2px 0; }

  .temario .tema-secundario {
    list-style: circle;
    margin-left: 14px;
    color: #475569;
    font-size: 9.6pt;
  }

  section { margin-top: 24px; }

  .sec-head {
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: 2px solid var(--line);
    padding-bottom: 7px;
    margin-bottom: 14px;
    page-break-after: avoid;
  }

  .sec-num {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: var(--navy);
    color: #fff;
    font-weight: 800;
    font-size: 12pt;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .sec-head h2 {
    margin: 0;
    font-size: 16pt;
    color: var(--navy);
    letter-spacing: -0.2px;
  }

  .resumen-intro {
    font-size: 11pt;
    margin: 0 0 14px;
  }

  .ideas { display: flex; flex-direction: column; gap: 8px; }

  .idea {
    border: 1px solid var(--line);
    border-left: 4px solid var(--purple);
    border-radius: 0 8px 8px 0;
    padding: 9px 12px;
    background: #faf9ff;
    page-break-inside: avoid;
  }

  .idea strong {
    display: block;
    font-size: 10.4pt;
    color: var(--purple);
    margin-bottom: 2px;
  }

  .idea span { font-size: 9.8pt; color: #374151; }

  .glosario { display: flex; flex-wrap: wrap; gap: 10px; }

  .concepto {
    width: calc(50% - 5px);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 10px 12px;
    background: #fff;
    page-break-inside: avoid;
  }

  .concepto-term {
    font-weight: 700;
    color: var(--teal);
    font-size: 10.6pt;
    margin-bottom: 3px;
  }

  .concepto p { margin: 0; font-size: 9.6pt; color: #334155; }

  .concepto-sec {
    margin-top: 6px;
    font-size: 8pt;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }

  .tema { margin-bottom: 18px; page-break-inside: auto; }

  .tema h2 {
    font-size: 13.5pt;
    color: var(--navy);
    border-left: 5px solid var(--teal);
    padding-left: 10px;
    margin: 20px 0 8px;
    page-break-after: avoid;
  }

  .tema h3 {
    font-size: 12pt;
    color: var(--navy-soft);
    margin: 16px 0 6px;
    page-break-after: avoid;
  }

  .tema h4 {
    font-size: 11pt;
    color: #334155;
    margin: 14px 0 5px;
    page-break-after: avoid;
  }

  .tema h5 {
    font-size: 10.5pt;
    color: #4c1d95;
    margin: 14px 0 5px;
    padding-left: 8px;
    border-left: 3px solid var(--purple);
    page-break-after: avoid;
  }

  .tema h5 + p { margin-top: 0; }

  .tema p { margin: 0 0 9px; text-align: justify; }

  .tema ul { margin: 0 0 10px; padding-left: 20px; }

  .tema li { margin: 3px 0; text-align: justify; }

  .comp-tema {
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 14px;
    background: #fff;
  }

  .comp-eyebrow {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    color: var(--purple);
    font-weight: 700;
  }

  .comp-tema h3 {
    margin: 4px 0 6px;
    font-size: 12pt;
    color: var(--navy);
    page-break-after: avoid;
  }

  .comp-intro {
    margin: 0 0 8px;
    font-style: italic;
    color: #475569;
  }

  .comp-tema p { margin: 0 0 8px; text-align: justify; }

  .comp-tema ul { margin: 0 0 8px; padding-left: 20px; }

  .comp-tema li { margin: 3px 0; text-align: justify; }

  .codigo {
    background: #0f172a;
    color: #e2e8f0;
    border-radius: 8px;
    padding: 10px 12px;
    font-family: "Cascadia Code", Consolas, "Courier New", monospace;
    font-size: 8.8pt;
    line-height: 1.45;
    white-space: pre-wrap;
    page-break-inside: avoid;
  }

  .figuras {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 10px 0;
  }

  .figura {
    width: calc(50% - 4px);
    margin: 0;
    text-align: center;
    page-break-inside: avoid;
  }

  .figura img {
    width: 100%;
    max-height: 62mm;
    object-fit: contain;
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 4px;
    background: #fff;
  }

  .figura figcaption {
    font-size: 8.4pt;
    color: var(--muted);
    margin-top: 4px;
  }

  .nota {
    background: var(--amber-soft);
    border-left: 4px solid var(--amber);
    border-radius: 0 8px 8px 0;
    padding: 10px 14px;
    margin: 16px 0;
    font-size: 9.8pt;
    page-break-inside: avoid;
  }

  .ejercicio {
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 12px;
    background: #fff;
    page-break-inside: avoid;
  }

  .ejercicio-head {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 6px;
  }

  .ejercicio-num {
    background: var(--purple-soft);
    color: var(--purple);
    font-weight: 800;
    font-size: 8.4pt;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    border-radius: 6px;
    padding: 3px 8px;
    white-space: nowrap;
  }

  .ejercicio-titulo { font-weight: 700; color: var(--navy); font-size: 11pt; }

  .ejercicio-enunciado { margin: 0; }

  .solucion {
    border-left: 4px solid var(--teal);
    background: var(--teal-soft);
    border-radius: 0 8px 8px 0;
    padding: 10px 14px;
    margin-bottom: 12px;
    page-break-inside: avoid;
  }

  .solucion-titulo {
    font-weight: 700;
    color: var(--teal);
    font-size: 10pt;
    margin-bottom: 4px;
  }

  .solucion p { margin: 0; font-size: 9.6pt; }

  .pagebreak { page-break-before: always; }

  .cierre {
    margin-top: 26px;
    border-top: 1px solid var(--line);
    padding-top: 10px;
    font-size: 8.6pt;
    color: var(--muted);
    text-align: center;
  }

  .passos { margin: 0; padding-left: 20px; }
  .passos li { margin: 4px 0; }
</style>
</head>
<body>
  <header class="hero">
    <p class="eyebrow">Campuslands · Guía de estudio</p>
    <h1>${escaparHtml(titulo)}</h1>
    <p class="modulo">${escaparHtml(curso.titulo || '')}${data.modulo ? ' · ' + escaparHtml(data.modulo) : ''}</p>
    <div class="chips">
      <div class="chip"><span class="k">Sesión</span><span class="v">${escaparHtml(numero)}</span></div>
      ${sesion.fecha ? `<div class="chip"><span class="k">Fecha</span><span class="v">${escaparHtml(sesion.fecha)}</span></div>` : ''}
      ${sesion.hora ? `<div class="chip"><span class="k">Hora</span><span class="v">${escaparHtml(sesion.hora)}</span></div>` : ''}
      ${sesion.duracion ? `<div class="chip"><span class="k">Duración</span><span class="v">${escaparHtml(sesion.duracion)}</span></div>` : ''}
      ${data.trainer ? `<div class="chip"><span class="k">Trainer</span><span class="v">${escaparHtml(data.trainer)}</span></div>` : ''}
    </div>
  </header>

  ${resumen.intro ? `<div class="lead"><strong>En pocas palabras:</strong> ${escaparHtml(resumen.intro)}</div>` : ''}

  <div class="temario">
    <h3>Contenido de la sesión</h3>
    <ul>${temario}</ul>
  </div>

  <section>
    <div class="sec-head"><div class="sec-num">${numResumen}</div><h2>Resumen de la sesión</h2></div>
    ${resumen.ideas.length ? `<div class="ideas">${ideas}</div>` : `<p>Revisa el contenido completo de la sesión en la sección ${numContenido}.</p>`}
  </section>

  ${
    definiciones.length
      ? `<section>
    <div class="sec-head"><div class="sec-num">${numConceptos}</div><h2>Conceptos clave</h2></div>
    <div class="glosario">${glosario}</div>
  </section>`
      : ''
  }

  <section>
    <div class="sec-head"><div class="sec-num">${numContenido}</div><h2>Contenido de la sesión</h2></div>
    <div class="nota"><strong>Cómo estudiar:</strong> lee cada apartado, subraya las definiciones y vuelve a explicarlas con tus propias palabras antes de pasar a los ejercicios.</div>
    ${contenido}
  </section>

  ${
    numComplemento
      ? `<section class="pagebreak">
    <div class="sec-head"><div class="sec-num">${numComplemento}</div><h2>Complemento</h2></div>
    <div class="nota"><strong>Información adicional:</strong> ${escaparHtml(complemento.intro)}</div>
    ${complementoHtml}
  </section>`
      : ''
  }

  ${
    ejercicios.length
      ? `<section class="pagebreak">
    <div class="sec-head"><div class="sec-num">${numEjercicios}</div><h2>Ejercicios prácticos</h2></div>
    <p>Resuelve sin mirar las soluciones. Al terminar, compara tus respuestas con la sección ${numSoluciones}.</p>
    ${ejerciciosHtml}
    <div class="nota"><strong>Consejo:</strong> si una respuesta no coincide con la solución, vuelve al apartado del contenido donde aparece ese concepto.</div>
  </section>

  <section>
    <div class="sec-head"><div class="sec-num">${numSoluciones}</div><h2>Soluciones</h2></div>
    ${solucionesHtml}
  </section>`
      : ''
  }

  <section>
    <div class="sec-head"><div class="sec-num">${numRepaso}</div><h2>Repaso interactivo</h2></div>
    <p>Abre el archivo <strong>guias-estudio/index.html</strong> en tu navegador para repasar con el quiz (15 preguntas por intento: 5 básicas, 5 intermedias y 5 avanzadas), incluidas las del complemento. Cada intento se arma desde un banco más amplio, así que al reiniciar cambian las preguntas y las opciones. Cada respuesta se corrige al instante y muestra su explicación.</p>
    <ul class="passos">
      <li>Empieza por el modo <strong>Básico</strong> para afianzar los conceptos.</li>
      <li>Sigue con <strong>Intermedio</strong> y <strong>Avanzado</strong> para comprobar que puedes aplicar lo aprendido.</li>
      <li>Usa el botón <strong>Reiniciar</strong> para mezclar de nuevo las preguntas y las opciones.</li>
    </ul>
  </section>

  <div class="cierre">
    ${escaparHtml(curso.titulo || '')} · Sesión ${escaparHtml(numero)}: ${escaparHtml(titulo)}<br>
    Generado automáticamente desde el Portal Campers${data.generadoEn ? ' el ' + escaparHtml(fechaLegible(data.generadoEn)) : ''}.
  </div>
</body>
</html>`;
}

module.exports = { generarPlantillaHtml };
