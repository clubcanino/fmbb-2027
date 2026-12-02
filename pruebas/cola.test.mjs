import { test } from "node:test";
import assert from "node:assert/strict";
import { crearCola } from "../js/cola.js";

// Almacén en memoria con la misma interfaz mínima que usa la cola sobre IndexedDB
function almacenFalso() {
  const m = new Map();
  return {
    async guardar(a) { m.set(a.id, a); },
    async borrar(id) { m.delete(id); },
    async todas() { return [...m.values()].sort((x, y) => x.creadaEn - y.creadaEn); },
  };
}
const accion = (n) => ({ id: `id-${n}`, tipo: "entra", creadaEn: n });

test("lo encolado se envía en orden y lo que falla se queda para el siguiente intento", async () => {
  const cola = crearCola(almacenFalso());
  await cola.encolar(accion(1)); await cola.encolar(accion(2)); await cola.encolar(accion(3));
  const enviadas = [];
  const r = await cola.enviarPendientes(async (a) => { if (a.id === "id-2") throw new Error("sin red"); enviadas.push(a.id); return { ok: true }; });
  assert.deepEqual(enviadas, ["id-1"]);
  assert.equal(r.enviadas, 1);
  assert.equal((await cola.pendientes()).length, 2);
  const r2 = await cola.enviarPendientes(async (a) => { enviadas.push(a.id); return { ok: true }; });
  assert.deepEqual(enviadas, ["id-1", "id-2", "id-3"]);
  assert.equal(r2.enviadas, 2);
  assert.equal((await cola.pendientes()).length, 0);
});

test("una acción que el servidor ya tenía (repetida) se da por hecha", async () => {
  const cola = crearCola(almacenFalso());
  await cola.encolar(accion(1));
  const r = await cola.enviarPendientes(async () => ({ repetida: true }));
  assert.equal(r.enviadas, 1);
  assert.equal((await cola.pendientes()).length, 0);
});

test("una acción rechazada por el servidor (error de permiso o de datos) sale de la cola y se informa", async () => {
  const cola = crearCola(almacenFalso());
  await cola.encolar(accion(1));
  const rechazadas = [];
  const r = await cola.enviarPendientes(async () => { const e = new Error("Sin permiso"); e.rechazada = true; throw e; }, { alRechazar: (a, e) => rechazadas.push([a.id, e.message]) });
  assert.deepEqual(rechazadas, [["id-1", "Sin permiso"]]);
  assert.equal(r.rechazadas, 1);
  assert.equal((await cola.pendientes()).length, 0);
});

test("dos envíos a la vez no se solapan: el segundo espera al primero", async () => {
  const cola = crearCola(almacenFalso());
  await cola.encolar(accion(1)); await cola.encolar(accion(2));
  let enCurso = 0, maximo = 0;
  const enviar = async () => { enCurso++; maximo = Math.max(maximo, enCurso); await new Promise((r) => setTimeout(r, 20)); enCurso--; return { ok: true }; };
  await Promise.all([cola.enviarPendientes(enviar), cola.enviarPendientes(enviar)]);
  assert.equal(maximo, 1);
  assert.equal((await cola.pendientes()).length, 0);
});
