# Entrega 2a · Importación de Excel (lado navegador) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el administrador suba las dos plantillas de Excel (`datos/plantilla_participantes.xlsx`, `datos/plantilla_sorteo.xlsx`) y vea, antes de publicar nada, qué filas crearía, cambiaría, dejaría igual o tienen errores. La publicación real (RPC `importar` en Supabase) es la entrega 2b.

**Architecture:** SheetJS (`vendor/xlsx.full.min.js`, cargado solo en administración con `import()` dinámico) convierte cada hoja en filas; `js/importar/leer.js` las normaliza al formato de datos de la app; `js/importar/revisar.js` (puro) compara con los datos actuales y produce el plan de cambios con errores por fila; `js/pantallas/admin.js` lo enseña en `#/admin/importar`.

**Tech Stack:** JS sin compilar; SheetJS 0.20.3 (UMD; en pruebas se carga con `createRequire`); `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-02-fmbb-2027-fase1-design.md` (Importación de Excel) y `ENCARGO.md` §5.

## Global Constraints
- Columnas exactas de las plantillas: participantes `País, Disciplina, Categoría o grado, Guía, Perro, Variedad, Dorsal`; sorteo `Disciplina, Categoría o grado, Fase o manga, Día, Campo, Orden de salida, Hora prevista, Dorsal`. La fila 2 de ejemplo (gris, cursiva) se ignora si su guía es «Nombre Apellido Apellido» o su dorsal coincide con la fila de ejemplo de la instrucción.
- Disciplinas válidas: IGP, Mondioring, Agility, Obediencia, Canicross, Belleza (sin distinguir mayúsculas ni tildes). Día `AAAA-MM-DD` (o fecha de Excel); hora `HH:MM` (o hora de Excel). Dorsal entero > 0, único por disciplina.
- País: se guarda el código ISO-2; se acepta nombre en español (`idiomas/es.json` → `pais.*`) o el código. Desconocido → error en esa fila.
- `vendor/xlsx.full.min.js` no entra en el precache del SW.
- Nada se publica: el botón «Publicar» queda deshabilitado con `comun.proximamente` hasta la entrega 2b.

## Review Focus
1. Un Excel con las columnas en otro orden o con espacios/tildes distintos en el encabezado: se acepta si los nombres coinciden normalizados; si falta una columna, error claro (Tarea 1).
2. Celdas de hora que Excel guarda como número (fracción de día) o de fecha como número de serie: se convierten bien (Tarea 1).
3. Un sorteo cuyo dorsal no está en participantes (ni en los actuales ni en el Excel): error en esa fila con su número de fila (Tarea 2).
4. Volver a cargar el mismo Excel: todo «igual», nada que crear (Tarea 2).
5. Un archivo que no es Excel o una hoja vacía: mensaje, no pantalla en blanco (Tarea 3).

---

### Task 1: Leer las plantillas
**Files:** Create `js/importar/leer.js`, `pruebas/importar-leer.test.mjs`, `pruebas/recursos/participantes-prueba.xlsx`, `pruebas/recursos/sorteo-prueba.xlsx` (generados en la prueba con SheetJS, no a mano).
**Interfaces:** `leerParticipantes(hoja: Array<Object>) → {filas: [{fila, pais, disciplinaId, categoria, guia, perro, variedad, dorsal}], errores: [{fila, mensaje}]}`; `leerSorteo(hoja) → {filas: [{fila, disciplinaId, categoria, fase, dia, campo, orden, horaPrevista, dorsal}], errores}`; `normalizarCabecera(texto) → string` (minúsculas, sin tildes ni espacios dobles); `paisACodigo(texto, nombres: {ES: "España", …}) → "ES"|null`; `aHora(valor) → "HH:MM"|null`; `aDia(valor) → "AAAA-MM-DD"|null`. La hoja llega como `XLSX.utils.sheet_to_json(ws, {defval: ""})` (objetos por cabecera); `hojaDesdeLibro(libro, nombre)` devuelve esa lista para la hoja «Participantes» o «Sorteo» (o la primera).
- [ ] Prueba: cabeceras con espacios y mayúsculas distintas se aceptan; falta «Dorsal» → error «Falta la columna Dorsal»; fila de ejemplo ignorada; `aHora(0.395833)` → «09:30»; `aHora("9:5")` → «09:05»; `aDia(46437)` → «2027-02-19» (número de serie de Excel); `paisACodigo("españa")` → «ES», `("Francia")` → «FR», `("Narnia")` → null; `leerParticipantes` sobre `participantes-prueba.xlsx` (3 filas válidas + 1 con disciplina «Fútbol») → 3 filas, 1 error con `fila: 5`.
- [ ] Ejecutar → FALLA. Implementar. Ejecutar → PASA. Commit `Importación: lectura de las plantillas de Excel`.

### Task 2: Plan de cambios
**Files:** Create `js/importar/revisar.js`, `pruebas/importar-revisar.test.mjs`.
**Interfaces:** `revisar({participantes, sorteo}, datosActuales) → {binomios: {crear: [], cambiar: [{antes, despues, campos}], igual: []}, salidas: {crear, cambiar, igual}, errores: [{origen: "participantes"|"sorteo", fila, mensaje}], resumen: {crear, cambiar, igual, errores}}`. Clave de binomio: `disciplinaId + dorsal`; clave de salida: `disciplinaId + dorsal + fase + dia`. Un sorteo cuyo dorsal no existe (ni en actuales ni en el Excel) → error. Campo del sorteo que no está en `datos.campos` (por nombre, normalizado) → error. Dorsal repetido dentro del Excel → error en la segunda fila.
- [ ] Prueba: con los datos de ejemplo como actuales y un Excel igual → todo «igual»; cambiar el nombre de un perro → 1 «cambiar» con `campos: ["perro"]`; dorsal nuevo → «crear»; sorteo con dorsal 99 → error con `fila`; campo «Estadio Principal» inexistente → error.
- [ ] Ejecutar → FALLA. Implementar. Ejecutar → PASA. Commit `Importación: plan de cambios`.

### Task 3: Pantalla de administración
**Files:** Create `js/pantallas/admin.js`, `css/admin.css`; Modify `js/router.js` (sección `admin`), `js/app.js`, `index.html` (enlace discreto «Administración» en Más), `idiomas/*.json` (claves `admin.*`), `sw.js` (precache de admin.js y admin.css; NO vendor).
**Interfaces:** `#/admin/importar`: dos selectores de archivo (participantes y sorteo), `import("../../vendor/xlsx.full.min.js")` al elegir el primero; tabla de revisión con pestañas Crear / Cambiar / Igual / Errores y el resumen arriba; botón «Publicar» deshabilitado (`comun.proximamente`); botón «Descargar JSON» que baja los datos resultantes (para probar la app con datos reales antes de Supabase).
- [ ] Prueba (router): `seccionDesdeHash("#/admin/importar") === "admin"`.
- [ ] Implementar; probar en Chrome con las dos plantillas de `datos/` y con un `.txt` renombrado (mensaje de error). Commit `Importación: pantalla de revisión`.
