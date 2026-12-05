---
description: Extrae la próxima clase de Campuslands y genera guía PDF + app de repaso
---

Ejecuta el flujo completo de preparación de la próxima clase de Campuslands.
No pidas confirmación entre pasos. No imprimas ni muestres los valores de
`CAMPUS_USER` / `CAMPUS_PASS`: el script los lee de `.env`.

## 1. Generar todo con un comando

Si el usuario escribió un curso después de `/avance` (por ejemplo
`/avance JavaScript` o `/avance 110`), ejecuta:

```
node scripts/extraer-clase.js --curso "$ARGUMENTS"
```

Si no escribió nada, ejecuta:

```
node scripts/extraer-clase.js
```

Ese único comando hace todo el flujo:

1. Login en el Portal Campers.
2. Detección de la próxima sesión pendiente.
3. Extracción a `temp/clase-actual.json`.
4. Generación de `temp/pdf-template.html`.
5. Generación de `guias-estudio/<NN>-<titulo>.pdf`.
6. Generación de `guias-estudio/index.html` (resumen + glosario + complemento +
   quiz de 15 preguntas: 5 básicas, 5 intermedias y 5 avanzadas).

Al terminar imprime las rutas y el enlace `file:///...` del repaso.

Si el comando falla:

- Muestra el mensaje de error (incluye la lista de cursos disponibles).
- Revisa `temp/error.png` si existe.
- Detente y explica qué selector o paso falló. No inventes contenido.
- Si falla solo el PDF, la app y el JSON pueden seguir existiendo; indícalo.

## 2. Verificar la salida

1. Confirma que existan:
   - `temp/clase-actual.json`
   - `temp/pdf-template.html`
   - el PDF en `guias-estudio/`
   - `guias-estudio/index.html`
2. Lee la línea `[avance] Preguntas del quiz: ...` de la terminal. Si generó
   menos de 15, avísame y revisa si la sesión tenía poco texto.
3. No reescribas los HTML generados a mano. Si hace falta mejorar el material,
   edita los generadores de `scripts/lib/` y vuelve a ejecutar el script.

## 3. Cierre

- Abre `guias-estudio/index.html` en mi navegador (Windows: `Start-Process` o
  `start ""`).
- Reporta:
  - Ruta exacta del PDF.
  - Ruta exacta y enlace `file:///...` de `guias-estudio/index.html`.
  - Curso, sesión, fecha/hora y trainer.
  - Resumen de 3 líneas de la clase.
  - Cantidad de preguntas del quiz por nivel.
