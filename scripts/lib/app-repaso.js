'use strict';

/**
 * app-repaso.js
 * ------------------------------------------------------------------
 * Genera guias-estudio/index.html: resumen de la sesión, glosario y
 * quiz interactivo autocontenido (HTML + CSS + JS, sin dependencias).
 * ------------------------------------------------------------------
 */

const { escaparHtml } = require('./contenido');

/** Renderiza párrafos, listas y subtítulos. */
function renderizarBloques(bloques) {
  return bloques
    .map((bloque) => {
      if (bloque.tipo === 'lista') {
        return `<ul>${bloque.items.map((item) => `<li>${escaparHtml(item)}</li>`).join('')}</ul>`;
      }
      if (bloque.tipo === 'subtitulo') {
        return `<h4 class="subtema">${escaparHtml(bloque.texto)}</h4>`;
      }
      return `<p>${escaparHtml(bloque.texto)}</p>`;
    })
    .join('\n');
}

/** Genera el HTML de una sección de contenido. */
function renderizarSeccion(seccion, abierta) {
  const codigo = seccion.codigo
    .map((bloque) => `<pre><code>${escaparHtml(bloque)}</code></pre>`)
    .join('\n');
  const imagenes = seccion.imagenes
    .map(
      (imagen) =>
        `<figure class="figura"><img src="${escaparHtml(imagen.src)}" alt="${escaparHtml(
          imagen.alt || 'Diagrama de la sesión'
        )}" loading="lazy" onerror="this.closest('figure').remove()"><figcaption>${escaparHtml(
          seccion.titulo
        )}</figcaption></figure>`
    )
    .join('\n');

  return `
    <details class="tema-card"${abierta ? ' open' : ''}>
      <summary>
        <span class="tema-num">${seccion.nivel <= 1 ? 'Tema' : 'Sub'}</span>
        <span class="tema-titulo">${escaparHtml(seccion.titulo)}</span>
      </summary>
      <div class="tema-cuerpo">
        ${renderizarBloques(seccion.bloques)}
        ${codigo}
        ${imagenes}
      </div>
    </details>`;
}

/** Renderiza los bloques del complemento (párrafos, listas, código y notas). */
function renderizarBloquesComplemento(bloques) {
  return bloques
    .map((bloque) => {
      if (bloque.tipo === 'lista') {
        return `<ul>${bloque.items.map((item) => `<li>${escaparHtml(item)}</li>`).join('')}</ul>`;
      }
      if (bloque.tipo === 'codigo') {
        return `<pre><code>${escaparHtml(bloque.texto)}</code></pre>`;
      }
      if (bloque.tipo === 'destacado') {
        return `<div class="destacado"><strong>${escaparHtml(
          bloque.titulo
        )}</strong><p>${escaparHtml(bloque.texto)}</p></div>`;
      }
      return `<p>${escaparHtml(bloque.texto)}</p>`;
    })
    .join('\n');
}

/** Genera el HTML de la app de repaso. */
function generarAppHtml({ data, definiciones, secciones, resumen, preguntas, banco, complemento }) {
  const sesion = data.sesion || {};
  const curso = data.curso || {};
  const titulo = sesion.titulo || 'Sesión';

  const temario = resumen.temario
    .map(
      (tema) =>
        `<li class="${tema.nivel === 1 ? 'principal' : 'secundario'}">${escaparHtml(tema.titulo)}</li>`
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

  const contenido = secciones
    .map((seccion, indice) => renderizarSeccion(seccion, indice === 0))
    .join('\n');

  const glosario = definiciones
    .map(
      (item) => `
      <article class="glosario-card">
        <h3>${escaparHtml(item.termino)}</h3>
        <p>${escaparHtml(item.definicion)}</p>
        <span class="glosario-sec">${escaparHtml(item.seccion)}</span>
      </article>`
    )
    .join('\n');

  const temasComplemento = (complemento && complemento.temas) || [];
  const preguntasComplemento = preguntas.filter((pregunta) => pregunta.origen === 'complemento').length;
  const complementoHtml = temasComplemento
    .map(
      (tema, indice) => `
      <details class="tema-card complemento-card"${indice === 0 ? ' open' : ''}>
        <summary>
          <span class="tema-num">${escaparHtml(tema.eyebrow || 'Extra')}</span>
          <span class="tema-titulo">${escaparHtml(tema.titulo)}</span>
        </summary>
        <div class="tema-cuerpo">
          <p class="complemento-intro">${escaparHtml(tema.intro)}</p>
          ${renderizarBloquesComplemento(tema.bloques)}
        </div>
      </details>`
    )
    .join('\n');

  const tabComplemento =
    complemento && complemento.disponible
      ? '<button class="tab" data-vista="complemento">Complemento</button>'
      : '';

  const vistaComplemento =
    complemento && complemento.disponible
      ? `
    <section class="vista" id="vista-complemento">
      <div class="hero" style="margin-bottom: 18px;">
        <p class="eyebrow">Complemento · información adicional</p>
        <h1 style="font-size: 30px;">Para profundizar</h1>
        <p class="modulo">${escaparHtml(complemento.intro)}</p>
        <div class="chips">
          <div class="chip"><span class="k">Temas extra</span><span class="v">${temasComplemento.length}</span></div>
          <div class="chip"><span class="k">Preguntas del quiz</span><span class="v">${preguntasComplemento}</span></div>
        </div>
      </div>
      <div class="panel complemento-panel">
        <h2>Material ampliado</h2>
        ${complementoHtml}
      </div>
    </section>`
      : '';

  const datosApp = {
    curso: curso.titulo || '',
    modulo: data.modulo || '',
    sesion: {
      numero: sesion.numero,
      titulo: sesion.titulo,
      fecha: sesion.fecha,
      hora: sesion.hora,
      duracion: sesion.duracion,
      url: sesion.url,
    },
    trainer: data.trainer || '',
    preguntas,
    banco: banco && banco.length ? banco : preguntas,
  };

  const json = JSON.stringify(datosApp).replace(/</g, '\\u003c');
  const bancoDisponible = datosApp.banco;
  const contarNivel = (nivel) =>
    bancoDisponible.filter((pregunta) => pregunta.nivel === nivel).length;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaparHtml(titulo)} · Repaso Campuslands</title>
<style>
  :root {
    --bg: #0b0912;
    --bg-soft: #110e1c;
    --panel: #171324;
    --panel-2: #201a33;
    --line: #2e2745;
    --line-soft: #251f39;
    --text: #ece9f8;
    --muted: #a49cbe;
    --purple: #b49cff;
    --purple-strong: #8b5cf6;
    --purple-soft: rgba(139, 92, 246, 0.16);
    --green: #34d399;
    --green-soft: rgba(52, 211, 153, 0.14);
    --red: #fb7185;
    --red-soft: rgba(251, 113, 133, 0.14);
    --amber: #fbbf24;
    --radius: 16px;
  }

  * { box-sizing: border-box; }

  html { scroll-behavior: smooth; }

  body {
    margin: 0;
    min-height: 100vh;
    font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
    color: var(--text);
    background:
      radial-gradient(900px 480px at 10% -10%, rgba(139, 92, 246, 0.22), transparent 60%),
      radial-gradient(800px 500px at 100% 0%, rgba(56, 189, 248, 0.08), transparent 55%),
      var(--bg);
    line-height: 1.6;
  }

  a { color: var(--purple); }

  .top {
    border-bottom: 1px solid var(--line-soft);
    background: rgba(11, 9, 18, 0.82);
    backdrop-filter: blur(10px);
    position: sticky;
    top: 0;
    z-index: 20;
  }

  .top-inner {
    max-width: 1040px;
    margin: 0 auto;
    padding: 14px 20px;
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 800;
    letter-spacing: -0.2px;
  }

  .brand-mark {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: linear-gradient(135deg, #8b5cf6, #6d28d9);
    display: grid;
    place-items: center;
    font-size: 17px;
    box-shadow: 0 8px 24px rgba(139, 92, 246, 0.35);
  }

  .brand small { display: block; font-size: 10px; color: var(--muted); font-weight: 600; letter-spacing: 1px; text-transform: uppercase; }

  .tabs {
    margin-left: auto;
    display: flex;
    gap: 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    padding: 4px;
    border-radius: 12px;
  }

  .tab {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-weight: 700;
    font-size: 13.5px;
    padding: 8px 14px;
    border-radius: 9px;
    cursor: pointer;
    transition: background 0.18s, color 0.18s;
  }

  .tab:hover { color: var(--text); }

  .tab.activa { background: var(--purple-soft); color: var(--purple); }

  main { max-width: 1040px; margin: 0 auto; padding: 28px 20px 64px; }

  .vista { display: none; animation: aparecer 0.28s ease; }

  .vista.activa { display: block; }

  @keyframes aparecer {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .hero {
    background: linear-gradient(135deg, rgba(139, 92, 246, 0.24), rgba(23, 19, 36, 0.9) 55%);
    border: 1px solid var(--line);
    border-radius: 22px;
    padding: 26px 26px 22px;
    position: relative;
    overflow: hidden;
  }

  .hero::after {
    content: "";
    position: absolute;
    right: -90px;
    top: -110px;
    width: 300px;
    height: 300px;
    border-radius: 50%;
    background: rgba(139, 92, 246, 0.12);
  }

  .eyebrow {
    margin: 0 0 8px;
    font-size: 11px;
    letter-spacing: 2.4px;
    text-transform: uppercase;
    font-weight: 800;
    color: var(--purple);
  }

  .hero h1 { margin: 0 0 6px; font-size: clamp(26px, 4vw, 38px); line-height: 1.1; letter-spacing: -0.8px; }

  .hero .modulo { margin: 0; color: var(--muted); font-size: 14px; }

  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }

  .chip {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 7px 12px;
    min-width: 104px;
  }

  .chip .k { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: 1.1px; color: var(--muted); }

  .chip .v { font-size: 13.5px; font-weight: 700; }

  .lead {
    margin: 20px 0;
    padding: 16px 18px;
    border-radius: 14px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-left: 4px solid var(--purple);
    color: #d9d4ea;
  }

  .lead strong { color: var(--purple); }

  .panel {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 18px 20px;
    margin: 16px 0;
  }

  .panel h2 {
    margin: 0 0 12px;
    font-size: 15px;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .temario { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }

  .temario li {
    padding: 8px 12px;
    border-radius: 9px;
    background: var(--panel-2);
    border: 1px solid var(--line-soft);
    font-size: 14px;
  }

  .temario li.secundario { margin-left: 18px; font-size: 13px; color: #c3bcd8; }

  .ideas { display: grid; gap: 10px; }

  .idea {
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--panel-2);
    border: 1px solid var(--line-soft);
  }

  .idea strong { display: block; color: var(--purple); font-size: 13.5px; margin-bottom: 2px; }

  .idea span { color: #cbc5dd; font-size: 13.5px; }

  .tema-card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    margin: 10px 0;
    overflow: hidden;
  }

  .tema-card summary {
    cursor: pointer;
    padding: 14px 18px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    list-style: none;
    user-select: none;
  }

  .tema-card summary::-webkit-details-marker { display: none; }

  .tema-card summary::after {
    content: "+";
    margin-left: auto;
    color: var(--purple);
    font-size: 20px;
    line-height: 1;
    transition: transform 0.2s;
  }

  .tema-card[open] summary::after { transform: rotate(45deg); }

  .tema-num {
    font-size: 9.5px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--purple);
    background: var(--purple-soft);
    padding: 3px 7px;
    border-radius: 6px;
  }

  .tema-cuerpo { padding: 2px 18px 16px; border-top: 1px solid var(--line-soft); }

  .tema-cuerpo p { margin: 10px 0; color: #d5d0e4; line-height: 1.72; }

  .tema-cuerpo ul { margin: 8px 0; padding-left: 20px; color: #d5d0e4; }

  .tema-cuerpo li { margin: 6px 0; }

  .subtema {
    margin: 20px 0 8px;
    padding-left: 10px;
    border-left: 3px solid var(--purple-strong);
    font-size: 14.5px;
    line-height: 1.35;
    color: var(--text);
    letter-spacing: -0.1px;
  }

  .complemento-card { border-color: rgba(56, 189, 248, 0.28); }

  .complemento-card .tema-num {
    color: #7dd3fc;
    background: rgba(56, 189, 248, 0.12);
  }

  .complemento-intro {
    color: var(--muted);
    font-style: italic;
    font-size: 13.5px;
  }

  .destacado {
    margin: 12px 0;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid rgba(251, 191, 36, 0.3);
    background: rgba(251, 191, 36, 0.08);
  }

  .destacado strong {
    display: block;
    color: var(--amber);
    font-size: 13px;
    margin-bottom: 3px;
  }

  .destacado p {
    margin: 0;
    color: #e8dfc8;
    font-size: 13.5px;
  }

  .tema-cuerpo pre {
    background: #0a0810;
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 14px;
    overflow-x: auto;
    font-family: "Cascadia Code", Consolas, monospace;
    font-size: 13px;
    color: #e6e1f5;
  }

  .figura { margin: 14px 0; text-align: center; }

  .figura img {
    max-width: 100%;
    max-height: 420px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: #fff;
    padding: 6px;
  }

  .figura figcaption { color: var(--muted); font-size: 12px; margin-top: 6px; }

  .glosario-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; }

  .glosario-card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 15px 16px;
  }

  .glosario-card h3 { margin: 0 0 5px; color: var(--purple); font-size: 15.5px; }

  .glosario-card p { margin: 0; color: #d5d0e4; font-size: 13.5px; }

  .glosario-sec {
    display: block;
    margin-top: 10px;
    color: var(--muted);
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  .quiz-shell { max-width: 820px; margin: 0 auto; }

  .quiz-top {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }

  .filtros { display: flex; gap: 6px; flex-wrap: wrap; }

  .filtro {
    appearance: none;
    cursor: pointer;
    font: inherit;
    font-size: 12.5px;
    font-weight: 700;
    color: var(--muted);
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 6px 12px;
    transition: all 0.18s;
  }

  .filtro:hover { color: var(--text); border-color: var(--purple-strong); }

  .filtro.activo { color: #120e1d; background: var(--purple); border-color: var(--purple); }

  .marcador {
    margin-left: auto;
    font-size: 13px;
    color: var(--muted);
    font-weight: 700;
  }

  .marcador b { color: var(--text); }

  .barra {
    height: 8px;
    background: var(--panel-2);
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 18px;
    border: 1px solid var(--line-soft);
  }

  .barra span {
    display: block;
    height: 100%;
    width: 0;
    border-radius: 999px;
    background: linear-gradient(90deg, #7c3aed, #b49cff);
    transition: width 0.3s ease;
  }

  .pregunta-card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 18px;
    padding: 22px 24px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
  }

  .pregunta-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }

  .nivel {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 1.1px;
    font-weight: 800;
    padding: 4px 9px;
    border-radius: 6px;
    background: var(--purple-soft);
    color: var(--purple);
  }

  .nivel.intermedio { background: rgba(56, 189, 248, 0.13); color: #7dd3fc; }

  .nivel.avanzado { background: rgba(251, 191, 36, 0.13); color: var(--amber); }

  .origen {
    font-size: 9.5px;
    text-transform: uppercase;
    letter-spacing: 0.9px;
    font-weight: 800;
    padding: 4px 8px;
    border-radius: 6px;
    background: rgba(56, 189, 248, 0.12);
    color: #7dd3fc;
    border: 1px solid rgba(56, 189, 248, 0.28);
  }

  .pregunta-num { color: var(--muted); font-size: 12.5px; font-weight: 700; }

  .pregunta-card h2 {
    margin: 0 0 18px;
    font-size: clamp(18px, 2.4vw, 22px);
    line-height: 1.4;
    letter-spacing: -0.2px;
  }

  .opciones { display: grid; gap: 10px; }

  .opcion {
    appearance: none;
    text-align: left;
    font: inherit;
    font-size: 14.5px;
    color: var(--text);
    background: var(--panel-2);
    border: 1.5px solid var(--line);
    border-radius: 12px;
    padding: 12px 14px;
    cursor: pointer;
    display: flex;
    gap: 11px;
    align-items: flex-start;
    transition: border-color 0.16s, background 0.16s, transform 0.16s;
  }

  .opcion:hover:not(:disabled) { border-color: var(--purple-strong); transform: translateY(-1px); }

  .opcion:disabled { cursor: default; opacity: 1; }

  .opcion .letra {
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    background: var(--panel);
    border: 1px solid var(--line);
    font-weight: 800;
    font-size: 12px;
    color: var(--muted);
  }

  .opcion.elegida { border-color: var(--purple); }

  .opcion.correcta {
    background: var(--green-soft);
    border-color: var(--green);
  }

  .opcion.correcta .letra { background: var(--green); color: #06281e; border-color: var(--green); }

  .opcion.incorrecta {
    background: var(--red-soft);
    border-color: var(--red);
  }

  .opcion.incorrecta .letra { background: var(--red); color: #2b0710; border-color: var(--red); }

  .feedback {
    margin-top: 16px;
    border-radius: 12px;
    padding: 13px 15px;
    font-size: 14px;
    display: none;
  }

  .feedback.visible { display: block; }

  .feedback.bien { background: var(--green-soft); border: 1px solid rgba(52, 211, 153, 0.4); }

  .feedback.mal { background: var(--red-soft); border: 1px solid rgba(251, 113, 133, 0.4); }

  .feedback strong { display: block; margin-bottom: 3px; }

  .feedback p { margin: 0; color: #d9d4ea; }

  .quiz-pie {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 18px;
    flex-wrap: wrap;
  }

  .btn {
    appearance: none;
    border: 1px solid var(--line);
    background: var(--panel-2);
    color: var(--text);
    font: inherit;
    font-weight: 700;
    font-size: 14px;
    padding: 10px 18px;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.16s;
  }

  .btn:hover { border-color: var(--purple); color: var(--purple); }

  .btn.primario {
    background: linear-gradient(135deg, #8b5cf6, #6d28d9);
    border-color: transparent;
    color: #fff;
    box-shadow: 0 8px 24px rgba(139, 92, 246, 0.3);
  }

  .btn.primario:hover { filter: brightness(1.08); color: #fff; }

  .btn:disabled { opacity: 0.45; cursor: not-allowed; }

  .btn.oculto { display: none; }

  .resultado { text-align: center; padding: 10px 4px 4px; }

  .resultado .emoji { font-size: 46px; line-height: 1; }

  .resultado h2 { margin: 8px 0 4px; font-size: 28px; letter-spacing: -0.6px; }

  .resultado .puntaje { font-size: 44px; font-weight: 800; color: var(--purple); line-height: 1.1; }

  .resultado .puntaje small { font-size: 18px; color: var(--muted); font-weight: 600; }

  .resultado p { color: var(--muted); margin: 6px 0 0; }

  .desglose {
    display: flex;
    justify-content: center;
    gap: 10px;
    flex-wrap: wrap;
    margin: 18px 0 4px;
  }

  .desglose .caja {
    background: var(--panel-2);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 10px 16px;
    min-width: 120px;
  }

  .desglose .caja b { display: block; font-size: 20px; }

  .desglose .caja span { font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: var(--muted); }

  .repaso-final { text-align: left; margin-top: 22px; display: grid; gap: 8px; }

  .repaso-final details {
    background: var(--panel-2);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 10px 14px;
  }

  .repaso-final summary { cursor: pointer; font-weight: 700; font-size: 13.5px; }

  .repaso-final p { margin: 8px 0 0; font-size: 13px; color: #d5d0e4; }

  .vacio { color: var(--muted); text-align: center; padding: 40px 10px; }

  footer {
    max-width: 1040px;
    margin: 0 auto;
    padding: 0 20px 40px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
  }

  @media (max-width: 640px) {
    .top-inner { padding: 12px 14px; }
    .tabs { margin-left: 0; width: 100%; }
    .tab { flex: 1; }
    main { padding: 20px 14px 48px; }
    .hero { padding: 20px; }
    .pregunta-card { padding: 18px; }
    .marcador { margin-left: 0; }
  }
</style>
</head>
<body>
  <header class="top">
    <div class="top-inner">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">✦</span>
        <span>Repaso Campuslands<small>${escaparHtml(curso.titulo || 'Guía de estudio')}</small></span>
      </div>
      <nav class="tabs" aria-label="Secciones">
        <button class="tab activa" data-vista="resumen">Resumen</button>
        <button class="tab" data-vista="glosario">Glosario</button>
        ${tabComplemento}
        <button class="tab" data-vista="quiz">Quiz</button>
      </nav>
    </div>
  </header>

  <main>
    <section class="vista activa" id="vista-resumen">
      <div class="hero">
        <p class="eyebrow">Sesión ${escaparHtml(String(sesion.numero || ''))} · ${escaparHtml(
    data.modulo || 'Campuslands'
  )}</p>
        <h1>${escaparHtml(titulo)}</h1>
        <p class="modulo">${escaparHtml(curso.titulo || '')}</p>
        <div class="chips">
          ${sesion.fecha ? `<div class="chip"><span class="k">Fecha</span><span class="v">${escaparHtml(sesion.fecha)}</span></div>` : ''}
          ${sesion.hora ? `<div class="chip"><span class="k">Hora</span><span class="v">${escaparHtml(sesion.hora)}</span></div>` : ''}
          ${sesion.duracion ? `<div class="chip"><span class="k">Duración</span><span class="v">${escaparHtml(sesion.duracion)}</span></div>` : ''}
          ${data.trainer ? `<div class="chip"><span class="k">Trainer</span><span class="v">${escaparHtml(data.trainer)}</span></div>` : ''}
        </div>
      </div>

      ${resumen.intro ? `<div class="lead"><strong>En pocas palabras:</strong> ${escaparHtml(resumen.intro)}</div>` : ''}

      <div class="panel">
        <h2>Contenido de la sesión</h2>
        <ul class="temario">${temario}</ul>
      </div>

      ${
        resumen.ideas.length
          ? `<div class="panel"><h2>Ideas principales</h2><div class="ideas">${ideas}</div></div>`
          : ''
      }

      <div class="panel">
        <h2>Apuntes completos</h2>
        ${contenido}
      </div>
    </section>

    <section class="vista" id="vista-glosario">
      <div class="hero" style="margin-bottom: 18px;">
        <p class="eyebrow">Conceptos clave</p>
        <h1 style="font-size: 30px;">Glosario de la sesión</h1>
        <p class="modulo">Definiciones tomadas del contenido de la clase.</p>
      </div>
      <div class="glosario-grid">
        ${glosario || '<p class="vacio">La sesión no contiene definiciones destacadas.</p>'}
      </div>
    </section>

    ${vistaComplemento}

    <section class="vista" id="vista-quiz">
      <div class="quiz-shell">
        <div class="quiz-top">
          <div class="filtros" role="group" aria-label="Nivel del quiz">
            <button class="filtro activo" data-nivel="Todos">Todos · 15</button>
            <button class="filtro" data-nivel="Básico">Básico · ${contarNivel('Básico')}</button>
            <button class="filtro" data-nivel="Intermedio">Intermedio · ${contarNivel('Intermedio')}</button>
            <button class="filtro" data-nivel="Avanzado">Avanzado · ${contarNivel('Avanzado')}</button>
          </div>
          <div class="marcador" id="marcador">Aciertos: <b>0</b></div>
        </div>
        <div class="barra" role="progressbar" aria-label="Progreso del quiz" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <span id="barra-progreso"></span>
        </div>
        <div id="quiz"></div>
      </div>
    </section>
  </main>

  <footer>
    ${escaparHtml(curso.titulo || '')} · Sesión ${escaparHtml(String(sesion.numero || ''))}: ${escaparHtml(titulo)}<br>
    Material generado automáticamente desde el Portal Campers. Cada intento elige 15 preguntas de un banco más amplio y mezcla las opciones.
  </footer>

<script>
  const DATA = ${json};
  const LETRAS = ['A', 'B', 'C', 'D', 'E'];

  const estado = {
    filtro: 'Todos',
    preguntas: [],
    indice: 0,
    aciertos: 0,
    respondida: false,
    porNivel: {},
    falladas: [],
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const esc = (texto) => String(texto == null ? '' : texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  function mezclar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  function seleccionarPreguntas() {
    const banco = DATA.banco && DATA.banco.length ? DATA.banco : DATA.preguntas;

    if (estado.filtro !== 'Todos') {
      return mezclar(banco.filter((pregunta) => pregunta.nivel === estado.filtro)).slice(0, 5);
    }

    // En cada intento se eligen 5 por nivel: 3 del complemento y 2 de la sesión.
    const seleccion = [];
    for (const nivel of ['Básico', 'Intermedio', 'Avanzado']) {
      const delNivel = mezclar(banco.filter((pregunta) => pregunta.nivel === nivel));
      const complemento = delNivel.filter((pregunta) => pregunta.origen === 'complemento');
      const sesion = delNivel.filter((pregunta) => pregunta.origen !== 'complemento');
      const elegidas = [...complemento.slice(0, 3), ...sesion.slice(0, 2)];

      if (elegidas.length < 5) {
        for (const pregunta of delNivel) {
          if (elegidas.length >= 5) break;
          if (!elegidas.includes(pregunta)) elegidas.push(pregunta);
        }
      }
      seleccion.push(...elegidas.slice(0, 5));
    }

    // Si algún nivel no alcanzó 5, completa con el resto del banco.
    if (seleccion.length < 15) {
      for (const pregunta of mezclar(banco)) {
        if (seleccion.length >= 15) break;
        if (!seleccion.includes(pregunta)) seleccion.push(pregunta);
      }
    }

    return seleccion;
  }

  function iniciarQuiz(filtro) {
    estado.filtro = filtro || 'Todos';
    const base = seleccionarPreguntas();

    estado.preguntas = mezclar(base).map((pregunta) => {
      const opciones = mezclar(pregunta.opciones.map((texto, indice) => ({
        texto,
        correcta: indice === pregunta.correcta,
      })));
      return {
        ...pregunta,
        opciones: opciones.map((opcion) => opcion.texto),
        correcta: opciones.findIndex((opcion) => opcion.correcta),
      };
    });
    estado.indice = 0;
    estado.aciertos = 0;
    estado.respondida = false;
    estado.porNivel = {};
    estado.falladas = [];

    $$('.filtro').forEach((boton) => {
      boton.classList.toggle('activo', boton.dataset.nivel === estado.filtro);
    });
    renderizarPregunta();
  }

  function actualizarMarcador() {
    $('#marcador').innerHTML = 'Aciertos: <b>' + estado.aciertos + '</b>';
    const total = estado.preguntas.length || 1;
    const avance = Math.round((estado.indice / total) * 100);
    $('#barra-progreso').style.width = avance + '%';
    const barra = $('.barra');
    barra.setAttribute('aria-valuenow', String(avance));
  }

  function renderizarPregunta() {
    const contenedor = $('#quiz');
    actualizarMarcador();

    if (!estado.preguntas.length) {
      contenedor.innerHTML = '<div class="pregunta-card"><p class="vacio">No hay preguntas para este nivel.</p></div>';
      return;
    }

    if (estado.indice >= estado.preguntas.length) {
      renderizarResultado();
      return;
    }

    const pregunta = estado.preguntas[estado.indice];
    estado.respondida = false;

    contenedor.innerHTML =
      '<div class="pregunta-card">' +
        '<div class="pregunta-meta">' +
          '<span class="nivel ' + esc(pregunta.nivel.toLowerCase()) + '">' + esc(pregunta.nivel) + '</span>' +
          '<span class="pregunta-num">Pregunta ' + (estado.indice + 1) + ' de ' + estado.preguntas.length + '</span>' +
          (pregunta.origen === 'complemento' ? '<span class="origen" title="Pregunta del material complementario">Complemento</span>' : '') +
        '</div>' +
        '<h2>' + esc(pregunta.pregunta) + '</h2>' +
        '<div class="opciones" id="opciones">' +
          pregunta.opciones.map((texto, indice) =>
            '<button class="opcion" data-indice="' + indice + '">' +
              '<span class="letra">' + (LETRAS[indice] || indice + 1) + '</span>' +
              '<span>' + esc(texto) + '</span>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<div class="feedback" id="feedback" aria-live="polite"></div>' +
        '<div class="quiz-pie">' +
          '<button class="btn primario oculto" id="siguiente">Siguiente pregunta →</button>' +
          '<button class="btn oculto" id="reiniciar">Reiniciar quiz</button>' +
        '</div>' +
      '</div>';

    $$('#opciones .opcion').forEach((boton) => {
      boton.addEventListener('click', () => responder(Number(boton.dataset.indice)));
    });
    $('#reiniciar').addEventListener('click', () => iniciarQuiz(estado.filtro));
    $('#siguiente').addEventListener('click', () => {
      estado.indice += 1;
      renderizarPregunta();
    });
  }

  function responder(indice) {
    if (estado.respondida) return;
    estado.respondida = true;

    const pregunta = estado.preguntas[estado.indice];
    const acierto = indice === pregunta.correcta;
    const botones = $$('#opciones .opcion');

    botones.forEach((boton, i) => {
      boton.disabled = true;
      if (i === pregunta.correcta) boton.classList.add('correcta');
      if (i === indice && !acierto) boton.classList.add('incorrecta');
      if (i === indice) boton.classList.add('elegida');
    });

    const nivel = pregunta.nivel;
    estado.porNivel[nivel] = estado.porNivel[nivel] || { aciertos: 0, total: 0 };
    estado.porNivel[nivel].total += 1;

    const feedback = $('#feedback');
    feedback.className = 'feedback visible ' + (acierto ? 'bien' : 'mal');
    if (acierto) {
      estado.aciertos += 1;
      estado.porNivel[nivel].aciertos += 1;
      feedback.innerHTML = '<strong>✔ Correcto</strong><p>' + esc(pregunta.explicacion) + '</p>';
    } else {
      estado.falladas.push(pregunta);
      feedback.innerHTML =
        '<strong>✘ Incorrecto</strong><p>La respuesta correcta es «' +
        esc(pregunta.opciones[pregunta.correcta]) + '».<br>' + esc(pregunta.explicacion) + '</p>';
    }

    actualizarMarcador();
    const siguiente = $('#siguiente');
    siguiente.textContent = estado.indice + 1 >= estado.preguntas.length
      ? 'Ver resultado →'
      : 'Siguiente pregunta →';
    siguiente.classList.remove('oculto');
    $('#reiniciar').classList.remove('oculto');
  }

  function renderizarResultado() {
    const total = estado.preguntas.length;
    const porcentaje = total ? Math.round((estado.aciertos / total) * 100) : 0;
    $('#barra-progreso').style.width = '100%';

    const emoji = porcentaje >= 90 ? '🏆' : porcentaje >= 70 ? '🎉' : porcentaje >= 50 ? '💪' : '📚';
    const mensaje = porcentaje >= 90
      ? 'Excelente dominio del tema.'
      : porcentaje >= 70
        ? 'Buen trabajo: repasa los puntos fallados.'
        : porcentaje >= 50
          ? 'Vas por buen camino; refuerza el glosario y el complemento.'
          : 'Vuelve al resumen, al complemento y al glosario antes de reintentar.';

    const desglose = Object.keys(estado.porNivel)
      .map((nivel) => {
        const datos = estado.porNivel[nivel];
        return '<div class="caja"><b>' + datos.aciertos + '/' + datos.total + '</b><span>' + esc(nivel) + '</span></div>';
      })
      .join('');

    const falladas = estado.falladas
      .map(
        (pregunta) =>
          '<details><summary>' +
          esc(pregunta.pregunta) +
          '</summary><p><strong>Respuesta correcta:</strong> ' +
          esc(pregunta.opciones[pregunta.correcta]) +
          '<br>' +
          esc(pregunta.explicacion) +
          '</p></details>'
      )
      .join('');

    $('#quiz').innerHTML =
      '<div class="pregunta-card resultado">' +
        '<div class="emoji">' + emoji + '</div>' +
        '<h2>' + (porcentaje >= 70 ? '¡Bien hecho!' : 'Sigue practicando') + '</h2>' +
        '<div class="puntaje">' + estado.aciertos + ' <small>de ' + total + '</small></div>' +
        '<p>' + porcentaje + '% de respuestas correctas. ' + mensaje + '</p>' +
        '<div class="desglose">' + desglose + '</div>' +
        '<div class="quiz-pie" style="justify-content:center; margin-top: 20px;">' +
          '<button class="btn primario" id="otra-vez">Reiniciar quiz</button>' +
          '<button class="btn" id="ir-glosario">Repasar glosario</button>' +
        '</div>' +
        (falladas
          ? '<div class="repaso-final"><h3 style="margin:0 0 4px;font-size:14px;color:var(--muted);text-transform:uppercase;letter-spacing:1px;">Para repasar</h3>' +
            falladas +
            '</div>'
          : '') +
      '</div>';

    $('#otra-vez').addEventListener('click', () => iniciarQuiz(estado.filtro));
    $('#ir-glosario').addEventListener('click', () => cambiarVista('glosario'));
  }

  function cambiarVista(nombre) {
    $$('.tab').forEach((tab) => tab.classList.toggle('activa', tab.dataset.vista === nombre));
    $$('.vista').forEach((vista) => vista.classList.toggle('activa', vista.id === 'vista-' + nombre));
    if (nombre === 'quiz' && !estado.preguntas.length) iniciarQuiz('Todos');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $$('.tab').forEach((tab) => tab.addEventListener('click', () => cambiarVista(tab.dataset.vista)));
  $$('.filtro').forEach((boton) => boton.addEventListener('click', () => iniciarQuiz(boton.dataset.nivel)));

  document.addEventListener('keydown', (evento) => {
    if (!$('#vista-quiz').classList.contains('activa')) return;
    if (evento.key >= '1' && evento.key <= '4' && !estado.respondida) {
      const boton = $$('#opciones .opcion')[Number(evento.key) - 1];
      if (boton) boton.click();
    }
    if ((evento.key === 'Enter' || evento.key === 'ArrowRight') && estado.respondida) {
      const siguiente = $('#siguiente');
      if (siguiente && !siguiente.classList.contains('oculto')) siguiente.click();
    }
  });

  iniciarQuiz('Todos');
</script>
</body>
</html>`;
}

module.exports = { generarAppHtml };
