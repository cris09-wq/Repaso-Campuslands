'use strict';

/**
 * Utilidades de nombres para los artefactos generados.
 */

/** Convierte un texto a kebab-case sin acentos ni caracteres especiales. */
function kebabCase(input = '') {
  return String(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/** Rellena con cero a la izquierda hasta 2 dígitos. */
function pad2(value) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? String(n).padStart(2, '0') : '00';
}

/**
 * Nombre del PDF: <numero>-<titulo-sesion-kebab-case>.pdf
 * @param {{numero?:number|string, titulo?:string}} sesion
 */
function nombrePdf(sesion = {}) {
  return `${pad2(sesion.numero)}-${kebabCase(sesion.titulo || 'clase')}.pdf`;
}

module.exports = { kebabCase, pad2, nombrePdf };
