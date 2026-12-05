# Campus Avance

Automatiza la preparación de tus clases de Campuslands: entra al Portal
Campers, detecta la próxima sesión pendiente de un curso, extrae todo su
contenido y genera una guía de estudio en PDF y una app web de repaso con quiz
interactivo. Todo con un solo comando; OpenCode es opcional.

> Guía paso a paso para instalar y para el uso del día a día: **[docs/guia-uso.md](docs/guia-uso.md)**.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (probado con Node 24).
- npm (viene con Node).
- Git.
- Una cuenta activa en el Portal Campers de Campuslands.

## 1. Clonar e instalar

```bash
git clone <URL-DEL-REPOSITORIO> campus-avance
cd campus-avance
npm install
npx playwright install chromium
```

`npx playwright install chromium` descarga el navegador que usa el scraper
(solo la primera vez, ~120 MB). En Linux, si faltan librerías del sistema:

```bash
npx playwright install --with-deps chromium
```

## 2. Configurar las credenciales

Copia el archivo de ejemplo y completa tus datos:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Edita `.env`:

```dotenv
CAMPUS_USER=tu-correo@campuslands.com
CAMPUS_PASS=tu-contraseña
```

Reglas importantes:

- `.env` está en `.gitignore`: **nunca** se sube al repositorio.
- No compartas ni imprimas el contenido de `.env`.
- Opcionalmente puedes fijar un curso por defecto:

```dotenv
CAMPUS_CURSO=Introducción al Backend y Bases de Datos
```

## 3. Generar la siguiente clase

Con un solo comando se hace todo: extrae la próxima sesión, crea la plantilla,
genera el PDF y arma la app de repaso con el quiz.

```bash
# Primer curso en desarrollo con progreso < 100%
node src/extraer-clase.js

# Ver todos los cursos detectados (nombre y progreso)
node src/extraer-clase.js --listar-cursos

# Elegir un curso por nombre (basta un fragmento, sin importar acentos)
node src/extraer-clase.js --curso "Bases de Datos"

# Elegir un curso por id (el número de /cursos/<id>/calendario)
node src/extraer-clase.js --curso 110

# Variantes útiles
node src/extraer-clase.js --sin-pdf        # omite el PDF
node src/extraer-clase.js --solo-extraer   # solo temp/clase-actual.json
```

Al terminar verás en la terminal las rutas y el enlace directo al repaso:

```text
[avance] Preguntas del quiz: 15 (5 básicas, 5 intermedias, 5 avanzadas).
[avance] PDF generado: ...\output\02-introduccion-a-bases-de-datos.pdf
[avance] Repaso interactivo: ...\output\index.html
[avance] Abre el repaso en el navegador: file:///.../output/index.html
```

Copia ese enlace `file:///...` en el navegador (o abre el archivo directamente).

### Atajo con OpenCode (opcional)

Si usas OpenCode, también puedes ejecutar:

```text
/avance
/avance JavaScript
/avance 110
```

El comando corre el mismo script y abre la app; no es obligatorio para generar
el material.

Si conoces el id del curso, puedes verlo en la URL al abrirlo:
`https://estudiante-sangil.campuslands.com/cursos/110/calendario`.

### ¿Cómo elige la “clase que sigue”?

Recorre las sesiones del curso en orden y toma la primera que:

- no tiene el ícono verde de completada, y
- no muestra el botón **“Calificar”**.

No usa la fecha del sistema: así funciona aunque la clase esté adelantada o
atrasada.

## 4. Regenerar solo el PDF

```bash
node src/generar-pdf.js
```

Toma `temp/pdf-template.html` y crea
`output/<numero>-<titulo-kebab-case>.pdf`. El nombre se calcula desde
`temp/clase-actual.json`; no hace falta renombrar.

## Estructura

```text
.env.example                  # plantilla de credenciales (sí se sube)
.env                          # tus credenciales reales (ignorado por git)
AGENTS.md                     # reglas del proyecto para OpenCode
README.md                     # guía para clonar e instalar
docs/
  guia-uso.md                 # guía paso a paso (primera vez + uso diario)
src/
  extraer-clase.js            # login + scraping + genera todos los materiales
  generar-pdf.js              # HTML -> PDF con Playwright
  lib/
    contenido.js              # resumen, glosario, ejercicios y quiz
    complemento.js            # material adicional + preguntas extra
    plantilla-pdf.js          # HTML de la guía imprimible
    app-repaso.js             # HTML de la app de repaso
    materiales.js             # orquesta la generación
    naming.js                 # kebab-case y nombre del PDF
temp/                         # artefactos intermedios (ignorado por git)
  clase-actual.json
  pdf-template.html
  error.png                   # captura si falla el scraping
output/                       # materiales generados (se vacía en cada extracción)
  <NN>-<titulo>.pdf           # guía de la clase
  index.html                  # resumen + glosario + complemento + quiz
.opencode/commands/avance.md  # comando /avance (opcional)
```

## Notas

- `output/` se vacía al final de cada extracción exitosa para no mezclar
  clases. Guarda una copia si quieres conservar guías anteriores.
- El quiz tiene 15 preguntas (5 básicas, 5 intermedias y 5 avanzadas). Se arman
  con las definiciones y secciones reales de la sesión y con la pestaña
  **Complemento**, que amplía el tema con contexto, ejemplos, SQL y buenas
  prácticas. Cada intento se arma desde un banco más amplio, así que al
  reiniciar cambian tanto las preguntas como las opciones. Si una clase tuviera
  muy poco texto, el script puede generar menos preguntas y lo advierte en
  consola.
- Las imágenes de la sesión se incluyen en la guía y en la app cuando la
  plataforma las expone con una URL pública.
- El portal usado está fijado en `src/extraer-clase.js`
  (`https://estudiante-sangil.campuslands.com`). Para otra sede, cambia
  `BASE_URL`.
- Si el portal cambia su HTML, los selectores pueden fallar. Revisa
  `temp/error.png` y ajusta los selectores en `src/extraer-clase.js`.
- El PDF se genera con Chromium en modo headless, sin depender de Chrome
  instalado en el sistema.

## Seguridad

- Las credenciales solo se leen desde `.env` y nunca se imprimen.
- `.gitignore` excluye `.env`, `node_modules/`, `temp/` y `output/`.
- Antes de publicar el repositorio, verifica con `git status` que `.env` no
  aparezca.
