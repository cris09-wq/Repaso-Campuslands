'use strict';

/**
 * materiales.js
 * ------------------------------------------------------------------
 * Orquesta la creación de los materiales de estudio a partir de
 * temp/clase-actual.json:
 *   - temp/pdf-template.html
 *   - guias-estudio/index.html (resumen + glosario + quiz)
 * ------------------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');

const {
  extraerDefiniciones,
  construirSecciones,
  construirResumen,
  construirEjercicios,
  construirQuiz,
  construirBancoQuiz,
} = require('./contenido');
const { construirComplemento } = require('./complemento');
const { generarPlantillaHtml } = require('./plantilla-pdf');
const { generarAppHtml } = require('./app-repaso');
const { nombrePdf } = require('./naming');

/**
 * Genera la plantilla del PDF y la app de repaso.
 * @param {object} data contenido de temp/clase-actual.json
 * @param {{root?: string}} opciones
 */
function generarMateriales(data, opciones = {}) {
  const root = opciones.root || path.resolve(__dirname, '..', '..');
  const tempDir = path.join(root, 'temp');
  const guiasDir = path.join(root, 'guias-estudio');

  const definiciones = extraerDefiniciones(data);
  const secciones = construirSecciones(data);
  const resumen = construirResumen(data, secciones);
  const ejercicios = construirEjercicios(data, definiciones);
  const complemento = construirComplemento(data, secciones);
  const preguntas = construirQuiz(data, definiciones, complemento.preguntas);
  const banco = construirBancoQuiz(data, definiciones, complemento.preguntas);

  const htmlPath = path.join(tempDir, 'pdf-template.html');
  const appPath = path.join(guiasDir, 'index.html');
  const pdfPath = path.join(guiasDir, nombrePdf(data.sesion));

  fs.mkdirSync(tempDir, { recursive: true });
  fs.mkdirSync(guiasDir, { recursive: true });

  fs.writeFileSync(
    htmlPath,
    generarPlantillaHtml({ data, definiciones, secciones, resumen, ejercicios, complemento }),
    'utf8'
  );

  fs.writeFileSync(
    appPath,
    generarAppHtml({ data, definiciones, secciones, resumen, preguntas, banco, complemento }),
    'utf8'
  );

  return {
    htmlPath,
    appPath,
    pdfPath,
    definiciones,
    secciones,
    resumen,
    ejercicios,
    complemento,
    preguntas,
    banco,
  };
}

module.exports = { generarMateriales };
