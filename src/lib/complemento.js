'use strict';

/**
 * complemento.js
 * ------------------------------------------------------------------
 * Construye la pestaña «Complemento»: material adicional que amplía
 * la sesión (contexto, ejemplos, SQL, buenas prácticas) y las
 * preguntas del quiz que salen de esos textos.
 *
 * El complemento se marca siempre como información adicional: no se
 * mezcla con el resumen ni se presenta como texto de la plataforma.
 * ------------------------------------------------------------------
 */

const { normalizar, barajar } = require('./contenido');

/** Crea cuatro opciones con la correcta incluida. */
function opcionesDe(correcta, distractores, semilla = 1) {
  const lista = [];
  const agregar = (valor) => {
    const limpio = String(valor || '').trim();
    if (!limpio) return;
    const clave = normalizar(limpio);
    if (lista.some((opcion) => normalizar(opcion) === clave)) return;
    lista.push(limpio);
  };

  agregar(correcta);
  for (const distractor of distractores) {
    if (lista.length >= 4) break;
    agregar(distractor);
  }
  if (lista.length < 4) {
    for (const comodin of ['Ninguna de las anteriores', 'No se menciona en el complemento']) {
      if (lista.length >= 4) break;
      agregar(comodin);
    }
  }

  const barajadas = barajar(lista, semilla);
  return {
    opciones: barajadas,
    correcta: barajadas.findIndex((opcion) => normalizar(opcion) === normalizar(correcta)),
  };
}

/** Convierte una definición de tema en una pregunta del quiz. */
function preguntaDeTema(tema, definicion, semilla) {
  const { opciones, correcta } = opcionesDe(
    definicion.correcta,
    definicion.distractores,
    semilla
  );
  return {
    nivel: definicion.nivel,
    pregunta: definicion.pregunta,
    opciones,
    correcta,
    explicacion: definicion.explicacion,
    origen: 'complemento',
    seccion: `Complemento · ${tema.titulo}`,
  };
}

// ---------------------------------------------------------------------------
// Temas del complemento (se activan según el contenido de la sesión)
// ---------------------------------------------------------------------------

const TEMAS = [
  {
    id: 'modelo-relacional',
    titulo: 'Del lenguaje cotidiano al modelo relacional',
    eyebrow: 'Contexto',
    claves: ['base de datos', 'modelo relacional', 'tupla', 'atributo', 'superclave', 'clave primaria', 'relación'],
    intro:
      'La sesión nombra tablas, filas y columnas. En el modelo relacional esos mismos objetos tienen nombres formales que conviene reconocer, porque aparecen en libros, documentación y entrevistas técnicas.',
    bloques: [
      {
        tipo: 'p',
        texto:
          'El modelo relacional fue propuesto por Edgar F. Codd en 1970. Su idea central es simple: guardar los datos en relaciones (tablas) y describir las conexiones entre ellas mediante valores compartidos, no mediante punteros físicos. De ahí nacen los términos formales que se usan hasta hoy.',
      },
      {
        tipo: 'lista',
        items: [
          'Relación (tabla): conjunto de datos organizado en filas y columnas con un nombre y una estructura fija.',
          'Tupla (fila o registro): un elemento concreto de la relación. Cada tupla tiene un valor por cada atributo.',
          'Atributo (columna): una propiedad de la relación. Su conjunto de valores posibles se llama dominio.',
          'Grado: cantidad de atributos de una relación. Una tabla con 4 columnas tiene grado 4.',
          'Cardinalidad (de la relación): cantidad de tuplas que contiene en un momento dado.',
          'Esquema: la definición estable de la tabla (nombre y atributos). Instancia: los datos que contiene ahora mismo.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Una clave candidata es cualquier atributo o combinación de atributos que identifica de forma única cada tupla. La clave primaria es la candidata que el diseñador elige como identificador oficial; las demás quedan como claves alternativas. Por eso una tabla puede tener varias claves candidatas, pero solo una clave primaria.',
      },
      {
        tipo: 'destacado',
        titulo: 'Ojo con la palabra «cardinalidad»',
        texto:
          'Se usa en dos sentidos: la cantidad de filas de una tabla y la cardinalidad de una relación (1:1, 1:N, N:M). El contexto indica cuál se está hablando.',
      },
    ],
    definiciones: [
      {
        nivel: 'Básico',
        pregunta: 'En el modelo relacional, el número de atributos (columnas) de una relación se denomina:',
        correcta: 'Grado',
        distractores: ['Cardinalidad', 'Dominio', 'Instancia'],
        explicacion:
          'El grado es la cantidad de atributos de la relación. La cardinalidad, en cambio, cuenta las tuplas (filas).',
      },
      {
        nivel: 'Básico',
        pregunta: 'La definición estable de una tabla (su nombre y sus columnas), sin contar los datos que contiene hoy, se llama:',
        correcta: 'Esquema',
        distractores: ['Instancia', 'Tupla', 'Superclave'],
        explicacion:
          'El esquema describe la estructura; la instancia son los datos concretos almacenados en un momento dado.',
      },
      {
        nivel: 'Intermedio',
        pregunta: 'Un atributo que podría identificar de forma única cada fila, pero que no fue elegido como identificador oficial, se denomina:',
        correcta: 'Clave candidata',
        distractores: ['Clave externa', 'Clave primaria', 'Atributo derivado'],
        explicacion:
          'Toda clave primaria fue antes una clave candidata. Las candidatas no elegidas quedan como claves alternativas.',
      },
    ],
  },
  {
    id: 'sql',
    titulo: 'SQL esencial: crear, insertar y consultar',
    eyebrow: 'Práctica',
    claves: ['base de datos', 'tabla', 'clave primaria', 'clave externa', 'sql', 'consulta', 'relación'],
    intro:
      'SQL (Structured Query Language) es el lenguaje estándar para trabajar con bases de datos relacionales. Estos ejemplos usan la misma idea de tabla, clave primaria y clave externa que viste en la sesión.',
    bloques: [
      {
        tipo: 'p',
        texto:
          'El lenguaje se agrupa en familias de instrucciones. Las más usadas al empezar son DDL (definir la estructura), DML (modificar los datos) y DQL (consultar).',
      },
      {
        tipo: 'lista',
        items: [
          'DDL — definición: CREATE, ALTER y DROP. Crean, cambian o eliminan tablas y otros objetos.',
          'DML — manipulación: INSERT, UPDATE y DELETE. Añaden, cambian o borran filas.',
          'DQL — consulta: SELECT. Lee datos y puede combinar varias tablas con JOIN.',
          'DCL — control: GRANT y REVOKE. Administran permisos de usuarios.',
        ],
      },
      {
        tipo: 'codigo',
        texto:
          'CREATE TABLE estudiantes (\n  id INTEGER PRIMARY KEY,\n  nombre VARCHAR(80) NOT NULL,\n  correo VARCHAR(120) UNIQUE\n);\n\nCREATE TABLE cursos (\n  id INTEGER PRIMARY KEY,\n  nombre VARCHAR(80) NOT NULL\n);\n\n-- Tabla intermedia: resuelve una relación N:M\nCREATE TABLE inscripciones (\n  estudiante_id INTEGER NOT NULL,\n  curso_id INTEGER NOT NULL,\n  PRIMARY KEY (estudiante_id, curso_id),\n  FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id),\n  FOREIGN KEY (curso_id) REFERENCES cursos(id)\n);',
      },
      {
        tipo: 'codigo',
        texto:
          "INSERT INTO estudiantes (id, nombre, correo)\nVALUES (1, 'Ana', 'ana@ejemplo.com');\n\nSELECT nombre, correo\nFROM estudiantes\nWHERE id = 1;\n\nSELECT e.nombre AS estudiante, c.nombre AS curso\nFROM inscripciones i\nJOIN estudiantes e ON e.id = i.estudiante_id\nJOIN cursos c ON c.id = i.curso_id;",
      },
      {
        tipo: 'destacado',
        titulo: 'El JOIN necesita una condición',
        texto:
          'La cláusula ON indica qué columnas se comparan. Sin ella, el motor combina cada fila con todas las demás y el resultado deja de tener sentido.',
      },
    ],
    definiciones: [
      {
        nivel: 'Básico',
        pregunta: '¿Qué familia de instrucciones SQL se usa para crear y modificar la estructura de las tablas?',
        correcta: 'DDL (Data Definition Language)',
        distractores: ['DML (Data Manipulation Language)', 'DQL (Data Query Language)', 'DCL (Data Control Language)'],
        explicacion:
          'DDL agrupa CREATE, ALTER y DROP. DML trabaja con los datos (INSERT, UPDATE, DELETE) y DQL con las consultas (SELECT).',
      },
      {
        nivel: 'Intermedio',
        pregunta: 'Para combinar filas de dos tablas usando la clave externa que las relaciona se utiliza:',
        correcta: 'JOIN … ON',
        distractores: ['ORDER BY', 'GROUP BY', 'DROP TABLE'],
        explicacion:
          'JOIN combina tablas y la cláusula ON indica la condición de comparación entre sus columnas.',
      },
      {
        nivel: 'Avanzado',
        pregunta: '¿Qué ocurre si ejecutas DELETE FROM estudiantes; sin cláusula WHERE?',
        correcta: 'Se eliminan todas las filas de la tabla, pero la tabla sigue existiendo',
        distractores: [
          'Se elimina la tabla completa con su estructura',
          'El motor rechaza la instrucción por seguridad',
          'Solo se elimina la primera fila',
        ],
        explicacion:
          'DELETE sin WHERE borra todas las filas. Para eliminar la estructura completa se usa DROP TABLE.',
      },
    ],
  },
  {
    id: 'integridad',
    titulo: 'Integridad: las reglas que protegen los datos',
    eyebrow: 'Buenas prácticas',
    claves: ['clave externa', 'clave primaria', 'null', 'integridad', 'atributo', 'tabla'],
    intro:
      'Una base de datos no solo guarda datos: también impone reglas para que sigan siendo coherentes. Estas reglas se declaran en el esquema y el motor las verifica en cada operación.',
    bloques: [
      {
        tipo: 'lista',
        items: [
          'Integridad de dominio: cada valor debe pertenecer al tipo y rango permitido (por ejemplo, una edad no puede ser negativa).',
          'Integridad de entidad: la clave primaria no puede ser NULL ni repetirse.',
          'Integridad referencial: una clave externa debe apuntar a una fila existente, o ser NULL si la relación es opcional.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Las restricciones habituales son PRIMARY KEY (identifica), UNIQUE (impide duplicados), NOT NULL (exige un valor), CHECK (valida una condición) y FOREIGN KEY (mantiene la referencia entre tablas).',
      },
      {
        tipo: 'p',
        texto:
          'NULL merece atención aparte: representa «desconocido» o «no existe», no es 0 ni una cadena vacía. Por eso NULL = NULL no devuelve verdadero; se compara con IS NULL o IS NOT NULL, y las funciones de agregación como SUM o AVG lo ignoran.',
      },
      {
        tipo: 'destacado',
        titulo: 'NULL no es un valor cualquiera',
        texto:
          'Si una columna debe tener siempre un dato, declárala NOT NULL. Dejarla opcional permite filas incompletas que después son difíciles de interpretar.',
      },
    ],
    definiciones: [
      {
        nivel: 'Intermedio',
        pregunta: 'La regla que impide que una clave externa apunte a una fila que no existe se llama:',
        correcta: 'Integridad referencial',
        distractores: ['Integridad de dominio', 'Integridad de entidad', 'Normalización'],
        explicacion:
          'La integridad referencial garantiza que cada referencia entre tablas apunte a una fila válida.',
      },
      {
        nivel: 'Avanzado',
        pregunta: '¿Qué sucede al intentar insertar NULL en una columna declarada NOT NULL?',
        correcta: 'El motor rechaza la operación con un error',
        distractores: [
          'Se guarda 0 en lugar de NULL',
          'Se guarda una cadena vacía',
          'La columna se marca como opcional automáticamente',
        ],
        explicacion:
          'NOT NULL es una restricción: la fila no se inserta ni se actualiza si el valor falta.',
      },
      {
        nivel: 'Avanzado',
        pregunta: '¿Por qué NULL = NULL no se evalúa como verdadero en SQL?',
        correcta: 'Porque NULL representa un valor desconocido y no se puede afirmar que dos desconocidos sean iguales',
        distractores: [
          'Porque NULL siempre vale 0',
          'Porque el motor compara solo textos',
          'Porque NULL solo existe en MySQL',
        ],
        explicacion:
          'La comparación con NULL produce un resultado desconocido; por eso se usa IS NULL o IS NOT NULL.',
      },
    ],
  },
  {
    id: 'normalizacion',
    titulo: 'Normalización en tres pasos',
    eyebrow: 'Diseño',
    claves: ['base de datos', 'tabla', 'atributo', 'clave primaria', 'relación', 'tupla'],
    intro:
      'Normalizar es organizar las tablas para reducir datos repetidos y evitar incoherencias al insertar, actualizar o borrar. Estas son las tres formas normales que más se piden al empezar.',
    bloques: [
      {
        tipo: 'lista',
        items: [
          'Primera forma normal (1FN): cada celda guarda un valor atómico. No se permiten listas ni varios datos separados por comas en una misma columna.',
          'Segunda forma normal (2FN): cumple 1FN y cada atributo que no es clave depende de toda la clave primaria, no de una parte de ella.',
          'Tercera forma normal (3FN): cumple 2FN y no hay dependencias transitivas; un atributo que no es clave no depende de otro atributo que tampoco es clave.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Ejemplo: en una tabla de ventas que repite el nombre y la dirección del cliente en cada fila, esos datos dependen del cliente y no de la venta. La solución es separar una tabla clientes y dejar en ventas solo la clave externa cliente_id.',
      },
      {
        tipo: 'p',
        texto:
          'Normalizar no es una regla absoluta. En sistemas de solo lectura y con muchas consultas se acepta desnormalizar de forma controlada para ganar velocidad, siempre documentando qué dato se duplica y cómo se mantiene sincronizado.',
      },
    ],
    definiciones: [
      {
        nivel: 'Básico',
        pregunta: '¿Qué exige la primera forma normal (1FN)?',
        correcta: 'Que cada celda contenga un valor atómico, sin listas ni valores múltiples',
        distractores: [
          'Que no existan claves externas',
          'Que todas las columnas sean de tipo texto',
          'Que cada tabla tenga exactamente una fila',
        ],
        explicacion:
          '1FN prohíbe grupos repetidos y listas dentro de una celda: cada intersección fila-columna guarda un solo valor.',
      },
      {
        nivel: 'Intermedio',
        pregunta: 'Una tabla está en segunda forma normal (2FN) cuando cumple 1FN y además:',
        correcta: 'Ningún atributo no clave depende solo de una parte de la clave primaria',
        distractores: [
          'No tiene claves externas',
          'Todas sus columnas son obligatorias',
          'Tiene una sola columna por tabla',
        ],
        explicacion:
          '2FN elimina las dependencias parciales: cada atributo no clave debe depender de la clave primaria completa.',
      },
      {
        nivel: 'Avanzado',
        pregunta: '¿Qué problema resuelve la tercera forma normal (3FN)?',
        correcta: 'Las dependencias transitivas entre atributos que no son clave',
        distractores: [
          'Los valores duplicados en una misma celda',
          'La falta de índices en las consultas',
          'Los permisos de usuario mal asignados',
        ],
        explicacion:
          '3FN exige que un atributo no clave no dependa de otro atributo no clave, evitando duplicidad y anomalías de actualización.',
      },
    ],
  },
  {
    id: 'cardinalidad',
    titulo: 'Cardinalidad y tablas intermedias con un caso real',
    eyebrow: 'Modelado',
    claves: ['cardinalidad', 'relación', 'entidades', 'tipos de relación', 'tabla'],
    intro:
      'La cardinalidad responde a una pregunta de diseño: ¿cuántas instancias de una entidad pueden relacionarse con las de otra? De esa respuesta depende dónde se coloca la clave externa.',
    bloques: [
      {
        tipo: 'lista',
        items: [
          'Uno a uno (1:1): cada fila de A se relaciona con una sola fila de B. La clave externa puede ir en cualquiera de las dos tablas y debe ser UNIQUE.',
          'Uno a muchos (1:N): una fila de A se relaciona con muchas de B, pero cada B pertenece a una sola A. La clave externa va en la tabla del lado «muchos».',
          'Muchos a muchos (N:M): muchas filas de A se relacionan con muchas de B. Se necesita una tabla intermedia con las claves externas de ambas.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Caso real: en una tienda, un cliente puede hacer muchas compras y cada compra pertenece a un solo cliente (1:N). La clave externa cliente_id va en la tabla compras. En cambio, una compra puede incluir muchos productos y un producto puede aparecer en muchas compras (N:M), así que se crea una tabla detalle_compra con compra_id, producto_id y la cantidad vendida.',
      },
      {
        tipo: 'p',
        texto:
          'La tabla intermedia no solo resuelve la relación: también es el lugar natural para guardar atributos propios de la relación, como la cantidad, la fecha de inscripción o el precio acordado en ese momento.',
      },
      {
        tipo: 'destacado',
        titulo: 'Regla práctica',
        texto:
          'Si necesitas guardar datos de la relación (no de las entidades), probablemente esa relación N:M necesita una tabla intermedia propia.',
      },
    ],
    definiciones: [
      {
        nivel: 'Intermedio',
        pregunta: 'En una relación uno a muchos (1:N), ¿en qué tabla se coloca la clave externa?',
        correcta: 'En la tabla del lado «muchos»',
        distractores: [
          'En la tabla del lado «uno»',
          'En una tabla intermedia obligatoria',
          'En ambas tablas a la vez',
        ],
        explicacion:
          'Cada fila del lado «muchos» apunta a una fila del lado «uno», por eso la clave externa vive en el lado «muchos».',
      },
      {
        nivel: 'Avanzado',
        pregunta: '¿Cómo se implementa una relación muchos a muchos (N:M) entre estudiantes y cursos?',
        correcta: 'Con una tabla intermedia que contiene las claves externas de ambas tablas',
        distractores: [
          'Con una clave externa en la tabla estudiantes',
          'Con una clave externa en la tabla cursos',
          'Duplicando las columnas de cursos dentro de estudiantes',
        ],
        explicacion:
          'La tabla intermedia (por ejemplo, inscripciones) guarda un par estudiante_id + curso_id por cada relación.',
      },
    ],
  },
  {
    id: 'errores',
    titulo: 'Errores frecuentes y buenas prácticas',
    eyebrow: 'Cierre',
    claves: ['base de datos', 'tabla', 'clave primaria', 'clave externa', 'atributo'],
    intro:
      'Estos tropiezos aparecen una y otra vez en los primeros diseños. Revisarlos antes de crear las tablas ahorra migraciones dolorosas después.',
    bloques: [
      {
        tipo: 'lista',
        items: [
          'Usar datos personales (cédula, correo) como clave primaria: cambian con el tiempo y arrastran actualizaciones por todas las tablas.',
          'No declarar las claves externas: la base de datos acepta referencias a filas inexistentes y los datos quedan huérfanos.',
          'Guardar varios valores en una celda: rompe 1FN y obliga a buscar texto dentro de un campo.',
          'Confundir NULL con 0 o con cadena vacía: cambia el significado de los datos y las comparaciones.',
          'Repetir datos del cliente en cada venta: genera redundancia y anomalías de actualización.',
          'Ejecutar UPDATE o DELETE sin WHERE: afecta a todas las filas de la tabla.',
        ],
      },
      {
        tipo: 'lista',
        items: [
          'Elige una clave primaria estable y sin significado de negocio (por ejemplo, un id numérico o UUID).',
          'Declara siempre las restricciones: PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE y CHECK.',
          'Usa nombres claros y consistentes para tablas y columnas.',
          'Crea índices en las columnas que usas para filtrar y en las claves externas.',
          'Agrupa operaciones relacionadas en transacciones para que se apliquen todas o ninguna.',
          'Haz copias de seguridad y prueba las migraciones en un entorno aparte.',
        ],
      },
      {
        tipo: 'destacado',
        titulo: 'Antes de dar una tabla por terminada',
        texto:
          'Pregúntate: ¿cada fila se puede identificar sin ambigüedad?, ¿cada celda tiene un solo valor?, ¿cada referencia apunta a algo que existe?',
      },
    ],
    definiciones: [
      {
        nivel: 'Básico',
        pregunta: '¿Qué restricción impide que se repita un valor en una columna, como un correo electrónico?',
        correcta: 'UNIQUE',
        distractores: ['NOT NULL', 'FOREIGN KEY', 'CHECK'],
        explicacion:
          'UNIQUE permite un solo valor repetido por columna (salvo NULL, según el motor); NOT NULL solo exige que el valor exista.',
      },
      {
        nivel: 'Avanzado',
        pregunta: '¿Por qué suele ser mala idea usar la cédula o el correo de una persona como clave primaria?',
        correcta: 'Porque son datos que pueden cambiar y obligan a actualizar todas las referencias',
        distractores: [
          'Porque ocupan demasiado espacio en disco',
          'Porque SQL no permite usar texto como clave',
          'Porque impiden crear claves externas',
        ],
        explicacion:
          'Una clave primaria debe ser estable. Los datos personales cambian y, si se usan como clave, hay que propagar la actualización a todas las tablas relacionadas.',
      },
    ],
  },
];

/** Temas genéricos cuando la sesión no coincide con ningún tema curado. */
function temasGenericos(secciones) {
  const titulos = secciones.map((seccion) => seccion.titulo).filter(Boolean);
  return [
    {
      id: 'metodo-estudio',
      titulo: 'Cómo aprovechar este material',
      eyebrow: 'Método',
      intro:
        'Esta sesión no tiene todavía un complemento temático específico. Mientras tanto, usa esta rutina para estudiar el contenido con mayor profundidad.',
      bloques: [
        {
          tipo: 'lista',
          items: [
            'Lee el resumen y explica cada idea en una frase propia, sin mirar el texto.',
            'Recorre las secciones y anota las palabras que no puedas definir; búscalas en el glosario.',
            'Resuelve los ejercicios antes de mirar las soluciones y compara tu respuesta con la definición.',
            'Haz el quiz dos veces: la segunda, sin volver al resumen, para comprobar qué quedó realmente.',
          ],
        },
        titulos.length
          ? {
              tipo: 'lista',
              items: titulos.map(
                (titulo) => `Tema por repasar: ${titulo}. Cierra el apartado y cuéntalo en voz alta en menos de un minuto.`
              ),
            }
          : { tipo: 'p', texto: 'Vuelve al resumen y al glosario antes de resolver el quiz.' },
      ],
      definiciones: [
        {
          nivel: 'Básico',
          pregunta: '¿Qué conviene hacer antes de resolver el quiz para comprobar que entendiste un tema?',
          correcta: 'Explicarlo con tus propias palabras sin mirar el texto',
          distractores: [
            'Leerlo una vez más en voz baja',
            'Copiarlo tal cual en un cuaderno',
            'Memorizar el orden de los párrafos',
          ],
          explicacion:
            'Explicar con palabras propias obliga a reconstruir la idea y revela los huecos de comprensión.',
        },
      ],
    },
  ];
}

/**
 * Construye el complemento a partir del texto de la sesión.
 * @param {object} data contenido de temp/clase-actual.json
 * @param {Array<object>} secciones secciones ya construidas
 * @returns {{disponible:boolean, intro:string, temas:Array, preguntas:Array}}
 */
function construirComplemento(data, secciones = []) {
  const texto = normalizar(
    [
      data && data.sesion ? data.sesion.titulo : '',
      ...(secciones || []).map((seccion) => `${seccion.titulo} ${seccion.bloques
        .map((bloque) => (bloque.tipo === 'lista' ? bloque.items.join(' ') : bloque.texto))
        .join(' ')}`),
    ].join(' ')
  );

  const puntuados = TEMAS.map((tema) => ({
    tema,
    puntos: tema.claves.filter((clave) => texto.includes(normalizar(clave))).length,
  }))
    .filter((item) => item.puntos >= 2)
    .sort((a, b) => b.puntos - a.puntos);

  const origen = puntuados.length ? puntuados.slice(0, 6).map((item) => item.tema) : temasGenericos(secciones);
  const esGenerico = !puntuados.length;

  const temas = origen.map((tema, indice) => ({
    id: tema.id,
    titulo: tema.titulo,
    eyebrow: tema.eyebrow,
    intro: tema.intro,
    bloques: tema.bloques,
    preguntas: (tema.definiciones || []).map((definicion, orden) =>
      preguntaDeTema(tema, definicion, indice * 17 + orden + 3)
    ),
  }));

  const preguntas = temas.flatMap((tema) => tema.preguntas);
  const intro = esGenerico
    ? 'Estos apuntes amplían la sesión con un método de estudio y preguntas guía. No sustituyen el contenido de la plataforma.'
    : 'Estos apuntes amplían la sesión con contexto, ejemplos y buenas prácticas que no están en el texto de la plataforma. Úsalos para entender el tema, no como si fueran parte de la clase.';

  return {
    disponible: temas.length > 0,
    generico: esGenerico,
    intro,
    temas,
    preguntas,
  };
}

module.exports = { construirComplemento };
