'use strict';

/**
 * contenido.js
 * ------------------------------------------------------------------
 * Utilidades para convertir temp/clase-actual.json en material de
 * estudio: resumen, glosario, secciones limpias, ejercicios y quiz.
 *
 * Todo el contenido sale del texto real de la sesión; no se inventan
 * temas. Las preguntas se construyen con definiciones y secciones que
 * aparecen en la clase.
 * ------------------------------------------------------------------
 */

const ARTICULO = /^(un|una|unos|unas|el|la|los|las|este|esta|estos|estas|dicho|dicha)\s+/i;

const TERMINO_INVALIDO =
  /^(ejemplo|ejemplos|soluci[oó]n|imagen|figura|tabla de contenido|tomado|tomada|fuente|nota|observaci[oó]n|importante|recuerda|ten en cuenta|siguientes|anterior|entre|por|para|cuando|adem[aá]s|tambi[eé]n|sin|como|donde|seg[uú]n|desde|hasta|sobre|esto|esta|estos|estas|todo|todos|toda|todas|cada|otro|otra|introducci[oó]n|conclusi[oó]n|resumen|objetivos?|contenido|definici[oó]n)\b/i;

/** Minúsculas, sin acentos y con espacios simples. */
function normalizar(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Clave para comparar términos sin depender del plural. */
function claveTermino(termino = '') {
  return normalizar(termino).replace(/\b(\w{4,})s\b/g, '$1');
}

/** Escapa un texto para insertarlo en HTML. */
function escaparHtml(texto = '') {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Limpia marcas de la plataforma y deja un texto legible. */
function limpiarTexto(texto = '') {
  return String(texto)
    .replace(/🖼️[^\n]*/g, ' ')
    .replace(/Tomado de[^\n]*/gi, ' ')
    .replace(/Tomada de[^\n]*/gi, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[“”"]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/(^|\s)•\s+/g, '$1\n• ')
    .trim();
}

/** Corta un texto en un límite de frase, sin cortar palabras. */
function recortar(texto = '', maximo = 300) {
  const limpio = String(texto).trim();
  if (limpio.length <= maximo) return limpio;
  const oraciones = limpio.split(/(?<=[.!?])\s+/);
  let salida = '';
  for (const oracion of oraciones) {
    if (salida && (salida + ' ' + oracion).length > maximo) break;
    salida += (salida ? ' ' : '') + oracion;
  }
  if (!salida) {
    const corte = limpio.slice(0, maximo);
    const espacio = corte.lastIndexOf(' ');
    salida = corte.slice(0, espacio > maximo * 0.6 ? espacio : maximo).trimEnd() + '…';
  }
  return salida;
}

/** Divide un texto en oraciones. */
function dividirOraciones(texto = '') {
  return limpiarTexto(texto)
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/)
    .map((oracion) => oracion.trim())
    .filter(Boolean);
}

/** Normaliza una definición extraída. */
function limpiarDefinicion(texto = '') {
  let definicion = String(texto)
    .replace(/^[•\-]\s*/, '')
    .replace(/[“”"]/g, '')
    .replace(/^(?:es|son)\s+definid[oa]s?\s+por[^:]*:\s*/i, '')
    .replace(/^(?:es|son)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  definicion = recortar(definicion, 290);
  if (!definicion) return '';
  return definicion.charAt(0).toUpperCase() + definicion.slice(1);
}

/** Añade una definición evitando duplicados y ruido. */
function agregarDefinicion(mapa, termino, definicion, seccion, maxPalabras = 5) {
  let terminoLimpio = String(termino || '')
    .replace(/[.,;:]+$/, '')
    .replace(ARTICULO, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (terminoLimpio) terminoLimpio = terminoLimpio.charAt(0).toUpperCase() + terminoLimpio.slice(1);

  const definicionLimpia = limpiarDefinicion(definicion);
  if (!terminoLimpio || terminoLimpio.length < 3 || terminoLimpio.length > 60) return;
  if (TERMINO_INVALIDO.test(terminoLimpio)) return;
  if (definicionLimpia.length < 20) return;
  if (terminoLimpio.split(/\s+/).length > maxPalabras) return;
  if (/^\d/.test(terminoLimpio)) return;
  if (/\b(es|son|fue|eran|representan|indica|consiste)\b/i.test(terminoLimpio)) return;
  if (/[,;:]| y | que /i.test(terminoLimpio)) return;

  const clave = claveTermino(terminoLimpio);
  if (!mapa.has(clave)) {
    mapa.set(clave, { termino: terminoLimpio, definicion: definicionLimpia, seccion });
  }
}

/**
 * Extrae definiciones del texto de la sesión.
 * @param {object} data contenido de temp/clase-actual.json
 * @returns {Array<{termino:string, definicion:string, seccion:string}>}
 */
function extraerDefiniciones(data) {
  const definiciones = new Map();

  for (const seccion of data.secciones || []) {
    const texto = limpiarTexto(seccion.texto || '');
    const lineas = texto.split('\n').map((linea) => linea.trim()).filter(Boolean);

    for (let i = 0; i < lineas.length; i += 1) {
      const linea = lineas[i].replace(/^•\s*/, '');

      // "Término. Definición" o "Término: definición"
      let coincidencia = linea.match(/^([A-ZÁÉÍÓÚÑ][^.:\n]{2,55})[.:]\s+(.{15,400})$/);
      if (coincidencia) {
        agregarDefinicion(definiciones, coincidencia[1], coincidencia[2], seccion.titulo);
        continue;
      }

      // "Término es/son ..."
      coincidencia = linea.match(/^([A-ZÁÉÍÓÚÑ][^.]{2,60}?)\s+(es|son)\s+(.{15,320})$/);
      if (coincidencia) {
        agregarDefinicion(
          definiciones,
          coincidencia[1],
          `${coincidencia[2]} ${coincidencia[3]}`,
          seccion.titulo
        );
        continue;
      }

      // "Término consiste en ..."
      coincidencia = linea.match(/^([A-ZÁÉÍÓÚÑ][^.]{2,60}?)\s+consiste en\s+(.{15,320})$/);
      if (coincidencia) {
        agregarDefinicion(definiciones, coincidencia[1], coincidencia[2], seccion.titulo, 8);
        continue;
      }

      // "Término se define como ..."
      coincidencia = linea.match(/^([A-ZÁÉÍÓÚÑ][^.]{2,60}?)\s+se define como\s+(.{15,320})$/);
      if (coincidencia) {
        agregarDefinicion(definiciones, coincidencia[1], coincidencia[2], seccion.titulo);
        continue;
      }

      // Encabezado corto seguido de su descripción
      const siguiente = lineas[i + 1];
      if (
        siguiente &&
        /^[A-ZÁÉÍÓÚÑ][^.:\n]{2,50}$/.test(linea) &&
        !/^\d/.test(linea) &&
        siguiente.length >= 25 &&
        !/^[A-ZÁÉÍÓÚÑ][^.:\n]{2,50}$/.test(siguiente) &&
        !/^•/.test(siguiente)
      ) {
        agregarDefinicion(definiciones, linea, siguiente, seccion.titulo, 5);
      }
    }
  }

  return [...definiciones.values()];
}

/** Detecta encabezados internos de la plataforma (numerados o títulos cortos). */
function esSubtitulo(linea) {
  const texto = String(linea || '').trim();
  if (!texto || texto.startsWith('•')) return false;
  if (texto.length > 85) return false;
  if (/[.:;!?]$/.test(texto)) return false;
  if (texto.split(/\s+/).length > 9) return false;
  if (!/^[A-ZÁÉÍÓÚÑ0-9]/.test(texto)) return false;

  // Encabezados numerados: «1.1.1 Definición de Bases de Datos».
  if (/^\d+(\.\d+)*\.?\s+\S/.test(texto)) return true;

  // Frases con verbos conjugados no son títulos.
  if (/\b(es|son|fue|fueron|eran|está|están|tiene|tienen|puede|pueden|consiste|permite|hace|hacen|existe|existen)\b/i.test(texto)) {
    return false;
  }

  // Título corto: «Entidades», «Tipos de relación», «Clave primaria».
  return texto.split(/\s+/).length <= 8;
}

/** Convierte el texto de una sección en párrafos, listas y subtítulos. */
function construirBloques(texto = '') {
  const lineas = limpiarTexto(texto)
    .split('\n')
    .map((linea) => linea.trim());

  const bloques = [];
  let parrafo = [];

  const cerrarParrafo = () => {
    if (!parrafo.length) return;
    bloques.push({ tipo: 'p', texto: parrafo.join(' ') });
    parrafo = [];
  };

  for (const linea of lineas) {
    // Una línea vacía cierra el párrafo: así se respetan los bloques
    // tal como aparecen en la plataforma.
    if (!linea) {
      cerrarParrafo();
      continue;
    }

    if (linea.startsWith('• ')) {
      cerrarParrafo();
      const item = linea.slice(2).trim();
      const ultimo = bloques[bloques.length - 1];
      if (ultimo && ultimo.tipo === 'lista') {
        ultimo.items.push(item);
      } else {
        bloques.push({ tipo: 'lista', items: [item] });
      }
      continue;
    }

    if (esSubtitulo(linea)) {
      cerrarParrafo();
      bloques.push({ tipo: 'subtitulo', texto: linea.replace(/^#+\s*/, '') });
      continue;
    }

    parrafo.push(linea);
  }
  cerrarParrafo();

  return bloques;
}

/** Devuelve las secciones con el texto ya limpio y estructurado. */
function construirSecciones(data) {
  return (data.secciones || []).map((seccion, indice) => ({
    indice: indice + 1,
    titulo: seccion.titulo,
    nivel: seccion.nivel || 1,
    bloques: construirBloques(seccion.texto || ''),
    codigo: (seccion.codigo || []).filter(Boolean),
    imagenes: (seccion.imagenes || []).filter((imagen) => /^https?:/i.test(imagen.src || '')),
  }));
}

/** Arma el resumen: introducción, temario e ideas por sección principal. */
function construirResumen(data, secciones) {
  const primera = secciones.find((seccion) => seccion.bloques.length);
  let intro = '';

  if (primera) {
    const texto = primera.bloques
      .filter((bloque) => bloque.tipo === 'p')
      .map((bloque) => bloque.texto)
      .join(' ');
    intro = recortar(texto, 620);
  }

  const temario = secciones.map((seccion) => ({
    titulo: seccion.titulo,
    nivel: seccion.nivel,
  }));

  const ideas = [];
  for (const seccion of secciones) {
    if (seccion.nivel !== 1) continue;
    const parrafo = seccion.bloques.find((bloque) => bloque.tipo === 'p');
    if (!parrafo) continue;
    const oracion = dividirOraciones(parrafo.texto)[0];
    if (oracion && oracion.length >= 40) {
      ideas.push({ titulo: seccion.titulo, texto: recortar(oracion, 240) });
    }
  }

  return { intro, temario, ideas };
}

/** Elige un elemento distinto de `usados`, rotando desde `inicio`. */
function elegir(candidatos, usados, inicio = 0) {
  if (!candidatos.length) return null;
  for (let salto = 0; salto < candidatos.length; salto += 1) {
    const item = candidatos[(inicio + salto) % candidatos.length];
    if (!usados.has(item)) {
      usados.add(item);
      return item;
    }
  }
  return candidatos[inicio % candidatos.length];
}

/** Genera los ejercicios prácticos con sus soluciones. */
function construirEjercicios(data, definiciones) {
  if (definiciones.length < 3) return [];

  const ejercicios = [];
  const usados = new Set();

  // 1. Definir conceptos con las propias palabras.
  const paraDefinir = [];
  for (let i = 0; i < definiciones.length && paraDefinir.length < 4; i += 1) {
    const item = elegir(definiciones, usados, i);
    if (item) paraDefinir.push(item);
  }

  ejercicios.push({
    titulo: 'Define con tus palabras',
    enunciado: `Explica brevemente qué significa cada uno de estos conceptos de la sesión: ${paraDefinir
      .map((item) => `«${item.termino}»`)
      .join(', ')}.`,
    solucion: paraDefinir
      .map((item) => `${item.termino}: ${item.definicion}`)
      .join('\n'),
  });

  // 2. Relacionar conceptos con definiciones.
  const paraRelacionar = [];
  for (let i = 0; i < definiciones.length && paraRelacionar.length < 5; i += 1) {
    const item = elegir(definiciones, usados, i + 2);
    if (item) paraRelacionar.push(item);
  }
  if (paraRelacionar.length >= 3) {
    const definicionesBarajadas = barajar(
      paraRelacionar.map((item) => item.definicion),
      11
    );
    const numeroDe = new Map(definicionesBarajadas.map((definicion, indice) => [definicion, indice + 1]));

    ejercicios.push({
      titulo: 'Relaciona concepto y definición',
      enunciado:
        'Asocia cada concepto de la columna A con la definición correcta de la columna B.\n' +
        `A) ${paraRelacionar.map((item) => item.termino).join(' · ')}\n` +
        `B) ${definicionesBarajadas
          .map((definicion, indice) => `${indice + 1}. ${recortar(definicion, 200)}`)
          .join('\n    ')}`,
      solucion: paraRelacionar
        .map((item) => `${item.termino} → ${numeroDe.get(item.definicion)}`)
        .join('\n'),
    });
  }

  // 3. Comparar dos conceptos de la misma sección.
  const porSeccion = new Map();
  for (const item of definiciones) {
    if (!porSeccion.has(item.seccion)) porSeccion.set(item.seccion, []);
    porSeccion.get(item.seccion).push(item);
  }
  const pareja = [...porSeccion.values()].find((items) => items.length >= 2);
  if (pareja) {
    const [a, b] = pareja.slice(0, 2);
    ejercicios.push({
      titulo: 'Compara los conceptos',
      enunciado: `Explica la diferencia entre «${a.termino}» y «${b.termino}», y menciona un ejemplo de uso para cada uno si la sesión lo permite.`,
      solucion:
        `${a.termino}: ${a.definicion}\n` +
        `${b.termino}: ${b.definicion}\n` +
        'Diferencia: cada concepto cumple una función distinta dentro del tema; revisa sus definiciones y la sección donde aparecen para justificar la respuesta.',
    });
  }

  return ejercicios;
}

// ---------------------------------------------------------------------------
// Generación del quiz
// ---------------------------------------------------------------------------

const APLICACIONES = [
  {
    patron: /^clave primaria$/i,
    pregunta:
      'En el diseño de una tabla, el atributo (o conjunto de atributos) que se elige para identificar de forma única cada fila se denomina:',
  },
  {
    patron: /^clave externa$/i,
    pregunta:
      'Un atributo que hace referencia a un atributo de otra tabla para establecer una relación se denomina:',
  },
  {
    patron: /^tupla$/i,
    pregunta: 'Una fila completa de una tabla, es decir, un registro, recibe el nombre de:',
  },
  {
    patron: /^atributos?$/i,
    pregunta: 'Una columna de una tabla, que describe una característica del registro, recibe el nombre de:',
  },
  {
    patron: /^null$/i,
    pregunta: 'El valor que indica que un dato es desconocido o que no existe se denomina:',
  },
  {
    patron: /^superclave$/i,
    pregunta:
      'Un conjunto de uno o varios atributos que, al unirlos, permite identificar de manera unívoca una fila se denomina:',
  },
  {
    patron: /^cardinalidad$/i,
    pregunta:
      'La cantidad de instancias de una entidad que pueden relacionarse con las instancias de otra entidad se denomina:',
  },
  {
    patron: /^entidades?$/i,
    pregunta:
      'Los objetos o conceptos del mundo real que son de interés para el sistema se denominan:',
  },
];

/** Barajado determinista para que el material sea estable entre ejecuciones. */
function barajar(lista, semilla = 1) {
  const copia = [...lista];
  let estado = semilla * 9301 + 49297;
  const aleatorio = () => {
    estado = (estado * 9301 + 49297) % 233280;
    return estado / 233280;
  };
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const COMODINES = ['Ninguna de las anteriores', 'No se menciona en la sesión'];

/** Crea cuatro opciones únicas con la correcta incluida. */
function armarOpciones(correcta, distractores, semilla = 1) {
  const opciones = [];
  const agregar = (valor) => {
    const limpio = String(valor || '').trim();
    if (!limpio) return;
    const clave = normalizar(limpio);
    if (opciones.some((opcion) => normalizar(opcion) === clave)) return;
    opciones.push(limpio);
  };

  agregar(correcta);
  for (const distractor of distractores) {
    if (opciones.length >= 4) break;
    agregar(distractor);
  }
  for (const comodin of COMODINES) {
    if (opciones.length >= 4) break;
    agregar(comodin);
  }

  const barajadas = barajar(opciones, semilla);
  return {
    opciones: barajadas,
    correcta: barajadas.findIndex((opcion) => normalizar(opcion) === normalizar(correcta)),
  };
}

/** Pregunta: dada una definición, elegir el término. */
function preguntaDefinicion(item, definiciones, nivel, semilla) {
  const distractores = definiciones
    .filter((otro) => claveTermino(otro.termino) !== claveTermino(item.termino))
    .map((otro) => otro.termino);
  const { opciones, correcta } = armarOpciones(item.termino, distractores, semilla);
  return {
    nivel,
    pregunta: `¿A qué concepto corresponde esta definición? «${recortar(item.definicion, 230)}»`,
    opciones,
    correcta,
    explicacion: `${item.termino}: ${item.definicion}`,
    seccion: item.seccion,
  };
}

/** Pregunta: dado un término, elegir su definición. */
function preguntaTermino(item, definiciones, nivel, semilla) {
  const distractores = definiciones
    .filter((otro) => claveTermino(otro.termino) !== claveTermino(item.termino))
    .map((otro) => recortar(otro.definicion, 190));
  const { opciones, correcta } = armarOpciones(recortar(item.definicion, 190), distractores, semilla);
  return {
    nivel,
    pregunta: `¿Qué describe mejor el concepto «${item.termino}»?`,
    opciones,
    correcta,
    explicacion: `${item.termino}: ${item.definicion}`,
    seccion: item.seccion,
  };
}

/** Pregunta: completar una definición con el término que falta. */
function preguntaCloze(item, definiciones, nivel, semilla) {
  const patron = new RegExp(item.termino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (!patron.test(item.definicion)) return null;

  const enunciado = item.definicion.replace(patron, '________');
  const distractores = definiciones
    .filter((otro) => claveTermino(otro.termino) !== claveTermino(item.termino))
    .map((otro) => otro.termino);
  const { opciones, correcta } = armarOpciones(item.termino, distractores, semilla);
  return {
    nivel,
    pregunta: `Completa la definición: «${recortar(enunciado, 250)}»`,
    opciones,
    correcta,
    explicacion: `${item.termino}: ${item.definicion}`,
    seccion: item.seccion,
  };
}

/** Pregunta: ubicar un concepto en la sección donde se explicó. */
function preguntaSeccion(item, secciones, nivel, semilla) {
  const titulos = secciones.map((seccion) => seccion.titulo);
  if (titulos.length < 2) return null;
  const distractores = titulos.filter((titulo) => titulo !== item.seccion);
  const { opciones, correcta } = armarOpciones(item.seccion, distractores, semilla);
  return {
    nivel,
    pregunta: `¿En qué sección de la sesión se explicó «${item.termino}»?`,
    opciones,
    correcta,
    explicacion: `«${item.termino}» apareció en la sección «${item.seccion}».`,
    seccion: item.seccion,
  };
}

/** Pregunta: ubicar una idea textual en su sección. */
function preguntaIdeaSeccion(seccion, secciones, nivel, semilla) {
  if (!seccion || !seccion.bloques.length) return null;
  const parrafo = seccion.bloques.find((bloque) => bloque.tipo === 'p');
  if (!parrafo) return null;
  const idea = dividirOraciones(parrafo.texto)[0];
  if (!idea || idea.length < 35) return null;

  const titulos = secciones.map((otro) => otro.titulo);
  const distractores = titulos.filter((titulo) => titulo !== seccion.titulo);
  const { opciones, correcta } = armarOpciones(seccion.titulo, distractores, semilla);
  return {
    nivel,
    pregunta: `¿En qué sección se trató la siguiente idea? «${recortar(idea, 220)}»`,
    opciones,
    correcta,
    explicacion: `La idea pertenece a la sección «${seccion.titulo}».`,
    seccion: seccion.titulo,
  };
}

/** Pregunta avanzada: detectar el par concepto–definición incorrecto. */
function preguntaParIncorrecto(definiciones, nivel, semilla, inicio = 0) {
  if (definiciones.length < 4) return null;
  const grupo = [];
  for (let i = 0; i < 4; i += 1) {
    grupo.push(definiciones[(inicio + i) % definiciones.length]);
  }

  const incorrecto = semilla % grupo.length;
  const opciones = grupo.map((item, indice) => {
    const definicion = indice === incorrecto ? grupo[(indice + 1) % grupo.length].definicion : item.definicion;
    return `${item.termino} — ${recortar(definicion, 150)}`;
  });

  const barajadas = barajar(opciones, semilla);
  const correcta = barajadas.findIndex((opcion) => opcion === opciones[incorrecto]);
  const item = grupo[incorrecto];
  const usado = grupo[(incorrecto + 1) % grupo.length];

  return {
    nivel,
    pregunta: '¿Cuál de estos pares concepto–definición es INCORRECTO?',
    opciones: barajadas,
    correcta,
    explicacion: `El par incorrecto mezcla «${item.termino}» con la definición de «${usado.termino}». La definición de «${item.termino}» es: ${item.definicion}`,
    seccion: item.seccion,
  };
}

/** Pregunta avanzada: elegir la afirmación correcta. */
function preguntaAfirmacionCorrecta(definiciones, nivel, semilla, inicio = 0) {
  if (definiciones.length < 4) return null;
  const grupo = [];
  for (let i = 0; i < 4; i += 1) {
    grupo.push(definiciones[(inicio + i) % definiciones.length]);
  }

  const opciones = grupo.map((item, indice) => {
    const definicion = indice === 0 ? item.definicion : grupo[(indice + 1) % grupo.length].definicion;
    return `${item.termino} — ${recortar(definicion, 150)}`;
  });

  const barajadas = barajar(opciones, semilla);
  const correcta = barajadas.findIndex((opcion) => opcion === opciones[0]);

  return {
    nivel,
    pregunta: '¿Cuál de estas afirmaciones es correcta?',
    opciones: barajadas,
    correcta,
    explicacion: `${grupo[0].termino}: ${grupo[0].definicion}`,
    seccion: grupo[0].seccion,
  };
}

/** Pregunta de aplicación: caso breve cuyo término se deduce de la definición. */
function preguntaAplicacion(item, definiciones, nivel, semilla) {
  const aplicacion = APLICACIONES.find((patron) => patron.patron.test(item.termino.trim()));
  if (!aplicacion) return null;

  const distractores = definiciones
    .filter((otro) => claveTermino(otro.termino) !== claveTermino(item.termino))
    .map((otro) => otro.termino);
  const { opciones, correcta } = armarOpciones(item.termino, distractores, semilla);

  return {
    nivel,
    pregunta: aplicacion.pregunta,
    opciones,
    correcta,
    explicacion: `${item.termino}: ${item.definicion}`,
    seccion: item.seccion,
  };
}

/**
 * Reúne todas las preguntas candidatas (sesión + complemento) por nivel.
 * @returns {{porNivel: object, porNivelComplemento: object}}
 */
function construirCandidatosQuiz(data, definiciones, preguntasComplemento = []) {
  const secciones = construirSecciones(data);
  const porNivel = { Básico: [], Intermedio: [], Avanzado: [] };

  // Básico: definición ↔ término.
  definiciones.forEach((item, indice) => {
    porNivel.Básico.push(
      indice % 2 === 0
        ? preguntaDefinicion(item, definiciones, 'Básico', indice + 1)
        : preguntaTermino(item, definiciones, 'Básico', indice + 1)
    );
  });

  // Intermedio: completar, ubicar en la sesión y reconocer definiciones.
  definiciones.forEach((item, indice) => {
    porNivel.Intermedio.push(preguntaCloze(item, definiciones, 'Intermedio', indice + 7));
    porNivel.Intermedio.push(preguntaSeccion(item, secciones, 'Intermedio', indice + 11));
  });
  definiciones.forEach((item, indice) => {
    porNivel.Intermedio.push(preguntaTermino(item, definiciones, 'Intermedio', indice + 17));
  });

  // Avanzado: aplicación, pares incorrectos, afirmaciones e ideas por sección.
  definiciones.forEach((item, indice) => {
    porNivel.Avanzado.push(preguntaAplicacion(item, definiciones, 'Avanzado', indice + 23));
  });
  for (let i = 0; i < Math.min(6, definiciones.length); i += 1) {
    porNivel.Avanzado.push(preguntaParIncorrecto(definiciones, 'Avanzado', i + 31, i));
    porNivel.Avanzado.push(preguntaAfirmacionCorrecta(definiciones, 'Avanzado', i + 37, i + 1));
  }
  secciones.forEach((seccion, indice) => {
    porNivel.Avanzado.push(preguntaIdeaSeccion(seccion, secciones, 'Avanzado', indice + 41));
  });

  // Respaldo para sesiones con pocas definiciones: ubicar ideas en su sección.
  secciones.forEach((seccion, indice) => {
    porNivel.Intermedio.push(preguntaIdeaSeccion(seccion, secciones, 'Intermedio', indice + 43));
    porNivel.Básico.push(preguntaIdeaSeccion(seccion, secciones, 'Básico', indice + 47));
  });

  // Preguntas del complemento agrupadas por nivel.
  const porNivelComplemento = { Básico: [], Intermedio: [], Avanzado: [] };
  for (const pregunta of preguntasComplemento || []) {
    if (!pregunta || !porNivelComplemento[pregunta.nivel]) continue;
    porNivelComplemento[pregunta.nivel].push(pregunta);
  }

  return { porNivel, porNivelComplemento };
}

/** Deja solo preguntas válidas y sin duplicados. */
function depurarPreguntas(lista) {
  const salida = [];
  const vistas = new Set();
  for (const pregunta of lista) {
    if (!pregunta) continue;
    if (!Array.isArray(pregunta.opciones) || pregunta.opciones.length < 2) continue;
    if (pregunta.correcta < 0) continue;
    const clave = `${pregunta.pregunta}|${pregunta.opciones.join('|')}`;
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    salida.push(pregunta);
  }
  return salida;
}

/**
 * Construye el banco completo de preguntas para que el quiz pueda variar
 * en cada intento. Incluye todas las candidatas de la sesión y del complemento.
 * @returns {Array<object>}
 */
function construirBancoQuiz(data, definiciones, preguntasComplemento = []) {
  const { porNivel, porNivelComplemento } = construirCandidatosQuiz(
    data,
    definiciones,
    preguntasComplemento
  );

  const banco = [];
  for (const nivel of ['Básico', 'Intermedio', 'Avanzado']) {
    const sesion = depurarPreguntas(porNivel[nivel]);
    const complemento = depurarPreguntas(porNivelComplemento[nivel]);
    const maximo = Math.max(sesion.length, complemento.length);
    for (let i = 0; i < maximo; i += 1) {
      if (complemento[i]) banco.push(complemento[i]);
      if (sesion[i]) banco.push(sesion[i]);
    }
  }

  return depurarPreguntas(banco);
}

/**
 * Construye 15 preguntas: 5 básicas, 5 intermedias y 5 avanzadas.
 * Mezcla preguntas de la sesión con las del complemento (cuando existen),
 * procurando 2 de la sesión y 3 del complemento por nivel.
 * @param {object} data contenido de temp/clase-actual.json
 * @param {Array<object>} definiciones definiciones extraídas
 * @param {Array<object>} preguntasComplemento preguntas del complemento
 * @returns {Array<object>}
 */
function construirQuiz(data, definiciones, preguntasComplemento = []) {
  const { porNivel, porNivelComplemento } = construirCandidatosQuiz(
    data,
    definiciones,
    preguntasComplemento
  );
  const preguntas = [];
  const vistas = new Set();

  const agregar = (pregunta) => {
    if (!pregunta) return false;
    if (!Array.isArray(pregunta.opciones) || pregunta.opciones.length < 2) return false;
    if (pregunta.correcta < 0) return false;
    const clave = `${pregunta.pregunta}|${pregunta.opciones.join('|')}`;
    if (vistas.has(clave)) return false;
    vistas.add(clave);
    preguntas.push(pregunta);
    return true;
  };

  // Patrón de mezcla: 2 de la sesión y 3 del complemento por nivel.
  const patron = ['sesion', 'complemento', 'complemento', 'sesion', 'complemento'];

  for (const nivel of ['Básico', 'Intermedio', 'Avanzado']) {
    const disponibles = {
      sesion: porNivel[nivel].filter(Boolean),
      complemento: porNivelComplemento[nivel],
    };
    const indices = { sesion: 0, complemento: 0 };
    let agregadas = 0;

    const tomar = (origen) => {
      const lista = disponibles[origen];
      while (indices[origen] < lista.length) {
        const pregunta = lista[indices[origen]];
        indices[origen] += 1;
        if (agregar(pregunta)) {
          agregadas += 1;
          return true;
        }
      }
      return false;
    };

    for (let paso = 0; agregadas < 5 && paso < 40; paso += 1) {
      if (!tomar(patron[paso % patron.length])) {
        // Si el origen del patrón se agotó, intenta con el otro.
        const alterno = patron[paso % patron.length] === 'sesion' ? 'complemento' : 'sesion';
        if (!tomar(alterno) && indices.sesion >= disponibles.sesion.length && indices.complemento >= disponibles.complemento.length) {
          break;
        }
      }
    }

    // Relleno por si la deduplicación dejó menos de 5.
    for (const origen of ['sesion', 'complemento']) {
      while (agregadas < 5 && indices[origen] < disponibles[origen].length) {
        if (!tomar(origen)) break;
      }
    }
  }

  // Relleno de emergencia: completa hasta 15 con lo que haya disponible.
  if (preguntas.length < 15) {
    const todos = [...porNivel.Básico, ...porNivel.Intermedio, ...porNivel.Avanzado];
    for (const pregunta of todos) {
      if (preguntas.length >= 15) break;
      agregar(pregunta);
    }
  }

  return preguntas;
}

module.exports = {
  normalizar,
  claveTermino,
  escaparHtml,
  limpiarTexto,
  recortar,
  dividirOraciones,
  extraerDefiniciones,
  construirBloques,
  construirSecciones,
  construirResumen,
  construirEjercicios,
  construirQuiz,
  construirBancoQuiz,
  barajar,
};
