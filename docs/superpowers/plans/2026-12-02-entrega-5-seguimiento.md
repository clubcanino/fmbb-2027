# Entrega 5 · Seguimiento y «Mi agenda» — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que cualquier visitante, sin registrarse, siga a un binomio, a un país o a una disciplina con un toque, y tenga en «Mi agenda» sus próximas salidas ordenadas por hora real estimada, con cuenta atrás, campo y cuántos binomios hay por delante. Los avisos al móvil (push) quedan para la 5b.

**Architecture:** Lo seguido vive en `localStorage` (`fmbb.seguidos`). `js/seguimiento.js` (puro): `seguidos()`, `alternar(tipo, id)`, `sigue(tipo, id)`, `agenda(datos, seguidos, ahora)` → entradas `{salida, binomio, campo, horaEstimada, pendientesDelante, porQue: ["binomio"|"pais"|"disciplina"]}` ordenadas por hora. `js/pantallas/agenda.js` pinta «Mi agenda» (`#/agenda`), con cuenta atrás que se recalcula cada 30 s y que usa la hora real de la pista (retraso + pausa). Botones «Seguir» en ficha de binomio, en la lista de un país y en la cabecera de cada disciplina de Resultados/Horarios.

**Tech Stack:** JS sin compilar; `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-02-fmbb-2027-fase1-design.md` (Seguimiento y «Mi agenda»); `ENCARGO.md` §3 «Seguimiento y avisos».

## Global Constraints
- Sin registro; nada se manda al servidor en esta entrega.
- La hora estimada de una salida pendiente = hora prevista + retraso del campo (y no antes del fin de una pausa): `horaRealEstimada(salida, retrasoMin, estadoCampo)` de `js/estado.js`.
- «Por delante» = salidas pendientes del mismo campo y día con orden menor.
- Las salidas ya terminadas, saltadas, no presentadas, retiradas, descalificadas o anuladas no salen en la agenda (salvo «en pista», que sale la primera con «¡Ahora!»).
- Textos en cuatro idiomas; botones ≥ 44 px.

## Review Focus
1. Seguir un país y a un binomio de ese país: la salida aparece una vez, con `porQue` = ambos (prueba).
2. Un binomio con tres fases en tres días: tres entradas, en orden de día y hora (prueba).
3. Campo con pausa: la cuenta atrás no llega a cero antes del fin de la pausa (prueba).
4. `localStorage` no disponible (modo privado antiguo): la app no revienta; «Seguir» avisa de que no se puede guardar (comprobación manual).
5. Agenda vacía: texto claro con cómo seguir algo (comprobación manual).

---

### Task 1: Seguimiento y agenda (puro)
**Files:** Create `js/seguimiento.js`, `pruebas/seguimiento.test.mjs`.
- [ ] Pruebas: alternar/sigue con un almacén falso; agenda con los casos 1-3 del Review Focus y con una salida «enPista» que sale primera; orden por hora estimada. RED → GREEN. Commit.

### Task 2: Pantalla «Mi agenda» y botones «Seguir»
**Files:** Create `js/pantallas/agenda.js`, `css/agenda.css`; Modify `js/pantallas/equipos.js` (botón Seguir activo en ficha y en país), `js/pantallas/resultados.js` y `horarios.js` (seguir disciplina), `js/pantallas/ahora.js` (tarjeta «Mi agenda» arriba si hay algo seguido), `js/pantallas/mas.js` (enlace), `js/app.js`, `js/router.js`, `idiomas/*.json`, `sw.js`, `index.html`.
- [ ] Prueba (router): `#/agenda`. Implementar; comprobar en Chrome: seguir un binomio, un país y Agility; ver la agenda con cuenta atrás (demoAhora no aplica con datos reales: la cuenta atrás mostrará días hasta febrero). Commit.
