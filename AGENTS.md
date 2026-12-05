# Campus Avance — Preparación automática de clases

Proyecto local para automatizar la preparación de las clases de Campuslands:
extrae la próxima sesión pendiente del Portal Campers, genera una guía de
estudio en PDF y una app web de repaso con quiz interactivo.

## Estructura

```
.env                          # CAMPUS_USER / CAMPUS_PASS (nunca se imprime)
.env.example                  # plantilla de credenciales (sí se versiona)
.gitignore
package.json
README.md                     # guía para clonar e instalar
GUIA-USO.md                   # guía paso a paso (primera vez + uso diario)
scripts/
  extraer-clase.js            # login + sesión + scraping + genera todo
  generar-pdf.js              # HTML -> PDF con Playwright
  lib/
    naming.js                 # kebab-case y nombre del PDF
    contenido.js              # resumen, glosario, ejercicios y quiz
    complemento.js            # material adicional + preguntas extra
    plantilla-pdf.js          # HTML de la guía imprimible
    app-repaso.js             # HTML de la app (resumen, complemento y quiz)
    materiales.js             # orquesta plantilla + app
temp/                         # artefactos intermedios (ignorado por git)
  clase-actual.json           # contenido estructurado de la sesión
  pdf-template.html           # plantilla usada para el PDF
  error.png                   # captura de depuración si falla el scraping
guias-estudio/                # se vacía en cada extracción
  <NN>-<titulo>.pdf           # guía de la clase
  index.html                  # resumen + quiz interactivo (un solo archivo)
.opencode/commands/avance.md  # comando /avance
```

## Comandos

```bash
npm install                      # dependencias
npx playwright install chromium  # navegador (solo la primera vez)
node scripts/extraer-clase.js    # extrae Y genera PDF + app de repaso
node scripts/extraer-clase.js --listar-cursos          # ver cursos y progreso
node scripts/extraer-clase.js --curso "Bases de Datos" # elegir otro curso por nombre
node scripts/extraer-clase.js --curso 110              # elegir otro curso por id
node scripts/extraer-clase.js --sin-pdf                # solo plantilla + app
node scripts/extraer-clase.js --solo-extraer           # solo JSON (depuración)
node scripts/generar-pdf.js      # regenera el PDF desde temp/pdf-template.html
/avance                          # flujo completo (OpenCode)
/avance JavaScript               # flujo completo para otro curso
```

## Reglas del proyecto

- **Secretos:** las credenciales viven en `.env`. Nunca imprimirlas, loguearlas
  ni incluirlas en archivos generados, capturas o mensajes. `.env.example` solo
  lleva valores de relleno.
- **Selección de curso:** sin `--curso` se usa el primer curso en desarrollo con
  progreso < 100%. Con `--curso "<texto>"` se busca por nombre (sin distinguir
  acentos) y con `--curso <id>` se navega directo a `/cursos/<id>/calendario`.
  `CAMPUS_CURSO` en `.env` fija el curso por defecto.
- **Fuente de verdad:** el resumen, el glosario y los apuntes salen de
  `temp/clase-actual.json` (texto real de la plataforma). No inventar temas en
  esas secciones.
- **Complemento:** `scripts/lib/complemento.js` añade una pestaña aparte con
  contexto, ejemplos, SQL y buenas prácticas que amplían la sesión. Siempre se
  marca como información adicional y no se mezcla con el resumen. Sus preguntas
  también entran al quiz (9 de 15 cuando hay complemento).
- **Generación automática:** `extraer-clase.js` crea el JSON, la plantilla, el
  PDF y la app de repaso sin necesidad de OpenCode. Las preguntas y ejercicios
  se construyen con definiciones, secciones reales y el complemento. El quiz
  usa un banco más amplio y en cada intento elige 15 preguntas (5 por nivel),
  así que al reiniciar cambian preguntas y opciones. Si el contenido no alcanza
  para 15 preguntas (5 por nivel), el script lo advierte; no inventar preguntas
  ni temas a mano sin avisar.
- **PDF:** se genera con Playwright en A4 y se nombra
  `<numero>-<titulo-kebab-case>.pdf` con 2 dígitos
  (ej. `02-introduccion-a-bases-de-datos.pdf`). No renombrar a mano.
- **Limpieza:** `extraer-clase.js` vacía `guias-estudio/` al terminar con éxito.
  No guardar archivos permanentes ahí.
- **Errores:** si el scraping falla, revisar `temp/error.png` y los selectores de
  `scripts/extraer-clase.js` antes de reintentar.
- **Idioma:** todas las guías y la app de repaso se escriben en español.

## Flujo `/avance`

1. `node scripts/extraer-clase.js` (o `--curso "<texto|id>"` si `/avance` trae
   argumentos, ej. `/avance JavaScript`). Ese único comando ya genera:
   `temp/clase-actual.json`, `temp/pdf-template.html`, el PDF y
   `guias-estudio/index.html`.
2. Revisar la salida: curso, sesión, preguntas por nivel, rutas del PDF y de la
   app. El script imprime el enlace `file:///...` del repaso.
3. Abrir `guias-estudio/index.html` en el navegador y reportar las rutas.
4. Solo si el usuario pide mejorar el material, editar los generadores de
   `scripts/lib/` y volver a ejecutar el script (no reescribir los HTML a mano).

## Instalación desde cero (clon nuevo)

1. `npm install`
2. `npx playwright install chromium`
3. Copiar `.env.example` a `.env` y completar credenciales.
4. `node scripts/extraer-clase.js --listar-cursos` para ver los cursos.
5. `/avance` (o `/avance <curso>`).

## Stack

- Node.js + Playwright (Chromium) + dotenv.
- HTML/CSS/JS puro para la app de repaso (sin dependencias externas).
- PDF generado con `page.pdf()` de Playwright (`preferCSSPageSize`).
- Quiz y ejercicios generados por reglas en `scripts/lib/contenido.js`.
