# Entrega 3 · Panel de operador y directo en pista — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que un operador de pista, con el móvil y una mano, lleve el directo de su disciplina (entra, termina, salta, reincorpora, no presentado, retirado, descalificado, retraso, pausa, deshacer), que sus acciones se guarden sin cobertura y se envíen al volver sin duplicarse, que dos operadores en la misma pista se vean, y que el público vea el estado real en «Ahora» con el retraso calculado, actualizándose cada pocos segundos.

**Architecture:** `aplicar_accion` (ya existe) recibe acciones con id generado en el móvil. Nuevo en SQL: `retraso` y `pausa` como acciones que se guardan en una tabla `estado_campo` (campo, día, retraso declarado, pausa hasta), y `datos_campeonato` las incluye; `fin_pausa`. En el navegador: `js/cola.js` (IndexedDB) guarda las acciones pendientes y las reenvía en orden; `js/pantallas/pista.js` es el panel; `js/estado.js` suma el retraso declarado y la pausa. El público refresca `datos_campeonato` cada 10 s mientras la pestaña está visible (`js/refresco.js`); los operadores reciben los cambios por Supabase Realtime (canal `postgres_changes` sobre `salida`) y además refrescan al volver la red. Entrada de los operadores: enlace mágico **o código de seis cifras** (plantilla de correo con `{{ .Token }}`; `verifyOtp`).

**Tech Stack:** JS sin compilar, IndexedDB, supabase-js (realtime), plpgsql.

**Spec:** `docs/superpowers/specs/2026-12-02-fmbb-2027-fase1-design.md` (Acciones de operador, Sin cobertura, Retraso); `ENCARGO.md` §4 «Directo en pista» y §7 (mala cobertura, dos operadores).

## Global Constraints
- Botones ≥ 56 px en el panel, texto grande, contraste AA, una mano: acciones principales abajo.
- Confirmación antes de no presentado, retirado y descalificado (ENCARGO §4: «confirmación antes de cualquier acción que se publique»); entra/termina sin confirmación (son el flujo normal) pero con «Deshacer» siempre visible.
- Cada acción lleva `id` (crypto.randomUUID()), `horaMovil` (hora del móvil al pulsar) y se aplica localmente al instante (optimista); si el servidor la rechaza, se revierte y se avisa.
- Sin red: contador «N acciones sin enviar» visible; nunca se pierde una acción al cerrar la app (IndexedDB).
- El operador solo ve las disciplinas de su perfil; el administrador las ve todas.
- Textos en los cuatro idiomas.

## Review Focus
1. Dos operadores pulsan «termina» sobre la misma salida con un segundo de diferencia: el segundo recibe el estado ya actualizado sin error ni duplicado (prueba SQL: segunda acción `termina` sobre salida ya terminada → no cambia nada, devuelve `{sinCambio: true}`).
2. Acción encolada sin red y luego reenviada dos veces (reintento tras timeout): una sola aplicación (ya cubierto por el id; prueba de `cola.js` con un envío que falla a mitad).
3. Un operador de IGP intenta actuar en Agility desde la URL: la pantalla no lo deja y, si lo fuerza, el servidor lo rechaza (prueba SQL ya existe) y la app revierte.
4. Retraso negativo (van adelantados) y pausa que termina en el pasado: `estadoCampo` da 0 y «sin pausa» (prueba de estado.js).
5. Con la pestaña en segundo plano no se refresca; al volver, refresca al instante (comprobación manual).

---

### Task 1: SQL · retraso, pausa, segunda acción sobre lo mismo
**Files:** Modify `db/01_esquema.sql` (tabla `estado_campo(campeonato_id, campo_id, dia, retraso_min int default 0, pausa_hasta timestamptz, actualizado_en, pk (campeonato_id, campo_id, dia))`), `db/02_seguridad.sql` (lectura pública), `db/03_funciones.sql` (`aplicar_accion`: tipos `retraso` {minutos} y `pausa` {hastaIso|null}, acciones sobre `campoId`+`dia` en vez de salida; `termina` sobre `terminado` → `{sinCambio:true}`; `datos_campeonato` añade `estadosCampo: [{campoId, dia, retrasoMin, pausaHasta}]`), `db/pruebas.sql` (nuevos casos).
- [ ] Añadir las pruebas SQL (retraso/pausa, termina dos veces), pegar `_todo.sql` y `pruebas.sql` en el panel → PRUEBAS OK. Commit.

### Task 2: Estado con retraso declarado y pausa
**Files:** Modify `js/estado.js` (`estadoCampo` suma `retrasoMin` declarado del `estadosCampo` del día y, si hay pausa vigente, `pausaHasta`; estimación con pausa), `js/datos.js` (`normalizarDatos` añade `estadosCampo: []`), `pruebas/estado.test.mjs`.
- [ ] Pruebas: retraso declarado +10 se suma al real; retraso negativo → 0; pausa vigente → `pausaHasta` y la hora estimada del siguiente no es anterior al fin de la pausa; pausa pasada → null. RED → GREEN. Commit.

### Task 3: Cola sin cobertura
**Files:** Create `js/cola.js` (`encolar(accion)`, `pendientes()`, `enviarPendientes(enviar)` con bloqueo para no solapar envíos, `escucharRed()`; IndexedDB `fmbb-cola`, almacén `acciones` por `id`, orden por `creadaEn`), `pruebas/cola.test.mjs` (con un IndexedDB falso en memoria inyectado).
- [ ] Pruebas: encolar 3, `enviar` falla en la 2.ª → quedan 2; reenvío → 0; `enviar` devuelve `{repetida:true}` → se da por hecha; dos `enviarPendientes` a la vez → el segundo espera. RED → GREEN. Commit.

### Task 4: Panel de pista
**Files:** Create `js/pantallas/pista.js` (`#/pista` elige disciplina/día/campo; `#/pista/<disciplinaId>/<dia>`: lista de salidas con el estado, el binomio en pista destacado, botones grandes: Entra · Termina · Saltar · Reincorporar · No presentado · Retirado · Descalificado · Retraso ±5 · Pausa · Deshacer; contador de pendientes; estado de red), `css/pista.css`, Modify `js/app.js` (sección `pista`, solo con sesión y perfil operador/admin), `js/router.js`, `idiomas/*.json` (`pista.*`), `sw.js`.
- [ ] Prueba (router): `#/pista/igp/2027-02-20` → sección `pista`, params.
- [ ] Implementar; probar en Chrome con el perfil admin: entra/termina/deshacer sobre los datos de prueba, en dos pestañas a la vez; sin red (servidor apagado) encolar y reenviar. Commit.

### Task 5: Directo para el público y Realtime para operadores
**Files:** Create `js/refresco.js` (cada 10 s si `document.visibilityState === "visible"` y hay red: vuelve a cargar `datos_campeonato` y repinta si cambió `generado`; al volver a visible, inmediato), Modify `js/app.js`, `js/pantallas/pista.js` (suscripción Realtime a `salida` y `estado_campo` de su campeonato → recargar), `js/pantallas/ahora.js` (hora «actualizado hace X»).
- [ ] Implementar; comprobar que un cambio hecho en una pestaña aparece en la otra en < 10 s. Commit.

### Task 6: Código de seis cifras para entrar
**Files:** Modify plantilla «Magic link or OTP» en el panel (añadir `{{ .Token }}`), `js/sesion.js` (`entrarConCodigo(correo, codigo)` → `verifyOtp({email, token, type: "email"})`), `js/pantallas/admin.js` (campo «Código del correo» bajo el aviso de enlace enviado), `idiomas/*.json`.
- [ ] Implementar; probar con pres.ceppb@gmail.com. Commit.

### Task 7: Enseñárselo a Santi
- [ ] Capturas en `docs/capturas/entrega-3/`, CLAUDE.md actualizado, huella, commit, push (con OK).
