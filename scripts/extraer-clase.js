#!/usr/bin/env node
'use strict';

/**
 * extraer-clase.js
 * ------------------------------------------------------------------
 * Entra al Portal Campers con las credenciales del .env (sin imprimirlas),
 * localiza la próxima sesión pendiente del curso, guarda todo el contenido
 * en temp/clase-actual.json y genera automáticamente:
 *   - temp/pdf-template.html
 *   - guias-estudio/<NN>-<titulo>.pdf
 *   - guias-estudio/index.html (resumen + glosario + quiz)
 *
 * Uso:
 *   node scripts/extraer-clase.js
 *   node scripts/extraer-clase.js --listar-cursos
 *   node scripts/extraer-clase.js --curso "JavaScript"
 *   node scripts/extraer-clase.js --curso 110
 *   node scripts/extraer-clase.js --sin-pdf        (omite el PDF)
 *   node scripts/extraer-clase.js --solo-extraer   (solo el JSON)
 *
 * Sin --curso toma el primer curso en desarrollo con progreso < 100%.
 * También se puede fijar un curso por defecto con CAMPUS_CURSO en el .env.
 * ------------------------------------------------------------------
 */

require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { generarMateriales } = require('./lib/materiales');
const { generarPdf } = require('./generar-pdf');

const ROOT = path.resolve(__dirname, '..');
const TEMP_DIR = path.join(ROOT, 'temp');
const GUIAS_DIR = path.join(ROOT, 'guias-estudio');
const JSON_PATH = path.join(TEMP_DIR, 'clase-actual.json');
const BASE_URL = 'https://estudiante-sangil.campuslands.com';

/** Lee el valor de un flag de línea de comandos: --flag valor */
function argValor(nombre) {
  const i = process.argv.indexOf(nombre);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

// Curso elegido por CLI o por .env (vacío = primer curso en desarrollo < 100%).
const CURSO_SOLICITADO = String(argValor('--curso') || process.env.CAMPUS_CURSO || '').trim();
const LISTAR_CURSOS = process.argv.includes('--listar-cursos');
const SOLO_EXTRAER = process.argv.includes('--solo-extraer');
const SIN_PDF = process.argv.includes('--sin-pdf');

const log = (msg) => console.log(`[avance] ${msg}`);

/** Verifica que las credenciales existan sin exponer su valor. */
function leerCredenciales() {
  const user = process.env.CAMPUS_USER;
  const pass = process.env.CAMPUS_PASS;
  if (!user || !pass) {
    throw new Error('Faltan CAMPUS_USER y/o CAMPUS_PASS en el archivo .env');
  }
  return { user, pass };
}

/** Marca un elemento encontrado por una función de navegador y devuelve su texto. */
async function marcarElemento(page, finder, attr = 'data-avance-target') {
  const resultado = await page.evaluate(`(() => {
    try {
      const el = (${finder.toString()})();
      if (!el) return null;
      el.setAttribute(${JSON.stringify(attr)}, '1');
      el.scrollIntoView({ block: 'center', inline: 'center' });
      return { texto: (el.innerText || '').replace(/\\n/g, ' | ').slice(0, 180) };
    } catch (error) {
      return null;
    }
  })()`);
  return resultado;
}

async function clicEnMarcado(page, attr = 'data-avance-target') {
  const selector = `[${attr}="1"]`;
  await page.locator(selector).first().click();
  await page.evaluate(
    (a) => document.querySelectorAll(`[${a}="1"]`).forEach((el) => el.removeAttribute(a)),
    attr
  );
}

/**
 * Genera la plantilla HTML, el PDF y la app de repaso.
 * No imprime credenciales: solo rutas y conteos.
 */
async function generarSalidas(data) {
  try {
    const materiales = generarMateriales(data);
    const porNivel = {
      Básico: materiales.preguntas.filter((p) => p.nivel === 'Básico').length,
      Intermedio: materiales.preguntas.filter((p) => p.nivel === 'Intermedio').length,
      Avanzado: materiales.preguntas.filter((p) => p.nivel === 'Avanzado').length,
    };
    log(`Preguntas del quiz: ${materiales.preguntas.length} (${porNivel.Básico} básicas, ${porNivel.Intermedio} intermedias, ${porNivel.Avanzado} avanzadas).`);
    const delComplemento = materiales.preguntas.filter((p) => p.origen === 'complemento').length;
    log(`Complemento: ${materiales.complemento.temas.length} temas, ${delComplemento} preguntas del quiz salen de ahí.`);

    if (
      materiales.preguntas.length < 15 ||
      porNivel.Básico < 5 ||
      porNivel.Intermedio < 5 ||
      porNivel.Avanzado < 5
    ) {
      log('AVISO: la sesión tenía poco contenido y el quiz no alcanzó 15 preguntas (5 por nivel). Revisa el texto extraído en temp/clase-actual.json.');
    }

    if (!SIN_PDF) {
      await generarPdf({ htmlPath: materiales.htmlPath, pdfPath: materiales.pdfPath });
    } else {
      log(`PDF omitido (--sin-pdf). Plantilla: ${materiales.htmlPath}`);
    }

    log(`Repaso interactivo: ${materiales.appPath}`);
    log(`Abre el repaso en el navegador: ${pathToFileURL(materiales.appPath).href}`);
  } catch (error) {
    console.error(`[avance] ERROR generando materiales: ${error.message}`);
    process.exitCode = 1;
  }
}

async function main() {
  const { user, pass } = leerCredenciales();

  fs.mkdirSync(TEMP_DIR, { recursive: true });

  let salidaFinal = null;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'es-CO',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  page.setDefaultNavigationTimeout(60000);

  try {
    // ---------------------------------------------------------------
    // 1. Login
    // ---------------------------------------------------------------
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });

    // La app hidrata de forma asíncrona: esperar a que aparezca el formulario
    // de contraseña (directo) o el botón que lo revela.
    await page.waitForFunction(
      () =>
        !!document.querySelector('input[type="password"]') ||
        [...document.querySelectorAll('button')].some((b) =>
          b.textContent.includes('Tengo una contraseña')
        ),
      undefined,
      { timeout: 45000 }
    );

    if ((await page.locator('input[type="password"]').count()) === 0) {
      await page.getByRole('button', { name: 'Tengo una contraseña' }).first().click();
      await page.locator('input[type="password"]').first().waitFor({ state: 'visible' });
    }

    const emailInput = page.locator('input[type="email"]').first();
    const campoEmail =
      (await emailInput.count()) > 0
        ? emailInput
        : page.getByPlaceholder(/example@email\.com/i).first();

    await campoEmail.fill(user);
    await page.locator('input[type="password"]').first().fill(pass);
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await page.waitForSelector('a[href="/cursos"]', { timeout: 45000 });
    log('Sesión iniciada correctamente.');

    // ---------------------------------------------------------------
    // 2. Cursos → pestaña Software
    // ---------------------------------------------------------------
    await page.locator('a[href="/cursos"]').first().click();
    await page.waitForURL('**/cursos', { timeout: 30000 });
    await page.getByText('Cursos en desarrollo', { exact: true }).first().waitFor();

    const tabSoftware = await marcarElemento(
      page,
      () => {
        const tabs = [...document.querySelectorAll('p')].filter(
          (p) => p.textContent.trim() === 'Software'
        );
        return tabs.find((p) => /cursor|cr-pointer/i.test(p.className)) || tabs[0] || null;
      },
      'data-avance-tab'
    );
    if (tabSoftware) {
      await clicEnMarcado(page, 'data-avance-tab');
      await page.waitForTimeout(600);
    }

    // ---------------------------------------------------------------
    // 3. Selección del curso
    //    - --curso <id>     → navega directo a /cursos/<id>/calendario
    //    - --curso <texto>  → busca la tarjeta por nombre (sin acentos)
    //    - sin --curso      → primer curso en desarrollo con progreso < 100%
    // ---------------------------------------------------------------
    let curso;

    if (/^\d+$/.test(CURSO_SOLICITADO)) {
      const id = Number.parseInt(CURSO_SOLICITADO, 10);
      log(`Curso por id: ${id}`);
      await page.goto(`${BASE_URL}/cursos/${id}/calendario`, { waitUntil: 'domcontentloaded' });
      curso = { titulo: `Curso ${id}`, progreso: null };
    } else {
      const resultado = await page.evaluate(
        ({ filtro, listar }) => {
          const norm = (s) =>
            String(s)
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .replace(/\s+/g, ' ')
              .trim();

          const porTitulo = new Map();

          for (const card of document.querySelectorAll('div.cursor-pointer')) {
            if (!card.querySelector('img.image-course')) continue;

            const texto = card.innerText || '';
            const lineas = texto.split('\n').map((s) => s.trim()).filter(Boolean);
            const match = texto.match(/(\d+(?:\.\d+)?)\s*%/);
            const titulo =
              lineas.find(
                (l) => l && !/^\d+(?:\.\d+)?%$/.test(l) && !/^CALIFICACI[OÓ]N$/i.test(l)
              ) || '';
            if (!titulo || titulo.length > 90) continue;

            const progreso = match ? Number.parseFloat(match[1]) : null;
            const clave = norm(titulo);
            const previo = porTitulo.get(clave);
            // La misma tarjeta puede aparecer con y sin progreso; preferimos
            // la que sí lo muestra.
            if (!previo || (previo.progreso === null && progreso !== null)) {
              porTitulo.set(clave, { titulo, progreso, card });
            }
          }

          const cursos = [...porTitulo.values()];

          if (listar) {
            return {
              listar: true,
              cursos: cursos.map(({ titulo, progreso }) => ({ titulo, progreso })),
            };
          }

          let elegido = null;
          if (filtro) {
            const f = norm(filtro);
            elegido =
              cursos.find((c) => norm(c.titulo) === f) ||
              cursos.find((c) => norm(c.titulo).includes(f)) ||
              null;
          } else {
            elegido = cursos.find((c) => c.progreso !== null && c.progreso < 100) || null;
          }

          if (!elegido) {
            return {
              elegido: null,
              cursos: cursos.map(({ titulo, progreso }) => ({ titulo, progreso })),
            };
          }

          elegido.card.setAttribute('data-avance-curso', '1');
          return { elegido: { titulo: elegido.titulo, progreso: elegido.progreso } };
        },
        { filtro: CURSO_SOLICITADO, listar: LISTAR_CURSOS }
      );

      if (LISTAR_CURSOS) {
        log('Cursos disponibles:');
        for (const c of resultado.cursos) {
          log(`  · ${c.titulo}${c.progreso !== null ? ` — ${c.progreso}%` : ' — sin progreso'}`);
        }
        return;
      }

      if (!resultado.elegido) {
        const lista = (resultado.cursos || [])
          .map((c) => `  · ${c.titulo}${c.progreso !== null ? ` (${c.progreso}%)` : ''}`)
          .join('\n');
        throw new Error(
          (CURSO_SOLICITADO
            ? `No se encontró un curso que coincida con "${CURSO_SOLICITADO}".`
            : 'No se encontró un curso en desarrollo con progreso < 100%.') +
            `\nCursos disponibles:\n${lista}`
        );
      }

      curso = resultado.elegido;
      log(
        `Curso: ${curso.titulo}${curso.progreso !== null ? ` (${curso.progreso}%)` : ''}`
      );

      await clicEnMarcado(page, 'data-avance-curso');
      await page.waitForURL(/\/cursos\/\d+\/calendario/, { timeout: 30000 });
    }

    await page.getByText('Sesiones del curso', { exact: true }).first().waitFor();

    // ---------------------------------------------------------------
    // 4. Detectar la primera sesión pendiente
    // ---------------------------------------------------------------
    const sesiones = await page.evaluate(() => {
      const header = [...document.querySelectorAll('p')].find(
        (p) => p.textContent.trim() === 'Sesiones del curso'
      );
      if (!header) return { error: 'No se encontró "Sesiones del curso".' };

      const scope = header.closest('div.vstack');
      if (!scope) return { error: 'No se encontró la lista de sesiones.' };

      const esVerde = (color) => {
        const m = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
        if (!m) return false;
        const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
        return g > 110 && g > r + 40 && g > b + 20;
      };

      const tieneCheckVerde = (row) => {
        if (
          row.querySelector(
            '[class*="check" i], [class*="success" i], [class*="complete" i], [class*="done" i], [class*="verified" i]'
          )
        ) {
          return true;
        }
        for (const el of row.querySelectorAll('svg, i, span')) {
          const cs = getComputedStyle(el);
          if (esVerde(cs.color) || esVerde(cs.fill) || esVerde(cs.stroke)) return true;
        }
        return false;
      };

      const bloques = [...scope.querySelectorAll('div.mb-6')];
      const lista = [];

      for (const bloque of bloques) {
        const encabezado = [...bloque.children].find((c) => c.tagName === 'P');
        const modulo = encabezado ? encabezado.textContent.trim() : '';
        if (!modulo) continue;

        for (const row of [...bloque.children]) {
          if (row.tagName !== 'DIV') continue;
          const lineas = row.innerText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          const num = lineas[0] && lineas[0].match(/^(\d+)\.$/);
          if (!num) continue;

          const tieneCalificar = [...row.querySelectorAll('button')].some((b) =>
            /calificar/i.test(b.textContent)
          );

          lista.push({
            numero: Number.parseInt(num[1], 10),
            titulo: lineas[1] || '',
            fecha: lineas.find((l) => /^(lun|mar|mi[eé]|jue|vie|s[aá]b|dom)\./i.test(l)) || '',
            hora: lineas.find((l) => /\d{1,2}:\d{2}\s*(am|pm)/i.test(l)) || '',
            duracion: lineas.find((l) => /^\d+(\.\d+)?\s*h$/i.test(l)) || '',
            modulo,
            tieneCalificar,
            tieneCheck: tieneCheckVerde(row),
            row,
          });
        }
      }

      const pendiente = lista.find((s) => !s.tieneCalificar && !s.tieneCheck);
      if (pendiente) pendiente.row.setAttribute('data-avance-sesion', '1');

      return {
        sesiones: lista.map(({ row, ...resto }) => resto),
        pendiente: pendiente
          ? {
              numero: pendiente.numero,
              titulo: pendiente.titulo,
              modulo: pendiente.modulo,
              fecha: pendiente.fecha,
              hora: pendiente.hora,
              duracion: pendiente.duracion,
            }
          : null,
      };
    });

    if (sesiones.error) throw new Error(sesiones.error);
    if (!sesiones.pendiente) throw new Error('No se encontró una sesión pendiente.');

    const pendiente = sesiones.pendiente;
    log(
      `Próxima sesión: ${pendiente.numero}. ${pendiente.titulo} — ${pendiente.fecha} ${pendiente.hora} (${pendiente.duracion})`
    );

    await clicEnMarcado(page, 'data-avance-sesion');
    await page.waitForURL(/\/cursos\/\d+\/calendario\/sesion\/\d+/, { timeout: 30000 });

    // ---------------------------------------------------------------
    // 5. Expandir acordeones / pestañas de la sesión
    // ---------------------------------------------------------------
    await page.waitForFunction(() => document.querySelectorAll('.ql-editor').length > 0);

    await page.evaluate(() => {
      document.querySelectorAll('.el-collapse-item__header').forEach((h) => {
        const activo = h.getAttribute('aria-expanded') === 'true' || h.classList.contains('is-active');
        if (!activo) {
          try {
            h.click();
          } catch (_) {
            /* ignorar */
          }
        }
      });
    });
    await page.waitForTimeout(600);

    // ---------------------------------------------------------------
    // 6. Extraer contenido estructurado
    // ---------------------------------------------------------------
    const contenido = await page.evaluate(() => {
      const limpiar = (texto) =>
        String(texto || '')
          .replace(/\u00a0/g, ' ')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/[ \t]{2,}/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

      // Extrae texto insertando saltos en elementos de bloque. Funciona
      // aunque el panel esté oculto (innerText pierde los saltos).
      const extraerTexto = (root) => {
        const BLOQUES = new Set([
          'P', 'DIV', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
          'TR', 'TABLE', 'BLOCKQUOTE', 'PRE',
        ]);
        let salida = '';
        const visitar = (nodo) => {
          if (nodo.nodeType === Node.TEXT_NODE) {
            salida += nodo.nodeValue;
            return;
          }
          if (nodo.nodeType !== Node.ELEMENT_NODE) return;
          const tag = nodo.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE') return;
          if (tag === 'BR') {
            salida += '\n';
            return;
          }
          const esBloque = BLOQUES.has(tag);
          if (esBloque) salida += '\n';
          if (tag === 'LI') salida += '• ';
          if (tag === 'TD' || tag === 'TH') salida += ' | ';
          for (const hijo of nodo.childNodes) visitar(hijo);
          if (esBloque) salida += '\n';
        };
        visitar(root);
        return salida;
      };

      const editores = [...document.querySelectorAll('.ql-editor')];
      const encabezados = [...document.querySelectorAll('p.f-24')];

      const secciones = [];
      const indicePorTitulo = new Map();

      for (const editor of editores) {
        let titulo = '';
        for (const h of encabezados) {
          if (h.compareDocumentPosition(editor) & Node.DOCUMENT_POSITION_FOLLOWING) {
            titulo = h.textContent.trim();
          }
        }
        if (!titulo) continue;

        const texto = limpiar(extraerTexto(editor));
        if (!texto) continue;

        const codigo = [];
        for (const bloque of editor.querySelectorAll('pre, .ql-code-block-container')) {
          const code = limpiar(extraerTexto(bloque));
          if (code) codigo.push(code);
        }

        const tablas = [...editor.querySelectorAll('table')].map((t) =>
          [...t.rows].map((fila) => [...fila.cells].map((celda) => limpiar(extraerTexto(celda))))
        );

        const imagenes = [...editor.querySelectorAll('img')]
          .map((img) => ({ src: img.src, alt: img.alt || '' }))
          .filter((img) => /^https?:/i.test(img.src));

        const numero = titulo.match(/^(\d+(?:\.\d+)*)/);
        const nivel = numero ? numero[1].split('.').length : 1;

        if (indicePorTitulo.has(titulo)) {
          const seccion = secciones[indicePorTitulo.get(titulo)];
          seccion.texto = limpiar(`${seccion.texto}\n\n${texto}`);
          seccion.codigo.push(...codigo);
          seccion.tablas.push(...tablas);
          seccion.imagenes.push(...imagenes);
          continue;
        }

        indicePorTitulo.set(titulo, secciones.length);
        secciones.push({ titulo, nivel, texto, codigo, tablas, imagenes });
      }

      return secciones;
    });

    if (!contenido.length) {
      throw new Error('No se pudo extraer el contenido de la sesión.');
    }

    const trainer = await page.evaluate(() => {
      const etiqueta = [...document.querySelectorAll('p')].find(
        (p) => p.textContent.trim() === 'Trainer del curso'
      );
      if (!etiqueta) return '';
      const ps = [...etiqueta.parentElement.querySelectorAll('p')];
      const i = ps.indexOf(etiqueta);
      return (ps[i + 1] && ps[i + 1].textContent.trim()) || '';
    });

    const textoCompleto = contenido
      .map((s) => `${s.titulo}\n${s.texto}`)
      .join('\n\n');

    const salida = {
      version: 1,
      generadoEn: new Date().toISOString(),
      curso,
      modulo: pendiente.modulo,
      sesion: {
        numero: pendiente.numero,
        titulo: pendiente.titulo,
        fecha: pendiente.fecha,
        hora: pendiente.hora,
        duracion: pendiente.duracion,
        url: page.url(),
      },
      trainer,
      totalSecciones: contenido.length,
      secciones: contenido,
      textoCompleto,
      sesionesDetectadas: sesiones.sesiones,
    };

    fs.writeFileSync(JSON_PATH, JSON.stringify(salida, null, 2), 'utf8');
    log(`Contenido extraído: ${contenido.length} secciones (${textoCompleto.length} caracteres).`);
    log(`JSON: ${JSON_PATH}`);

    // ---------------------------------------------------------------
    // 7. Limpiar guias-estudio para la nueva clase
    // ---------------------------------------------------------------
    if (!SOLO_EXTRAER) {
      fs.rmSync(GUIAS_DIR, { recursive: true, force: true });
      fs.mkdirSync(GUIAS_DIR, { recursive: true });
      log('Carpeta guias-estudio/ vaciada y lista.');
    }

    salidaFinal = salida;
  } catch (error) {
    try {
      fs.mkdirSync(TEMP_DIR, { recursive: true });
      await page.screenshot({ path: path.join(TEMP_DIR, 'error.png'), fullPage: false });
    } catch (_) {
      /* sin captura */
    }
    console.error(`[avance] ERROR: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }

  if (salidaFinal && !SOLO_EXTRAER) {
    await generarSalidas(salidaFinal);
  }
}

main();
