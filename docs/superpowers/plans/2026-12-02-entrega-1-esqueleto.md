# Entrega 1 · Esqueleto instalable — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una web app instalable con la marca del cartel, cuatro idiomas y las cinco secciones públicas (Ahora, Horarios, Equipos, Resultados, Más) funcionando sobre datos ficticios, con el plano ilustrado de Bahía Sur y sus campos.

**Architecture:** HTML + CSS + JavaScript (módulos ES) sin compilación, servido tal cual (GitHub Pages). Los datos de esta entrega vienen de un JSON ficticio en `datos/ejemplo/`; el cálculo de «qué pasa en cada campo» vive en funciones puras (`js/estado.js`) que en la entrega 3 recibirán datos reales sin cambiar. Navegación por `#/seccion` con un router mínimo. Service worker con precache para funcionar sin red.

**Tech Stack:** HTML, CSS, JS ES2022 (módulos), `node --test` para pruebas, Python `http.server` para servir en local. Sin dependencias npm.

**Spec:** `docs/superpowers/specs/2026-12-02-fmbb-2027-fase1-design.md` (y `ENCARGO.md` §3 y §6, `marca/MARCA.md`).

## Global Constraints

- Todo texto visible sale de `idiomas/{es,en,fr,de}.json`; `es.json` es la fuente y las cuatro tienen las mismas claves.
- Logotipos solo desde `marca/logos/`; colores: granate `#8E1F1E`, amarillo `#FFE600`, oscuro `#17110F`, claro `#F5F0E8`, blanco `#FFFFFF`. Amarillo con texto oscuro; granate con texto claro.
- Titulares en Oswald (mayúsculas), texto en Inter; si las fuentes no están descargadas, pila de respaldo del sistema, nunca Google Fonts en remoto.
- Datos de ejemplo claramente ficticios (guías «Guía Ejemplo N», perros «Perro Ejemplo N») y todos en `datos/ejemplo/`.
- Botones de al menos 44 px de alto; contraste AA; se ve bien en 360 px de ancho.
- Nada de Supabase en esta entrega.
- Idioma inicial: el del móvil si es es/en/fr/de; si no, inglés. Cambiable desde «Más» y se recuerda en `localStorage` (`fmbb.idioma`).
- Commits en español, con la línea `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.

## Review Focus

1. Un campo sin ninguna salida hoy: «Ahora» debe mostrar «Sin actividad» y no fallar (prueba en Tarea 4).
2. Salidas del sorteo que señalan un dorsal inexistente en participantes: `validarDatos` lo señala por fila (Tarea 3).
3. Una clave de traducción que falta en fr/de: se muestra el texto en español, nunca la clave ni «undefined» (Tarea 2).
4. Móvil en idioma «es-MX» o «de-AT»: se detecta por los dos primeros caracteres (Tarea 2).
5. Un `#/ruta` que no existe o vacío: va a «Ahora» (Tarea 5).

---

### Task 1: Base del proyecto, marca y servidor local

**Files:**
- Create: `package.json`, `index.html`, `css/estilos.css`, `manifest.webmanifest`, `assets/iconos/icono-192.png`, `assets/iconos/icono-512.png`, `assets/plano.jpg` (1600 px), `assets/fuentes/` (Oswald y Inter woff2 si se consiguen), `pruebas/base.test.mjs`
- Modify: `.gitignore` (nada nuevo), `CLAUDE.md` (añadir «Cómo arrancar»)

**Interfaces:**
- Produces: `index.html` con `<main id="pantalla">` y `<nav id="barra">` con cinco `<a data-seccion="ahora|horarios|equipos|resultados|mas">`; variables CSS `--granate --amarillo --oscuro --claro --blanco`; `npm test` y `npm run servir` (puerto 8780).

- [ ] **Step 1: Escribir la prueba que falla** en `pruebas/base.test.mjs`: lee `index.html` y comprueba que contiene `id="pantalla"`, `id="barra"` y las cinco `data-seccion`; lee `manifest.webmanifest` como JSON y comprueba `display === "standalone"`, `start_url === "./"`, `lang === "es"` y dos iconos; lee `css/estilos.css` y comprueba que define `--granate: #8E1F1E` y `--amarillo: #FFE600`.
- [ ] **Step 2: Ejecutar** `node --test pruebas/base.test.mjs` → FALLA (archivos inexistentes).
- [ ] **Step 3: Crear `package.json`** (`"type": "module"`, scripts `test: node --test "pruebas/*.test.mjs"`, `servir: python3 -m http.server 8780`), `index.html` (cabecera con logotipo `marca/logos/campeonato_spain_2027.png`, `<main id="pantalla">`, barra inferior con cinco enlaces e iconos SVG en línea, `<script type="module" src="js/app.js">`), `css/estilos.css` (variables de marca, tipografías con `@font-face` locales y respaldo, barra inferior fija de 64 px, tarjetas, botones ≥ 44 px, modo claro por defecto), `manifest.webmanifest`. Iconos: generar con `sips` a partir de `marca/logos/campeonato_spain_2027.png` sobre fondo blanco. Plano: `sips -Z 1600 plano/plano_bahia_sur_ilustrado.jpg --out assets/plano.jpg`. Fuentes: intentar descargar los woff2 de Oswald y Inter con `curl` a `assets/fuentes/`; si no hay red o falla, dejar solo la pila de respaldo y anotarlo en CLAUDE.md.
- [ ] **Step 4: Ejecutar** `npm test` → PASA.
- [ ] **Step 5: Commit** `Base del proyecto: marca, manifiesto y servidor local`.

### Task 2: Idiomas

**Files:**
- Create: `idiomas/es.json`, `idiomas/en.json`, `idiomas/fr.json`, `idiomas/de.json`, `js/i18n.js`, `pruebas/i18n.test.mjs`

**Interfaces:**
- Produces: `js/i18n.js` exporta `detectarIdioma(navegadorLang, guardado) → "es"|"en"|"fr"|"de"`, `cargarIdioma(codigo, cargador) → Promise<void>` (el `cargador(codigo)` devuelve el objeto JSON; en el navegador es `fetch`, en pruebas una función), `t(clave, params={}) → string` (claves con puntos `"ahora.titulo"`, parámetros `{n}`; si falta en el idioma activo usa es.json; si falta también, devuelve la clave), `idiomaActual() → string`, `aplicarTraducciones(raiz)` que rellena los `[data-t]` del DOM.
- Claves mínimas: `nav.ahora nav.horarios nav.equipos nav.resultados nav.mas`, `ahora.titulo ahora.enPista ahora.siguiente ahora.retraso ahora.sinActividad ahora.estimado ahora.verDirecto`, `horarios.titulo horarios.todas horarios.dia`, `equipos.titulo equipos.pais equipos.disciplina equipos.dorsal`, `resultados.titulo resultados.provisional`, `mas.titulo mas.plano mas.enlaces mas.avisos mas.idioma mas.patrocinadores`, `comun.cargando comun.sinConexion comun.actualizado`.

- [ ] **Step 1: Prueba** en `pruebas/i18n.test.mjs`: (a) las cuatro JSON tienen exactamente el mismo conjunto de claves aplanadas que `es.json`; (b) `detectarIdioma("de-AT", null) === "de"`, `detectarIdioma("pt-BR", null) === "en"`, `detectarIdioma("pt-BR", "fr") === "fr"`; (c) tras `cargarIdioma("fr", cargadorFalso)` con un `fr` al que falta `ahora.titulo`, `t("ahora.titulo")` devuelve el texto español; (d) `t("x.noExiste") === "x.noExiste"`; (e) `t("ahora.retraso", {n: 12})` sustituye `{n}`.
- [ ] **Step 2: Ejecutar** → FALLA.
- [ ] **Step 3: Escribir `idiomas/es.json`** con todas las claves (texto corto, tono de app de parque temático), traducir a en/fr/de a mano con cuidado (sin automatizar en esta entrega), e implementar `js/i18n.js`.
- [ ] **Step 4: Ejecutar** `npm test` → PASA.
- [ ] **Step 5: Commit** `Idiomas: es, en, fr y de con respaldo al español`.

### Task 3: Datos de ejemplo y su validación

**Files:**
- Create: `datos/ejemplo/nacionales-2027.json`, `js/datos.js`, `pruebas/datos.test.mjs`

**Interfaces:**
- Formato del JSON (el mismo que devolverá el servidor en la entrega 2): `{campeonato: {id, nombre, sede, desde, hasta}, disciplinas: [{id, nombre, tipo: "IGP"|"Mondioring"|"Agility"|"Belleza", campoId, categorias: [..]}], campos: [{id, nombre, x, y, videoUrl}] (x, y en % sobre el plano), binomios: [{id, disciplinaId, dorsal, pais, guia, perro, variedad, categoria}], salidas: [{id, disciplinaId, binomioId, fase, dia: "AAAA-MM-DD", campoId, orden, horaPrevista: "HH:MM", estado: "pendiente"|"enPista"|"terminado"|"saltado"|"noPresentado"|"retirado"|"descalificado", horaEntrada: null|ISO, horaSalida: null|ISO}], calificaciones: [{salidaId, total, detalle: {}}], actividades: [{id, nombre, dia, hora, lugar}], puntos: [{id, tipo, nombre, x, y}], enlaces: [{id, nombre, url}], avisos: [{id, fecha, texto}]}`.
- Produces: `js/datos.js` exporta `cargarDatos(url, cargador) → Promise<Datos>` y `validarDatos(datos) → string[]` (lista de errores legibles; vacía si todo bien): dorsal único por disciplina, cada `salida.binomioId` y `campoId` existen, `salida.disciplinaId` coincide con la del binomio, horas `HH:MM`, días dentro del campeonato.
- Datos ficticios: 4 disciplinas, 4 campos (`estadio` x 22 y 80 «Estadio», `campo1` x 35 y 50 «Campo 1», `campo2` x 35 y 63 «Campo 2», `pabellon` x 36 y 77 «Pabellón»), 6 países, 48 binomios (12 por disciplina), salidas los tres días 19-21/02/2027 desde las 09:00 cada 20 min, con unas cuantas ya «terminado» con calificación y una «enPista» por campo el día 20; 6 puntos de servicio, 4 enlaces, 2 avisos, 3 actividades. Nombres «Guía Ejemplo 1…», «Perro Ejemplo 1…».

- [ ] **Step 1: Prueba** en `pruebas/datos.test.mjs`: (a) `validarDatos(ejemplo)` devuelve `[]`; (b) con un dorsal repetido en IGP devuelve un error que contiene «dorsal»; (c) con una salida cuyo `binomioId` no existe devuelve un error que contiene su `id`; (d) hay exactamente 4 campos y cada disciplina tiene ≥ 10 binomios; (e) ningún guía ni perro de ejemplo carece de la palabra «Ejemplo».
- [ ] **Step 2: Ejecutar** → FALLA.
- [ ] **Step 3: Generar el JSON** con un script puntual (no se guarda) y escribir `js/datos.js`.
- [ ] **Step 4: Ejecutar** `npm test` → PASA.
- [ ] **Step 5: Commit** `Datos de ejemplo de los Nacionales 2027 y su validación`.

### Task 4: Cálculo del estado de cada campo

**Files:**
- Create: `js/estado.js`, `pruebas/estado.test.mjs`

**Interfaces:**
- Produces: `estadoCampo(campoId, datos, ahora: Date) → {enPista: Salida|null, siguiente: Salida|null, pendientes: number, retrasoMin: number, estimado: boolean, sinActividad: boolean}`; `ordenDelDia(disciplinaId, dia, datos) → Salida[]` ordenado por `orden`; `horaRealEstimada(salida, retrasoMin) → Date`; `minutosEntre(horaPrevista: "HH:MM", dia, fecha: Date) → number`. Un `Salida` enriquecido lleva `binomio` resuelto.
- Reglas: `enPista` = salida con `estado === "enPista"` en ese campo (la de `horaEntrada` más reciente si hay varias); `retrasoMin` = minutos entre `horaEntrada` real de la última salida en pista o terminada y su `horaPrevista` (mín. 0); si no hay ninguna acción hoy en ese campo, `estimado = true` y `retrasoMin = 0`; `siguiente` = primera `pendiente` por `orden` del día de `ahora`; `sinActividad` = no hay salidas ese día en ese campo.

- [ ] **Step 1: Prueba**: (a) campo con una salida `enPista` entrada a las 09:35 prevista a las 09:20 → `retrasoMin === 15`, `estimado === false`; (b) campo sin salidas hoy → `sinActividad === true`, `enPista === null`; (c) campo con salidas pero ninguna acción → `estimado === true`, `siguiente` es la de `orden` 1; (d) `ordenDelDia` ignora otras disciplinas y otros días y devuelve por `orden` creciente; (e) `horaRealEstimada` de una salida 10:00 con retraso 25 → 10:25 del mismo día.
- [ ] **Step 2: Ejecutar** → FALLA.
- [ ] **Step 3: Implementar `js/estado.js`** (funciones puras, sin DOM).
- [ ] **Step 4: Ejecutar** `npm test` → PASA.
- [ ] **Step 5: Commit** `Estado de cada campo: en pista, siguiente y retraso`.

### Task 5: Router, arranque y pantalla «Ahora» con el plano

**Files:**
- Create: `js/router.js`, `js/app.js`, `js/ui.js`, `js/pantallas/ahora.js`, `css/plano.css`, `pruebas/router.test.mjs`

**Interfaces:**
- `js/router.js`: `seccionDesdeHash(hash) → "ahora"|"horarios"|"equipos"|"resultados"|"mas"` (vacío o desconocido → `"ahora"`); `iniciarRouter(pantallas: {nombre: (raiz, ctx) => void}, raiz, ctx)` que escucha `hashchange`, marca el enlace activo en `#barra` y llama a la pantalla.
- `js/ui.js`: `el(tag, atributos, ...hijos) → HTMLElement`, `banderas(pais) → string` (emoji por código ISO-2; el JSON de ejemplo guarda `pais` como código ISO-2 y `t("pais.<codigo>")` da el nombre).
- `js/app.js`: carga idioma (Tarea 2), datos (Tarea 3), registra el service worker, lanza el router con `ctx = {datos, ahora: () => new Date()}`.
- Pantalla «Ahora»: el plano (`assets/plano.jpg`) a ancho completo con un punto por campo en `left: x%; top: y%` que muestra nombre del campo, disciplina y binomio en pista (guía, perro, bandera, dorsal); debajo, una tarjeta por campo con en pista, siguiente, retraso (`ahora.retraso` con `{n}`), «estimado» si procede, y botón «Ver en directo» si el campo tiene `videoUrl`. Tocar un campo o su tarjeta abre el orden de salida del día (lista de `ordenDelDia`) con el estado de cada salida.

- [ ] **Step 1: Prueba** en `pruebas/router.test.mjs`: `seccionDesdeHash("")`, `("#/")`, `("#/loquesea")` → `"ahora"`; `("#/equipos")` → `"equipos"`; `("#/equipos/IGP")` → `"equipos"`.
- [ ] **Step 2: Ejecutar** → FALLA.
- [ ] **Step 3: Implementar** router, ui, app y la pantalla Ahora.
- [ ] **Step 4: Ejecutar** `npm test` → PASA; abrir `http://localhost:8780/#/ahora` en Chrome con el móvil emulado a 390 px y comprobar: plano con 4 puntos, tarjeta por campo, un campo con «en pista» y retraso, otro con «estimado», el orden de salida al tocar.
- [ ] **Step 5: Commit** `Router, arranque y pantalla Ahora con el plano`.

### Task 6: Horarios, Equipos, Resultados y Más

**Files:**
- Create: `js/pantallas/horarios.js`, `js/pantallas/equipos.js`, `js/pantallas/resultados.js`, `js/pantallas/mas.js`, `js/clasificacion.js`, `pruebas/clasificacion.test.mjs`

**Interfaces:**
- `js/clasificacion.js`: `clasificar(disciplinaId, categoria|null, datos) → [{puesto, binomio, total, detalle}]` ordenado por `total` descendente (en esta entrega todos los tipos ordenan por `total` desc; los criterios por disciplina llegan en la entrega 4 con `config/disciplinas.json`); empate → mismo puesto.
- Horarios: por día (pestañas 19/20/21) y filtro por disciplina (`horarios.todas`); mezcla salidas (agrupadas por disciplina y campo con hora de inicio y fin) y `actividades`, ordenadas por hora, cada una con su lugar.
- Equipos: lista de países con bandera y número de binomios; dentro, por disciplina; ficha de binomio (`#/equipos/<id>`): foto genérica, guía, perro, variedad, país, disciplina, hora y campo de salida, resultado si lo tiene. Botón «Seguir» presente pero inactivo (entrega 5).
- Resultados: por disciplina y categoría, tabla con puesto, dorsal, guía, perro, bandera, total; rótulo `resultados.provisional` siempre visible.
- Más: plano de servicios (mismo plano con `puntos`, filtrables por tipo), enlaces, avisos, patrocinadores (franja `marca/logos/franja_institucional.png`), selector de idioma (cambia y recarga las traducciones sin recargar la página).

- [ ] **Step 1: Prueba** en `pruebas/clasificacion.test.mjs`: con tres calificaciones 280, 295, 280 → puestos 1 (295), 2 y 2 (280); filtra por categoría; sin calificaciones → `[]`.
- [ ] **Step 2: Ejecutar** → FALLA.
- [ ] **Step 3: Implementar** `js/clasificacion.js` y las cuatro pantallas; registrarlas en `js/app.js`.
- [ ] **Step 4: Ejecutar** `npm test` → PASA; recorrer las cinco secciones en Chrome a 390 px y en escritorio; cambiar a inglés desde «Más» y comprobar que todo cambia.
- [ ] **Step 5: Commit** `Horarios, Equipos, Resultados y Más`.

### Task 7: Instalable y sin conexión

**Files:**
- Create: `sw.js`, `pruebas/sw.test.mjs`
- Modify: `js/app.js` (registro del SW y aviso «sin conexión / actualizado hace X»), `index.html` (meta `theme-color`, `apple-touch-icon`, `apple-mobile-web-app-capable`)

**Interfaces:**
- `sw.js`: precache con versión `const VERSION = "e1-<fecha>"` de `index.html`, CSS, JS, idiomas, iconos, logotipos, `assets/plano.jpg` y `datos/ejemplo/nacionales-2027.json`; estrategia «red primero, caché si falla» para el JSON de datos, «caché primero» para el resto; limpia versiones viejas al activar.

- [ ] **Step 1: Prueba** en `pruebas/sw.test.mjs`: `sw.js` contiene `VERSION`, y toda ruta listada en su precache existe en el disco (leer la lista con una expresión regular sobre el archivo).
- [ ] **Step 2: Ejecutar** → FALLA.
- [ ] **Step 3: Implementar `sw.js`** y los cambios de `app.js` e `index.html`.
- [ ] **Step 4: Verificar**: `npm test` → PASA; en Chrome, cargar la app, activar «Offline» en DevTools, recargar: la app abre con los datos en caché y muestra `comun.sinConexion`; «Instalar» aparece en el menú de Chrome.
- [ ] **Step 5: Commit** `Instalable y sin conexión`.

### Task 8: Enseñárselo a Santi

- [ ] **Step 1:** Capturas de las cinco secciones a 390 px (Chrome) guardadas en `docs/capturas/entrega-1/`.
- [ ] **Step 2:** Actualizar `CLAUDE.md` del proyecto: estado, cómo arrancar (`npm run servir`), qué hay y qué falta.
- [ ] **Step 3:** Commit `Entrega 1 lista para revisar` y mensaje a Santi con cómo abrirla en su móvil (misma Wi-Fi, `http://<ip-del-mac>:8780/`) y qué mirar.
