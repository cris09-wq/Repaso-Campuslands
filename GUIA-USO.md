# Guía de uso — Campus Avance

Este documento tiene dos partes:

- **Parte 1 — Primera vez:** qué hacer desde cero en una máquina nueva.
- **Parte 2 — Uso recurrente:** qué hacer cuando ya lo usaste antes y solo quieres generar la siguiente clase.

> Regla de oro: las credenciales viven en `.env` y **nunca** se comparten ni se suben a GitHub.

---

## Parte 1 — Primera vez (instalación desde cero)

### Paso 0 · Requisitos

Necesitas:

- Node.js 18 o superior (`node -v` para comprobarlo).
- npm (viene con Node).
- Git.
- Tu cuenta del Portal Campers de Campuslands.

### Paso 1 · Clonar el repositorio

```bash
git clone <URL-DEL-REPOSITORIO> campus-avance
cd campus-avance
```

### Paso 2 · Instalar dependencias

```bash
npm install
npx playwright install chromium
```

- `npm install` instala `playwright` y `dotenv`.
- `npx playwright install chromium` descarga el navegador que usa el scraper. Solo hace falta la primera vez (~120 MB).
- En Linux, si faltan librerías del sistema: `npx playwright install --with-deps chromium`.

### Paso 3 · Configurar las credenciales

Copia la plantilla:

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Abre `.env` y completa tus datos:

```dotenv
CAMPUS_USER=tu-correo@campuslands.com
CAMPUS_PASS=tu-contraseña
```

Opcional: fija un curso por defecto.

```dotenv
CAMPUS_CURSO=Introducción al Backend y Bases de Datos
```

> `.env` está ignorado por Git. No lo subas, no lo pegues en el chat y no lo compartas.

### Paso 4 · Comprobar que el login funciona

```bash
node scripts/extraer-clase.js --listar-cursos
```

Debe mostrar tus cursos con su progreso, por ejemplo:

```text
[avance] Cursos disponibles:
[avance]   · JavaScript — 100%
[avance]   · Introducción al Backend y Bases de Datos — 0%
```

Si esto falla, revisa la sección **Problemas comunes** al final.

### Paso 5 · Generar la primera clase

Abre una terminal en la carpeta del proyecto y ejecuta:

```bash
node scripts/extraer-clase.js
```

Ese único comando hace todo el flujo:

1. Entra al portal con tu cuenta.
2. Detecta la próxima sesión pendiente.
3. Extrae el contenido real a `temp/clase-actual.json`.
4. Genera `temp/pdf-template.html`.
5. Crea la guía PDF en `guias-estudio/`.
6. Crea `guias-estudio/index.html` con resumen, glosario, complemento y quiz de 15 preguntas.

Al terminar imprime las rutas y un enlace como este:

```text
[avance] Abre el repaso en el navegador: file:///C:/.../guias-estudio/index.html
```

Copia ese enlace en el navegador. Si quieres elegir otro curso:

```bash
node scripts/extraer-clase.js --curso "JavaScript"
node scripts/extraer-clase.js --curso 110
```

**Atajo opcional con OpenCode:** también puedes escribir `/avance`,
`/avance JavaScript` o `/avance 110`. El comando ejecuta el mismo script; no es
obligatorio para que funcione.

### Paso 6 · Revisar los resultados

Al terminar, abre:

- `guias-estudio/index.html` — resumen + glosario + complemento + quiz interactivo.
- `guias-estudio/<NN>-<titulo>.pdf` — guía de estudio en PDF.

El botón **Complemento** abre material adicional (contexto, ejemplos, SQL y
buenas prácticas) que amplía el tema sin mezclarse con el resumen de la
plataforma. Varias preguntas del quiz salen de ahí.

El número y el nombre del PDF se calculan solos desde la sesión. No los renombres a mano.

### Paso 7 · Entender qué se generó

| Archivo | Qué contiene |
|---|---|
| `temp/clase-actual.json` | Curso, módulo, sesión y todo el texto extraído. |
| `temp/pdf-template.html` | Plantilla intermedia usada para el PDF. |
| `guias-estudio/<NN>-<titulo>.pdf` | Guía de estudio final. |
| `guias-estudio/index.html` | App de repaso con resumen, glosario, complemento y quiz. |

---

## Parte 2 — Uso recurrente (ya está instalado)

### Flujo mental de 30 segundos

1. Abre una terminal en la carpeta del proyecto.
2. Ejecuta `node scripts/extraer-clase.js`.
3. Abre el enlace `file:///...` que aparece al final.

No necesitas reinstalar nada ni volver a configurar el `.env` (salvo que cambies de cuenta o borres la carpeta).

### Checklist rápido

```text
[ ] Estoy en la carpeta correcta (donde está package.json)
[ ] Ejecuté node scripts/extraer-clase.js
[ ] Revisé que no hubo errores en la terminal
[ ] Abrí el enlace file:///... de guias-estudio/index.html
[ ] Tengo el PDF en guias-estudio/
[ ] El quiz muestra 15 preguntas (5 básicas, 5 intermedias, 5 avanzadas)
[ ] Al reiniciar, cambian las preguntas y las opciones
[ ] El botón Complemento abre el material ampliado
```

### Comandos de referencia

```bash
# Generar la siguiente clase (hace todo: JSON, PDF y app)
node scripts/extraer-clase.js

# Elegir curso por nombre o por id
node scripts/extraer-clase.js --curso "Bases de Datos"
node scripts/extraer-clase.js --curso 110

# Ver cursos y progreso
node scripts/extraer-clase.js --listar-cursos
# o
npm run listar-cursos

# Variantes útiles
node scripts/extraer-clase.js --sin-pdf        # sin PDF (solo plantilla + app)
node scripts/extraer-clase.js --solo-extraer   # solo el JSON (depuración)

# Si ya existe temp/pdf-template.html, regenerar solo el PDF
node scripts/generar-pdf.js

# Atajo opcional en OpenCode (hace lo mismo)
/avance
/avance JavaScript
```

### ¿Cómo sé cuál es “la clase que sigue”?

El script recorre las sesiones del curso en orden y toma la primera que:

- no tiene el ícono verde de completada, y
- no muestra el botón **“Calificar”**.

No usa la fecha del computador, así que funciona aunque la clase esté adelantada o atrasada.

### ¿Y si quiero otro curso?

1. Mira los cursos disponibles:

   ```bash
   node scripts/extraer-clase.js --listar-cursos
   ```

2. Elige uno por nombre o por id:

   ```bash
   node scripts/extraer-clase.js --curso "JavaScript"
   node scripts/extraer-clase.js --curso 110
   ```

3. O pásalo directo a OpenCode (opcional):

   ```text
   /avance JavaScript
   ```

El id del curso es el número que aparece en la URL al abrirlo:
`https://estudiante-sangil.campuslands.com/cursos/110/calendario`.

### Recordatorios importantes

- **`guias-estudio/` se vacía** en cada extracción exitosa. Si quieres conservar una guía anterior, cópiala antes a otra carpeta.
- **No edites `.env` en el repositorio público.** Si cambias de cuenta, actualízalo solo en tu máquina.
- **No uses `git add .` sin revisar:** confirma que `.env` no aparezca en `git status`.
- El portal debe estar disponible; si está caído o cambió su diseño, el scraping puede fallar.
- Si el PDF no se genera, revisa que `temp/pdf-template.html` exista o vuelve a ejecutar el script completo.
- Las preguntas se arman con el contenido real de la sesión. Si el script avisa que generó menos de 15, la clase tenía poco texto o pocas definiciones.

### Problemas comunes

| Síntoma | Qué revisar |
|---|---|
| `Faltan CAMPUS_USER y/o CAMPUS_PASS` | Que `.env` exista y tenga las dos variables. |
| No aparece el formulario de login | Ejecuta `npx playwright install chromium`. |
| `No se encontró un curso...` | Usa `--listar-cursos` y copia el nombre exacto o el id. |
| `No se encontró una sesión pendiente` | Puede que el curso ya esté completo; prueba otro curso. |
| El scraping falla a medias | Revisa `temp/error.png` y los selectores de `scripts/extraer-clase.js`. |
| El PDF no existe | Ejecuta `node scripts/extraer-clase.js` completo. |
| El quiz no responde | Abre la consola del navegador y verifica que no haya errores de JavaScript. |
| El quiz tiene menos de 15 preguntas | La sesión tenía pocas definiciones; revisa la advertencia en la terminal. |

### Si te olvidaste de absolutamente todo

Haz solo esto:

```bash
cd ruta/a/campus-avance
node scripts/extraer-clase.js
```

Abre el enlace `file:///...` que aparece al final y listo. No necesitas OpenCode
ni acordarte de ningún otro comando.
