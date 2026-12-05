#!/usr/bin/env node
'use strict';

/**
 * generar-pdf.js
 * ------------------------------------------------------------------
 * Convierte una plantilla HTML en PDF con Playwright (Chromium).
 *
 * Uso:
 *   node scripts/generar-pdf.js
 *   node scripts/generar-pdf.js temp/pdf-template.html
 *   node scripts/generar-pdf.js temp/pdf-template.html guias-estudio/02-mi-clase.pdf
 *
 * Sin argumentos toma temp/pdf-template.html y deriva el nombre del PDF
 * a partir de temp/clase-actual.json. También se puede usar como módulo:
 *   const { generarPdf } = require('./generar-pdf');
 *   await generarPdf({ htmlPath, pdfPath });
 * ------------------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { nombrePdf } = require('./lib/naming');

const ROOT = path.resolve(__dirname, '..');

function resolverRutas() {
  const htmlPath = path.resolve(
    ROOT,
    process.argv[2] || path.join('temp', 'pdf-template.html')
  );

  let pdfPath;
  if (process.argv[3]) {
    pdfPath = path.resolve(ROOT, process.argv[3]);
  } else {
    const dataPath = path.join(ROOT, 'temp', 'clase-actual.json');
    if (!fs.existsSync(dataPath)) {
      throw new Error(
        'No hay temp/clase-actual.json. Ejecuta primero: node scripts/extraer-clase.js'
      );
    }
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    pdfPath = path.join(ROOT, 'guias-estudio', nombrePdf(data.sesion));
  }

  return { htmlPath, pdfPath };
}

/**
 * Genera un PDF a partir de un HTML.
 * @param {{htmlPath: string, pdfPath: string}} rutas
 */
async function generarPdf({ htmlPath, pdfPath }) {
  if (!htmlPath || !pdfPath) {
    throw new Error('Faltan las rutas del HTML y del PDF.');
  }
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`No existe la plantilla HTML: ${htmlPath}`);
  }

  fs.mkdirSync(path.dirname(pdfPath), { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load', timeout: 60000 });
    await page.emulateMedia({ media: 'print' });

    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
    });
  } finally {
    await browser.close();
  }

  const stats = fs.statSync(pdfPath);
  console.log(`[avance] PDF generado: ${pdfPath}`);
  console.log(`[avance] Tamaño: ${(stats.size / 1024).toFixed(1)} KB`);
  return pdfPath;
}

async function main() {
  const rutas = resolverRutas();
  await generarPdf(rutas);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`[avance] ERROR: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { generarPdf, resolverRutas };
